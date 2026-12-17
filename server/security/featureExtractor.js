/**
 * LAYER 3 — REAL FEATURE EXTRACTION ENGINE
 * Computes the 49 active features from genuine Faculty Guard telemetry
 * (`security_events`, `audit_logs`, `documents`, `document_permissions`, `profiles`).
 * Tracks per-feature collection status (`available` | `partial` | `missing` | `excluded_leakage`)
 * and never invents fake signals when external telemetry (e.g. GeoIP/ASN) is absent.
 */

import {
  ALL_FEATURES,
  HISTORY_LEAKAGE_FEATURES,
  COLD_START_DEFAULTS,
} from './notebookSpec.js';

const IST_OFFSET_MS = 330 * 60 * 1000;

function istDate(ms) {
  return new Date(ms + IST_OFFSET_MS);
}

function getSubnetPrefix(ip = '') {
  const clean = String(ip || '').trim();
  if (!clean || clean === '—') return null;
  if (clean.includes('.')) {
    const parts = clean.split('.');
    return parts.length >= 3 ? `${parts[0]}.${parts[1]}.${parts[2]}` : clean;
  }
  if (clean.includes(':')) {
    return clean.split(':').slice(0, 4).join(':');
  }
  return clean;
}

function roleLevel(role = 'faculty') {
  if (role === 'admin') return 3;
  if (role === 'head_of_dept') return 2;
  return 1;
}

function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function classificationWeight(doc) {
  const cls = String(doc?.securityClassification || doc?.security_classification || '').toLowerCase();
  const cat = String(doc?.category || '').toLowerCase();
  if (cat.includes('exam') || cls.includes('confidential') || cls.includes('secret')) return 8;
  if (cls.includes('restricted') || cls.includes('internal')) return 4;
  return 1;
}

/**
 * Extracts real features + explicit coverage diagnostics for an event.
 */
export function extractRealSecurityFeatures({
  currentEvent = {},
  actor = {},
  userEvents = [],
  departmentEvents = [],
  documents = [],
  nowMs = Date.now(),
}) {
  const ist = istDate(nowMs);
  const hour = ist.getUTCHours() + ist.getUTCMinutes() / 60;
  const dayOfWeek = (ist.getUTCDay() + 6) % 7; // Mon=0..Sun=6
  const isOffHours = hour < 7 || hour >= 21 ? 1 : 0;

  const win5m = nowMs - 5 * 60 * 1000;
  const win15m = nowMs - 15 * 60 * 1000;
  const win1h = nowMs - 60 * 60 * 1000;
  const win24h = nowMs - 24 * 60 * 60 * 1000;

  const priorEvents = (userEvents || []).filter(
    (e) => e.id !== currentEvent.id && new Date(e.occurredAt || e.occurred_at || 0).getTime() <= nowMs
  );

  // Login & network history
  const priorLogins = priorEvents.filter((e) => e.eventType === 'login_success');
  const lastLogin = priorLogins[0] || null;
  const lastLoginMs = lastLogin ? new Date(lastLogin.occurredAt || lastLogin.occurred_at).getTime() : null;
  const hoursSinceLastLogin = lastLoginMs ? Math.max(0.01, (nowMs - lastLoginMs) / 3600000) : null;

  const failed15m = priorEvents.filter(
    (e) => e.eventType === 'login_failed' && new Date(e.occurredAt || e.occurred_at).getTime() >= win15m
  ).length + (currentEvent.eventType === 'login_failed' ? 1 : 0);

  const failed24h = priorEvents.filter(
    (e) => e.eventType === 'login_failed' && new Date(e.occurredAt || e.occurred_at).getTime() >= win24h
  ).length + (currentEvent.eventType === 'login_failed' ? 1 : 0);

  const currentIp = currentEvent.ipAddress && currentEvent.ipAddress !== '—' ? currentEvent.ipAddress : null;
  const knownIps = new Set(priorLogins.map((l) => l.ipAddress).filter((x) => x && x !== '—'));
  const ipIsNew = currentIp && knownIps.size > 0 ? (knownIps.has(currentIp) ? 0 : 1) : 0;

  const currentSubnet = getSubnetPrefix(currentIp);
  const lastSubnet = lastLogin ? getSubnetPrefix(lastLogin.ipAddress) : null;
  const ipSubnetChanged = currentSubnet && lastSubnet && currentSubnet !== lastSubnet ? 1 : 0;

  const knownUserAgents = new Set(priorLogins.map((l) => l.userAgent).filter(Boolean));
  const uaIsNew =
    currentEvent.userAgent && knownUserAgents.size > 0
      ? knownUserAgents.has(currentEvent.userAgent)
        ? 0
        : 1
      : 0;

  const knownDevices = new Set(priorLogins.map((l) => l.deviceHash).filter(Boolean));
  const devIsNew =
    currentEvent.deviceHash && knownDevices.size > 0
      ? knownDevices.has(currentEvent.deviceHash)
        ? 0
        : 1
      : 0;

  // Approximate concurrent active sessions (login_success / session_created without subsequent logout/revocation in last 2h)
  const sessionEvents2h = priorEvents.filter((e) => new Date(e.occurredAt || 0).getTime() >= nowMs - 2 * 3600000);
  const uniqueDevicesRecent = new Set(
    sessionEvents2h
      .filter((e) => e.eventType === 'login_success' || e.eventType === 'session_created')
      .map((e) => e.deviceHash || e.ipAddress)
      .filter(Boolean)
  );
  if (currentEvent.eventType === 'login_success' && (currentEvent.deviceHash || currentIp)) {
    uniqueDevicesRecent.add(currentEvent.deviceHash || currentIp);
  }
  const concurrentSessions = Math.max(1, uniqueDevicesRecent.size);

  // User normal login hour mode
  const loginHours = priorLogins
    .map((l) => {
      const d = istDate(new Date(l.occurredAt || l.occurred_at).getTime());
      return d.getUTCHours();
    })
    .filter((h) => Number.isFinite(h));
  let hourDeviation = 0;
  if (loginHours.length >= 3) {
    const counts = new Map();
    for (const h of loginHours) counts.set(h, (counts.get(h) || 0) + 1);
    const modeH = Array.from(counts.entries()).sort((a, b) => b[1] - a[1])[0][0];
    const diff = Math.abs(hour - modeH);
    hourDeviation = Math.min(diff, 24 - diff);
  }

  // Document & permission windows
  const eventsWithCurrent = [...priorEvents, currentEvent];
  const isDocOpen = (e) =>
    e.eventType === 'file_preview' ||
    e.eventType === 'download_request' ||
    e.eventType === 'download_completed' ||
    e.eventType === 'signed_url_issued';
  const isDownload = (e) =>
    e.eventType === 'download_request' ||
    e.eventType === 'download_completed' ||
    e.eventType === 'signed_url_issued';

  const docEvents5m = eventsWithCurrent.filter((e) => isDocOpen(e) && new Date(e.occurredAt || nowMs).getTime() >= win5m);
  const docEvents15m = eventsWithCurrent.filter((e) => isDocOpen(e) && new Date(e.occurredAt || nowMs).getTime() >= win15m);
  const docEvents1h = eventsWithCurrent.filter((e) => isDocOpen(e) && new Date(e.occurredAt || nowMs).getTime() >= win1h);
  const docEvents24h = eventsWithCurrent.filter((e) => isDocOpen(e) && new Date(e.occurredAt || nowMs).getTime() >= win24h);

  const downloads15m = eventsWithCurrent.filter((e) => isDownload(e) && new Date(e.occurredAt || nowMs).getTime() >= win15m);
  const downloads24h = eventsWithCurrent.filter((e) => isDownload(e) && new Date(e.occurredAt || nowMs).getTime() >= win24h);
  const previews24h = eventsWithCurrent.filter((e) => e.eventType === 'file_preview' && new Date(e.occurredAt || nowMs).getTime() >= win24h);

  const openTimestamps1h = docEvents1h
    .map((e) => new Date(e.occurredAt || nowMs).getTime())
    .sort((a, b) => a - b);
  const interOpenDiffs = [];
  for (let i = 1; i < openTimestamps1h.length; i++) {
    interOpenDiffs.push(Math.max(0.1, (openTimestamps1h[i] - openTimestamps1h[i - 1]) / 1000));
  }
  const medianInterOpenS = median(interOpenDiffs);

  const bytes24h = downloads24h.reduce((sum, e) => sum + Number(e.bytesTransferred || 0), 0);
  const uniqueDocsSession = new Set(docEvents1h.map((e) => e.documentId || e.documentTitle).filter(Boolean)).size;
  const downloadToViewRatio =
    downloads24h.length > 0
      ? downloads24h.length / Math.max(1, previews24h.length + downloads24h.length)
      : 0;

  const docById = new Map((documents || []).map((d) => [d.id, d]));
  const userDept = (actor.department || '').trim().toLowerCase();

  let crossDeptCount = 0;
  let nonOwnerCount = 0;
  let classWeightSum = 0;
  let examPaperCount24h = 0;
  const uniqueDepts24h = new Set();

  for (const e of docEvents24h) {
    const doc = docById.get(e.documentId);
    const docDept = (e.department || doc?.department || '').trim().toLowerCase();
    if (docDept) uniqueDepts24h.add(docDept);
    if (userDept && docDept && docDept !== userDept) crossDeptCount += 1;
    if (doc && actor.id && doc.ownerId && doc.ownerId !== actor.id) nonOwnerCount += 1;
    classWeightSum += classificationWeight(doc || { category: e.documentCategory, securityClassification: e.eventMetadata?.classification });
    if (String(e.documentCategory || doc?.category || '').toLowerCase().includes('exam')) {
      examPaperCount24h += 1;
    }
  }

  const rawCrossRatio = docEvents24h.length > 0 ? crossDeptCount / docEvents24h.length : 0;
  const privLevel = roleLevel(actor.role);
  const nonOwnerRatio = docEvents24h.length > 0 ? nonOwnerCount / docEvents24h.length : 0;

  const denied1h = eventsWithCurrent.filter(
    (e) => (e.eventType === 'access_denied' || e.outcome === 'denied') && new Date(e.occurredAt || nowMs).getTime() >= win1h
  ).length;
  const permGrants24h = eventsWithCurrent.filter(
    (e) => e.eventType === 'permission_granted' && new Date(e.occurredAt || nowMs).getTime() >= win24h
  ).length;
  const broadShareFlag = eventsWithCurrent.some(
    (e) =>
      e.eventType === 'permission_granted' &&
      new Date(e.occurredAt || nowMs).getTime() >= win24h &&
      (e.eventMetadata?.accessLevel === 'Institution' || e.eventMetadata?.broadShare === true)
  )
    ? 1
    : 0;
  const approvalIrregularity = eventsWithCurrent.filter(
    (e) =>
      e.eventType === 'approval_reviewed' &&
      new Date(e.occurredAt || nowMs).getTime() >= win24h &&
      e.eventMetadata?.decision === 'rejected'
  ).length;

  const firstDl = downloads24h[0];
  const timeToFirstDl =
    firstDl && lastLoginMs && new Date(firstDl.occurredAt || nowMs).getTime() >= lastLoginMs
      ? Math.max(1, (new Date(firstDl.occurredAt || nowMs).getTime() - lastLoginMs) / 1000)
      : null;

  const search15m = eventsWithCurrent.filter(
    (e) => e.eventMetadata?.source === 'search' && new Date(e.occurredAt || nowMs).getTime() >= win15m
  ).length;
  const searchToOpen = search15m > 0 ? search15m / Math.max(1, docEvents15m.length) : 0;

  const tamperAttempts = eventsWithCurrent.filter(
    (e) =>
      (e.eventType === 'role_change' || e.eventType === 'department_change' || e.eventType === 'access_denied') &&
      new Date(e.occurredAt || nowMs).getTime() >= win24h &&
      e.eventMetadata?.tamperAttempt === true
  ).length;

  const archiveDeleteBurst24h = eventsWithCurrent.filter(
    (e) => (e.eventType === 'archive' || e.eventType === 'delete') && new Date(e.occurredAt || nowMs).getTime() >= win24h
  ).length;
  const fileReplace24h = eventsWithCurrent.filter(
    (e) => e.eventType === 'file_replace' && new Date(e.occurredAt || nowMs).getTime() >= win24h
  ).length;
  const offHoursDlBurst = isOffHours === 1 && downloads15m.length >= 3 ? 1 : 0;

  // User & Department Z-score baselines across prior days (when >= 3 days of history exist)
  const dayBuckets = new Map();
  const dlBytesByDay = new Map();
  for (const e of priorEvents) {
    const dayKey = String(e.occurredAt || '').slice(0, 10);
    if (!dayKey) continue;
    if (isDocOpen(e)) dayBuckets.set(dayKey, (dayBuckets.get(dayKey) || 0) + 1);
    if (isDownload(e)) dlBytesByDay.set(dayKey, (dlBytesByDay.get(dayKey) || 0) + Number(e.bytesTransferred || 0));
  }
  const computeZ = (currentVal, samples) => {
    if (samples.length < 3) return { value: 0, status: 'partial' };
    const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
    const variance = samples.reduce((a, b) => a + (b - mean) ** 2, 0) / samples.length;
    const sd = Math.sqrt(variance);
    return {
      value: sd > 0.1 ? Math.max(-5, Math.min(12, (currentVal - mean) / sd)) : 0,
      status: 'available',
    };
  };

  const userOpensZ = computeZ(docEvents24h.length, Array.from(dayBuckets.values()));
  const userBytesZ = computeZ(bytes24h, Array.from(dlBytesByDay.values()));

  const deptByDay = new Map();
  for (const e of departmentEvents || []) {
    const dayKey = String(e.occurredAt || '').slice(0, 10);
    if (dayKey && isDocOpen(e)) deptByDay.set(dayKey, (deptByDay.get(dayKey) || 0) + 1);
  }
  const deptOpensZ = computeZ(docEvents24h.length, Array.from(deptByDay.values()));

  const priorCategories = new Set(priorEvents.map((e) => e.documentCategory).filter(Boolean));
  const newCatFlag =
    currentEvent.documentCategory && priorCategories.size > 0 && !priorCategories.has(currentEvent.documentCategory) ? 1 : 0;
  const priorDepts = new Set(priorEvents.map((e) => (e.department || '').toLowerCase()).filter(Boolean));
  const curEvtDept = (currentEvent.department || '').toLowerCase();
  const newDeptFlag = curEvtDept && priorDepts.size > 0 && !priorDepts.has(curEvtDept) ? 1 : 0;

  // Assemble exact 49 active features + explicit missing/partial flags
  const rawFeatures = {
    login_hour_sin: Number(Math.sin((2 * Math.PI * hour) / 24).toFixed(4)),
    login_hour_cos: Number(Math.cos((2 * Math.PI * hour) / 24).toFixed(4)),
    login_day_of_week: dayOfWeek,
    is_off_hours_login: isOffHours,
    hours_since_last_login: hoursSinceLastLogin ?? COLD_START_DEFAULTS.hours_since_last_login,
    failed_logins_last_15m: failed15m,
    failed_logins_last_24h: failed24h,
    ip_address_is_new: ipIsNew,
    ip_subnet_changed: ipSubnetChanged,
    asn_changed: currentEvent.asnHint && lastLogin?.asnHint ? (currentEvent.asnHint !== lastLogin.asnHint ? 1 : 0) : 0,
    is_campus_network: currentEvent.isCampusNetwork === true ? 1 : currentEvent.isCampusNetwork === false ? 0 : 0,
    is_vpn_proxy_tor: currentEvent.isVpnProxyTor === true ? 1 : 0,
    geo_distance_km_from_last: currentEvent.geoDistanceKm !== null && currentEvent.geoDistanceKm !== undefined ? Number(currentEvent.geoDistanceKm) : 0,
    impossible_travel_velocity_kmh:
      currentEvent.geoDistanceKm !== null && currentEvent.geoDistanceKm !== undefined && hoursSinceLastLogin
        ? Number(currentEvent.geoDistanceKm) / Math.max(hoursSinceLastLogin, 0.05)
        : 0,
    user_agent_is_new: uaIsNew,
    device_fingerprint_is_new: devIsNew,
    concurrent_sessions_count: concurrentSessions,
    role_privilege_level: privLevel,

    docs_opened_5m: docEvents5m.length,
    docs_opened_1h: docEvents1h.length,
    docs_downloaded_15m: downloads15m.length,
    docs_downloaded_24h: downloads24h.length,
    access_rate_per_minute: Number((docEvents5m.length / 5).toFixed(2)),
    median_inter_open_seconds: medianInterOpenS ?? COLD_START_DEFAULTS.median_inter_open_seconds,
    total_bytes_downloaded_24h: bytes24h,
    unique_docs_touched_session: uniqueDocsSession,
    download_to_view_ratio: Number(downloadToViewRatio.toFixed(3)),

    cross_department_access_ratio: Number((privLevel === 3 ? rawCrossRatio * 0.3 : rawCrossRatio).toFixed(3)),
    unique_depts_accessed_24h: Math.max(uniqueDepts24h.size, curEvtDept ? 1 : 0),
    is_non_owner_access_ratio: Number(nonOwnerRatio.toFixed(3)),
    classification_weighted_access: classWeightSum,
    exam_paper_access_count_24h: examPaperCount24h,
    denied_access_attempts_1h: denied1h,
    permission_grants_made_24h: permGrants24h,
    broad_or_external_share_flag: broadShareFlag,
    approval_bypass_or_reject_spike: approvalIrregularity,

    time_to_first_download_s: timeToFirstDl ?? COLD_START_DEFAULTS.time_to_first_download_s,
    search_queries_15m: search15m,
    search_to_open_ratio: Number(searchToOpen.toFixed(3)),
    role_or_dept_tamper_attempts: tamperAttempts,
    archive_or_delete_burst_24h: archiveDeleteBurst24h,
    file_replace_count_24h: fileReplace24h,
    off_hours_download_burst_flag: offHoursDlBurst,

    docs_opened_zscore_user: Number(userOpensZ.value.toFixed(3)),
    docs_opened_zscore_dept: Number(deptOpensZ.value.toFixed(3)),
    download_bytes_zscore_user: Number(userBytesZ.value.toFixed(3)),
    hour_deviation_from_user_mode: Number(hourDeviation.toFixed(2)),
    new_doc_category_accessed: newCatFlag,
    new_dept_accessed: newDeptFlag,

    // Disabled by USE_HISTORY_FEATURES = False (leakage protection)
    rolling_risk_ema_7d: null,
    prev_high_risk_alerts_30d: null,
  };

  // Explicit per-feature collection status (Section 12: never silently claim missing signals are valid)
  const coverage = {};
  for (const f of ALL_FEATURES) {
    if (HISTORY_LEAKAGE_FEATURES.includes(f)) {
      coverage[f] = 'excluded_leakage';
    } else if (f === 'asn_changed' || f === 'geo_distance_km_from_last' || f === 'impossible_travel_velocity_kmh') {
      coverage[f] = currentEvent.geoDistanceKm !== undefined && currentEvent.geoDistanceKm !== null ? 'available' : 'missing';
    } else if (f === 'is_vpn_proxy_tor') {
      coverage[f] = typeof currentEvent.isVpnProxyTor === 'boolean' ? 'available' : 'missing';
    } else if (f === 'is_campus_network') {
      coverage[f] = typeof currentEvent.isCampusNetwork === 'boolean' ? 'available' : 'missing';
    } else if (f === 'docs_opened_zscore_user' || f === 'download_bytes_zscore_user') {
      coverage[f] = userOpensZ.status;
    } else if (f === 'docs_opened_zscore_dept') {
      coverage[f] = deptOpensZ.status;
    } else if (f === 'ip_address_is_new' || f === 'ip_subnet_changed') {
      coverage[f] = currentIp ? 'available' : 'missing';
    } else if (f === 'user_agent_is_new' || f === 'device_fingerprint_is_new') {
      coverage[f] = currentEvent.userAgent ? 'available' : 'missing';
    } else if (f === 'hours_since_last_login') {
      coverage[f] = hoursSinceLastLogin !== null ? 'available' : 'partial';
    } else {
      coverage[f] = 'available';
    }
  }

  const missingFeatures = Object.entries(coverage)
    .filter(([, st]) => st === 'missing')
    .map(([k]) => k);
  const partialFeatures = Object.entries(coverage)
    .filter(([, st]) => st === 'partial')
    .map(([k]) => k);

  return {
    features: rawFeatures,
    coverage,
    missingFeatures,
    partialFeatures,
    metadata: {
      lastLoginAt: lastLogin?.occurredAt || null,
      lastLoginIp: lastLogin?.ipAddress || null,
      lastLoginDevice: lastLogin?.userAgent || null,
      knownDeviceCount: knownDevices.size,
      knownIpCount: knownIps.size,
      historyDaysCount: dayBuckets.size,
    },
  };
}
