/**
 * LAYER 3 — DETERMINISTIC SECURITY RULE ENGINE
 * Evaluates verified telemetry events against deterministic policy & threshold rules:
 * - Login Anomalies (new IP/network, new device, off-hours, failed bursts, concurrency, travel/VPN if supplied)
 * - Bulk Document Activity (downloads, rapid opens, volume, download-to-preview ratio)
 * - Sensitive Document Access (exam papers, restricted documents, new categories)
 * - Department Boundary Violations (cross-dept requests, denied attempts, role/dept tampering)
 * - Permission Misuse (unusual grants, broad sharing, approval bypass/reject spikes)
 * - Destructive File Activity (file replacements, archive/delete bursts)
 */

const SENSITIVITY_MULTIPLIER = {
  low: 1.4,
  medium: 1.0,
  high: 0.7,
};

function scaleThreshold(base, sensitivity = 'medium', minVal = 1) {
  const mult = SENSITIVITY_MULTIPLIER[sensitivity] || 1.0;
  return Math.max(minVal, Math.round(base * mult));
}

function classifyRiskLevel(score, settings = {}) {
  const critical = Number(settings.criticalRiskThreshold ?? 85);
  const high = Number(settings.highRiskThreshold ?? 70);
  const medium = Number(settings.mediumRiskThreshold ?? 40);
  if (score >= critical) return { severity: 'critical', label: 'Critical attention' };
  if (score >= high) return { severity: 'high', label: 'High attention' };
  if (score >= medium) return { severity: 'medium', label: 'Elevated' };
  return { severity: 'low', label: 'Normal' };
}

export function evaluateDeterministicRules({
  event = {},
  features = {},
  coverage = {},
  settings = {},
  metadata = {},
}) {
  const triggers = [];
  let maxCategory = null;
  let maxSubcategory = 'general';
  let basePoints = 0;

  const loginSens = settings.loginSensitivity || 'medium';
  const fileSens = settings.fileSensitivity || 'medium';
  const privSens = settings.privilegeSensitivity || 'medium';

  const isAuthEvent = event.category === 'auth' || String(event.eventType || '').includes('login') || event.eventType === 'session_created';

  // ── A. LOGIN ANOMALY SIGNALS ──────────────────────────────────────────────
  if (isAuthEvent) {
    const failed15Limit = scaleThreshold(3, loginSens, 2);
    const failed24Limit = scaleThreshold(6, loginSens, 3);

    if (features.failed_logins_last_15m >= failed15Limit) {
      triggers.push({
        ruleId: 'LOGIN_FAILED_BURST_15M',
        category: 'login_anomaly',
        subcategory: 'repeated_failed_logins',
        severityWeight: 48,
        explanation: `${features.failed_logins_last_15m} failed login attempts recorded within 15 minutes.`,
      });
    } else if (features.failed_logins_last_24h >= failed24Limit) {
      triggers.push({
        ruleId: 'LOGIN_FAILED_BURST_24H',
        category: 'login_anomaly',
        subcategory: 'repeated_failed_logins',
        severityWeight: 35,
        explanation: `${features.failed_logins_last_24h} failed login attempts recorded over 24 hours.`,
      });
    }

    if (coverage.geo_distance_km_from_last === 'available' && features.impossible_travel_velocity_kmh > 900 && features.geo_distance_km_from_last > 500) {
      triggers.push({
        ruleId: 'LOGIN_IMPOSSIBLE_TRAVEL',
        category: 'login_anomaly',
        subcategory: 'impossible_travel',
        severityWeight: 55,
        explanation: `Successive login distance (${Math.round(features.geo_distance_km_from_last)} km) implies implausible travel speed.`,
      });
    }

    if (features.ip_address_is_new === 1 && features.device_fingerprint_is_new === 1 && features.is_off_hours_login === 1) {
      triggers.push({
        ruleId: 'LOGIN_NEW_IP_DEVICE_OFFHOURS',
        category: 'login_anomaly',
        subcategory: 'new_network_device_offhours',
        severityWeight: 44,
        explanation: 'Sign-in from an unfamiliar IP network and new browser/device outside typical hours.',
      });
    } else if (features.ip_address_is_new === 1 && features.device_fingerprint_is_new === 1) {
      triggers.push({
        ruleId: 'LOGIN_NEW_IP_AND_DEVICE',
        category: 'login_anomaly',
        subcategory: 'new_network_and_device',
        severityWeight: 28,
        explanation: 'Sign-in from both a new network address and an unrecognized browser/device.',
      });
    } else if (features.ip_address_is_new === 1 && metadata.knownIpCount > 0) {
      triggers.push({
        ruleId: 'LOGIN_NEW_NETWORK',
        category: 'login_anomaly',
        subcategory: 'new_network',
        severityWeight: 18,
        explanation: 'Sign-in from an IP address not seen in prior sessions for this account.',
      });
    }

    if (features.concurrent_sessions_count >= scaleThreshold(3, loginSens, 2)) {
      triggers.push({
        ruleId: 'LOGIN_CONCURRENT_SESSIONS',
        category: 'login_anomaly',
        subcategory: 'session_concurrency',
        severityWeight: 32,
        explanation: `${features.concurrent_sessions_count} distinct active device/IP session contexts seen within 2 hours.`,
      });
    }

    if (coverage.is_vpn_proxy_tor === 'available' && features.is_vpn_proxy_tor === 1 && (features.ip_address_is_new === 1 || features.is_off_hours_login === 1)) {
      triggers.push({
        ruleId: 'LOGIN_VPN_RELAY_CONTEXT',
        category: 'login_anomaly',
        subcategory: 'anonymized_network',
        severityWeight: 22,
        explanation: 'Sign-in routed through a detected VPN, proxy, or relay alongside unfamiliar session context.',
      });
    }

    if (features.hour_deviation_from_user_mode >= 6 && (features.user_agent_is_new === 1 || features.ip_address_is_new === 1)) {
      triggers.push({
        ruleId: 'LOGIN_HOUR_DEVIATION',
        category: 'login_anomaly',
        subcategory: 'unusual_login_time',
        severityWeight: 20,
        explanation: `Login hour differs by ${Math.round(features.hour_deviation_from_user_mode)} hours from this user's typical sign-in schedule.`,
      });
    }
  }

  // ── B. BULK DOCUMENT ACTIVITY ─────────────────────────────────────────────
  const dl15Limit = scaleThreshold(5, fileSens, 3);
  const open5mLimit = scaleThreshold(8, fileSens, 4);
  const dl24Limit = scaleThreshold(15, fileSens, 8);

  if (features.docs_downloaded_15m >= dl15Limit || features.docs_downloaded_24h >= dl24Limit) {
    triggers.push({
      ruleId: 'BULK_DOWNLOAD_BURST',
      category: 'bulk_document',
      subcategory: 'download_burst',
      severityWeight: 48,
      explanation: `${features.docs_downloaded_15m} downloads in 15 minutes (${features.docs_downloaded_24h} in 24 hours).`,
    });
  }
  if (features.docs_opened_5m >= open5mLimit || (features.docs_opened_1h >= 5 && features.median_inter_open_seconds < 4)) {
    triggers.push({
      ruleId: 'RAPID_DOCUMENT_OPENING',
      category: 'bulk_document',
      subcategory: 'rapid_access',
      severityWeight: 42,
      explanation: `${features.docs_opened_5m} documents accessed in 5 minutes (median interval ${Math.round(features.median_inter_open_seconds)}s).`,
    });
  }
  if (features.total_bytes_downloaded_24h >= 100 * 1024 * 1024) {
    triggers.push({
      ruleId: 'LARGE_DOWNLOAD_VOLUME',
      category: 'bulk_document',
      subcategory: 'large_volume',
      severityWeight: 40,
      explanation: `${Math.round(features.total_bytes_downloaded_24h / (1024 * 1024))} MB downloaded over the last 24 hours.`,
    });
  }
  if (features.docs_downloaded_24h >= 4 && features.download_to_view_ratio >= 0.85) {
    triggers.push({
      ruleId: 'HIGH_DOWNLOAD_TO_PREVIEW_RATIO',
      category: 'bulk_document',
      subcategory: 'download_without_preview',
      severityWeight: 32,
      explanation: 'Documents are being downloaded directly without preceding previews.',
    });
  }

  // ── C. SENSITIVE DOCUMENT ACCESS ──────────────────────────────────────────
  if (features.exam_paper_access_count_24h >= scaleThreshold(5, fileSens, 3)) {
    triggers.push({
      ruleId: 'SENSITIVE_EXAM_ACCESS_SPIKE',
      category: 'sensitive_document',
      subcategory: 'exam_paper_access',
      severityWeight: 38,
      explanation: `${features.exam_paper_access_count_24h} exam paper document events in 24 hours.`,
    });
  }
  if (
    event.outcome !== 'denied' &&
    features.new_doc_category_accessed === 1 &&
    features.classification_weighted_access >= 16
  ) {
    triggers.push({
      ruleId: 'NEW_SENSITIVE_CATEGORY',
      category: 'sensitive_document',
      subcategory: 'new_sensitive_category',
      severityWeight: 26,
      explanation: 'Accessed sensitive restricted document categories not previously observed in user history.',
    });
  }

  // ── D. DEPARTMENT BOUNDARY VIOLATIONS ─────────────────────────────────────
  const deniedLimit = scaleThreshold(3, privSens, 2);
  if (event.eventType === 'access_denied' || event.outcome === 'denied') {
    if (features.denied_access_attempts_1h >= deniedLimit) {
      triggers.push({
        ruleId: 'REPEATED_DENIED_ACCESS',
        category: 'department_boundary',
        subcategory: 'repeated_denied_attempts',
        severityWeight: 52,
        explanation: `${features.denied_access_attempts_1h} denied access attempts recorded within 1 hour.`,
      });
    } else {
      triggers.push({
        ruleId: 'DENIED_BOUNDARY_REQUEST',
        category: 'department_boundary',
        subcategory: 'unauthorized_request',
        severityWeight: 30,
        explanation: 'Unauthorized cross-department or restricted resource request was blocked.',
      });
    }
  }
  if (features.role_or_dept_tamper_attempts >= 1) {
    triggers.push({
      ruleId: 'PRIVILEGE_TAMPER_ATTEMPT',
      category: 'department_boundary',
      subcategory: 'tamper_attempt',
      severityWeight: 62,
      explanation: `${features.role_or_dept_tamper_attempts} attempted role or department privilege boundary violation(s).`,
    });
  }

  // ── E. PERMISSION MISUSE ──────────────────────────────────────────────────
  if (features.broad_or_external_share_flag === 1 && event.eventType === 'permission_granted') {
    triggers.push({
      ruleId: 'BROAD_PERMISSION_GRANT',
      category: 'permission_misuse',
      subcategory: 'broad_sharing',
      severityWeight: 42,
      explanation: 'Document permissions were widened to institution-wide or broad sharing scope.',
    });
  }
  if (features.permission_grants_made_24h >= scaleThreshold(5, privSens, 3)) {
    triggers.push({
      ruleId: 'PERMISSION_GRANT_BURST',
      category: 'permission_misuse',
      subcategory: 'unusual_permission_grants',
      severityWeight: 36,
      explanation: `${features.permission_grants_made_24h} permission grants issued within 24 hours.`,
    });
  }
  if (features.approval_bypass_or_reject_spike >= 3) {
    triggers.push({
      ruleId: 'APPROVAL_REJECTION_SPIKE',
      category: 'permission_misuse',
      subcategory: 'approval_irregularity',
      severityWeight: 34,
      explanation: `${features.approval_bypass_or_reject_spike} rejected or irregular approval transitions in 24 hours.`,
    });
  }

  // ── F. DESTRUCTIVE FILE ACTIVITY ──────────────────────────────────────────
  if (features.archive_or_delete_burst_24h >= scaleThreshold(4, fileSens, 3)) {
    triggers.push({
      ruleId: 'DESTRUCTIVE_ARCHIVE_DELETE_BURST',
      category: 'destructive_activity',
      subcategory: 'archive_delete_burst',
      severityWeight: 54,
      explanation: `${features.archive_or_delete_burst_24h} document archive or deletion actions within 24 hours.`,
    });
  }
  if (features.file_replace_count_24h >= scaleThreshold(4, fileSens, 3)) {
    triggers.push({
      ruleId: 'DESTRUCTIVE_FILE_REPLACE_BURST',
      category: 'destructive_activity',
      subcategory: 'file_replacement_burst',
      severityWeight: 44,
      explanation: `${features.file_replace_count_24h} document file replacements within 24 hours.`,
    });
  }

  if (triggers.length > 0) {
    // Combine strongest trigger + diminishing secondary contributions
    const sorted = [...triggers].sort((a, b) => b.severityWeight - a.severityWeight);
    maxCategory = sorted[0].category;
    maxSubcategory = sorted[0].subcategory;
    basePoints = sorted[0].severityWeight + sorted.slice(1, 4).reduce((s, t) => s + t.severityWeight * 0.35, 0);
  }

  const ruleScore = Math.min(99, Math.max(0, Math.round(basePoints)));
  const classification = classifyRiskLevel(ruleScore, settings);

  return {
    triggered: triggers.length > 0,
    ruleScore,
    severity: classification.severity,
    severityLabel: classification.label,
    primaryCategory: maxCategory || (isAuthEvent ? 'login_anomaly' : 'bulk_document'),
    primarySubcategory: maxSubcategory,
    triggers,
  };
}
