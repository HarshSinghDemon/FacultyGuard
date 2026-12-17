/**
 * LAYER 3 — PLAIN-LANGUAGE SECURITY PRESENTER (PHASE 2 & PHASE 7)
 * Translates technical security rules, events, and reviews into simple,
 * non-technical institutional English using strictly 4 plain statuses:
 *   Needs Review | Under Review | Resolved | Marked as Normal
 */

export function translateAlertStatus(alert = {}) {
  const st = String(alert.status || '').toLowerCase();
  const inv = String(alert.investigationStatus || '').toLowerCase();

  if (st === 'resolved' || inv === 'resolved') {
    return { plainStatus: 'Resolved', plainTone: 'safe' };
  }
  if (st === 'dismissed' || inv === 'false_positive' || st === 'normal') {
    return { plainStatus: 'Marked as Normal', plainTone: 'safe' };
  }
  if (['investigating', 'in_progress', 'pending_user_verification', 'escalated'].includes(inv) || st === 'escalated') {
    return { plainStatus: 'Under Review', plainTone: 'warn' };
  }
  return { plainStatus: 'Needs Review', plainTone: 'alert' };
}

export function translateInvestigationStatusLabel(status = 'new') {
  const s = String(status || '').toLowerCase();
  if (['in_progress', 'investigating', 'pending_user_verification', 'escalated'].includes(s)) {
    return 'Under Review';
  }
  if (s === 'resolved') return 'Resolved';
  if (s === 'false_positive') return 'Marked as Normal';
  return 'Needs Review';
}

function getTriggerIds(alert = {}) {
  return new Set((alert.ruleTriggers || []).map((t) => String(t.ruleId || t.code || '').toUpperCase()));
}

export function translateLoginEventPlain(alert = {}, linkedEv = null) {
  const trigs = getTriggerIds(alert);
  const fv = linkedEv?.featureVector || {};

  if (trigs.has('LOGIN_FAILED_BURST_15M') || trigs.has('LOGIN_FAILED_BURST_24H') || Number(fv.failed_logins_last_15m || 0) >= 2) {
    const count = Number(fv.failed_logins_last_15m || fv.failed_logins_last_24h || 0);
    return {
      plainTitle: 'Repeated failed sign-in attempts',
      plainExplanation:
        count > 1
          ? `${count} unsuccessful sign-in attempts occurred in a short period.`
          : 'Several unsuccessful sign-in attempts occurred.',
      recommendedNextStep:
        'Check with the staff member whether they mistyped their password or reset it recently.',
    };
  }

  if (trigs.has('LOGIN_IMPOSSIBLE_TRAVEL')) {
    return {
      plainTitle: 'Unusual sign-in location pattern',
      plainExplanation: 'Two sign-ins happened from distant networks in a short time window.',
      recommendedNextStep: 'Check whether the user switched campus VPN or mobile networks.',
    };
  }

  if (trigs.has('LOGIN_CONCURRENT_SESSIONS') || Number(fv.concurrent_sessions_count || 1) > 1) {
    return {
      plainTitle: 'Simultaneous sessions detected',
      plainExplanation: 'Two active sessions were detected in an unusual pattern.',
      recommendedNextStep: 'Verify whether the user is signed in on multiple devices or sign out old sessions.',
    };
  }

  if (trigs.has('LOGIN_NEW_IP_AND_DEVICE') || trigs.has('LOGIN_NEW_IP_DEVICE_OFFHOURS')) {
    return {
      plainTitle: 'Unusual sign-in from new device and network',
      plainExplanation: 'This account signed in from a device and network not previously seen.',
      recommendedNextStep: 'Confirm the new device belongs to the staff member.',
    };
  }

  if (fv.device_fingerprint_is_new === 1 || fv.user_agent_is_new === 1) {
    return {
      plainTitle: 'Sign-in from an unrecognized device',
      plainExplanation: 'This account signed in from a browser or device not previously seen.',
      recommendedNextStep: 'Confirm whether the user started using a new computer or browser.',
    };
  }

  if (trigs.has('LOGIN_NEW_NETWORK') || fv.ip_address_is_new === 1) {
    return {
      plainTitle: 'Sign-in from an unfamiliar network',
      plainExplanation: 'The account signed in from a network address not previously seen.',
      recommendedNextStep: 'Verify whether the user signed in from off-campus or a mobile network.',
    };
  }

  return {
    plainTitle: 'Unusual sign-in activity',
    plainExplanation: 'Sign-in activity differed from this account’s usual pattern and should be checked.',
    recommendedNextStep: 'Confirm with the user if unfamiliar, or mark as normal if expected.',
  };
}

export function translateFileEventPlain(alert = {}, linkedEv = null) {
  const trigs = getTriggerIds(alert);
  const fv = linkedEv?.featureVector || {};
  const sub = String(alert.subcategory || '').toLowerCase();
  const cat = String(alert.category || '').toLowerCase();

  const isDenied =
    linkedEv?.outcome === 'denied' ||
    trigs.has('REPEATED_DENIED_ACCESS') ||
    trigs.has('DENIED_BOUNDARY_REQUEST') ||
    trigs.has('PRIVILEGE_TAMPER_ATTEMPT');

  const accessOutcome = isDenied ? 'Denied' : 'Allowed';

  if (
    trigs.has('REPEATED_DENIED_ACCESS') ||
    trigs.has('DENIED_BOUNDARY_REQUEST') ||
    trigs.has('PRIVILEGE_TAMPER_ATTEMPT') ||
    cat === 'department_boundary' ||
    sub.includes('boundary') ||
    sub.includes('denied') ||
    sub.includes('tamper')
  ) {
    return {
      fileCategoryKey: 'cross_dept_denied',
      fileCategoryLabel: "Attempt to access another department's files",
      plainTitle: "Access to another department's file was denied",
      plainExplanation:
        'An attempt to view, modify, or manage restricted files outside this user’s permission scope was blocked.',
      accessOutcome: 'Denied',
      recommendedNextStep: 'Check whether access was requested by mistake or permissions need adjustment.',
    };
  }

  if (trigs.has('BROAD_PERMISSION_GRANT') || Number(fv.broad_or_external_share_flag || 0) === 1) {
    return {
      fileCategoryKey: 'unusual_sharing',
      fileCategoryLabel: 'Unusual sharing activity',
      plainTitle: 'Broad sharing change',
      plainExplanation: 'A document was shared more widely across the institution than usual.',
      accessOutcome,
      recommendedNextStep: 'Check the file’s sharing permissions to confirm broad access was intended.',
    };
  }

  if (
    trigs.has('PERMISSION_GRANT_BURST') ||
    trigs.has('APPROVAL_REJECTION_SPIKE') ||
    cat === 'permission_misuse' ||
    sub.includes('permission')
  ) {
    return {
      fileCategoryKey: 'permission_change',
      fileCategoryLabel: 'Suspicious permission changes',
      plainTitle: 'Suspicious permission changes',
      plainExplanation: 'Document permission settings were changed unexpectedly or repeatedly.',
      accessOutcome,
      recommendedNextStep: 'Verify recent sharing changes on this document.',
    };
  }

  if (
    trigs.has('DESTRUCTIVE_ARCHIVE_DELETE_BURST') ||
    trigs.has('DESTRUCTIVE_FILE_REPLACE_BURST') ||
    cat === 'destructive_activity' ||
    sub.includes('archive') ||
    sub.includes('delete') ||
    sub.includes('replace')
  ) {
    const isDelete = trigs.has('DESTRUCTIVE_ARCHIVE_DELETE_BURST') || sub.includes('delete') || sub.includes('archive');
    return {
      fileCategoryKey: 'replace_or_delete',
      fileCategoryLabel: 'Unusual file replacement or deletion',
      plainTitle: isDelete ? 'Unusual file deletion activity' : 'Unusual file replacement activity',
      plainExplanation: isDelete
        ? 'Several documents were archived or deleted within a short period.'
        : 'Multiple document files were replaced unusually quickly.',
      accessOutcome,
      recommendedNextStep: 'Confirm with the document owner that these removals or updates were intentional.',
    };
  }

  if (trigs.has('SENSITIVE_EXAM_ACCESS_SPIKE') || trigs.has('NEW_SENSITIVE_CATEGORY') || cat === 'sensitive_document') {
    return {
      fileCategoryKey: 'sensitive_access',
      fileCategoryLabel: 'Unusual access to sensitive documents',
      plainTitle: 'Unusual access to sensitive documents',
      plainExplanation: 'Confidential or exam materials were accessed outside the user’s normal pattern.',
      accessOutcome,
      recommendedNextStep: 'Verify whether access aligns with current examination or coursework duties.',
    };
  }

  if (trigs.has('RAPID_DOCUMENT_OPENS') && Number(fv.docs_downloaded_15m || 0) < 3) {
    return {
      fileCategoryKey: 'rapid_opens',
      fileCategoryLabel: 'Many documents opened quickly',
      plainTitle: 'Many documents opened in a short time',
      plainExplanation: 'Multiple documents were opened rapidly within a few minutes.',
      accessOutcome,
      recommendedNextStep: 'Mark as normal if the user was reviewing course folders.',
    };
  }

  return {
    fileCategoryKey: 'too_many_downloads',
    fileCategoryLabel: 'Too many files downloaded',
    plainTitle: 'Too many documents downloaded',
    plainExplanation: 'This account downloaded considerably more documents than usual in a short period.',
    accessOutcome,
    recommendedNextStep: 'Check whether the downloads relate to scheduled syllabus prep or backup.',
  };
}

export function translateAnyEventPlain(alert = {}, linkedEv = null) {
  const cat = String(alert.category || '').toLowerCase();
  const sub = String(alert.subcategory || '').toLowerCase();
  const isLogin = cat === 'login_anomaly' || sub.startsWith('login_') || sub.includes('travel') || sub.includes('failed_login');
  const translated = isLogin ? translateLoginEventPlain(alert, linkedEv) : translateFileEventPlain(alert, linkedEv);
  const { plainStatus, plainTone } = translateAlertStatus(alert);
  return {
    isLogin,
    ...translated,
    plainStatus,
    plainTone,
    uncertainNote: 'This is an unusual pattern that needs checking, not proof of misconduct.',
  };
}

export function translateRawEventDescription(ev = {}) {
  const t = String(ev.eventType || '');
  const title = ev.documentTitle ? `"${ev.documentTitle}"` : 'a document';
  switch (t) {
    case 'login_success':
      return 'Signed in successfully';
    case 'login_failed':
      return 'Failed sign-in attempt';
    case 'logout':
      return 'Signed out';
    case 'session_created':
      return 'New session started';
    case 'session_revoked':
      return 'Session signed out by administrator';
    case 'file_preview':
      return `Previewed ${title}`;
    case 'signed_url_issued':
      return `Requested access to ${title}`;
    case 'download_completed':
      return `Downloaded ${title}`;
    case 'upload':
      return `Uploaded ${title}`;
    case 'file_replace':
      return `Replaced ${title}`;
    case 'archive':
      return `Archived ${title}`;
    case 'delete':
      return `Deleted ${title}`;
    case 'permission_granted':
      return `Updated sharing or permissions for ${title}`;
    case 'permission_revoked':
      return `Removed sharing permissions on ${title}`;
    case 'access_denied':
      return `Access denied on ${ev.documentTitle || 'restricted resource'}`;
    case 'role_change':
      return 'Account role updated';
    case 'department_change':
      return 'Department assignment updated';
    case 'user_suspended':
      return 'Account suspended';
    default:
      return t.replace(/_/g, ' ');
  }
}
