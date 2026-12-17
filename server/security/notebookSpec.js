/**
 * LAYER 3 — NOTEBOOK SPECIFICATION (Extracted from mod (1).ipynb)
 * Defines exact 51 features across Groups A–E, 49 active features (with 2 history
 * features disabled to prevent leakage), LOG_COLS transforms, cold-start defaults,
 * and plain-language SHAP / autoencoder labels.
 */

export const MODEL_VERSION = 'fg-sec-v2.0-canonical-final';
export const CANONICAL_PIPELINE_NAME = 'score_event_final';
export const EXPECTED_ENSEMBLE_ARTIFACTS = [
  'artifacts/autoencoder.pt',
  'artifacts/mlp.pt',
  'artifacts/dl_scaler.joblib',
  'artifacts/stacker.joblib',
  'artifacts/ensemble_calibrator.joblib',
  'artifacts/ensemble_config.json',
];

export const GROUP_A_LOGIN = [
  'login_hour_sin',
  'login_hour_cos',
  'login_day_of_week',
  'is_off_hours_login',
  'hours_since_last_login',
  'failed_logins_last_15m',
  'failed_logins_last_24h',
  'ip_address_is_new',
  'ip_subnet_changed',
  'asn_changed',
  'is_campus_network',
  'is_vpn_proxy_tor',
  'geo_distance_km_from_last',
  'impossible_travel_velocity_kmh',
  'user_agent_is_new',
  'device_fingerprint_is_new',
  'concurrent_sessions_count',
  'role_privilege_level',
];

export const GROUP_B_DOCUMENT = [
  'docs_opened_5m',
  'docs_opened_1h',
  'docs_downloaded_15m',
  'docs_downloaded_24h',
  'access_rate_per_minute',
  'median_inter_open_seconds',
  'total_bytes_downloaded_24h',
  'unique_docs_touched_session',
  'download_to_view_ratio',
];

export const GROUP_C_PERMISSIONS = [
  'cross_department_access_ratio',
  'unique_depts_accessed_24h',
  'is_non_owner_access_ratio',
  'classification_weighted_access',
  'exam_paper_access_count_24h',
  'denied_access_attempts_1h',
  'permission_grants_made_24h',
  'broad_or_external_share_flag',
  'approval_bypass_or_reject_spike',
];

export const GROUP_D_DESTRUCTIVE = [
  'time_to_first_download_s',
  'search_queries_15m',
  'search_to_open_ratio',
  'role_or_dept_tamper_attempts',
  'archive_or_delete_burst_24h',
  'file_replace_count_24h',
  'off_hours_download_burst_flag',
];

export const GROUP_E_BASELINES = [
  'docs_opened_zscore_user',
  'docs_opened_zscore_dept',
  'download_bytes_zscore_user',
  'hour_deviation_from_user_mode',
  'new_doc_category_accessed',
  'new_dept_accessed',
  'rolling_risk_ema_7d',
  'prev_high_risk_alerts_30d',
];

export const HISTORY_LEAKAGE_FEATURES = [
  'rolling_risk_ema_7d',
  'prev_high_risk_alerts_30d',
];

export const ALL_FEATURES = [
  ...GROUP_A_LOGIN,
  ...GROUP_B_DOCUMENT,
  ...GROUP_C_PERMISSIONS,
  ...GROUP_D_DESTRUCTIVE,
  ...GROUP_E_BASELINES,
];

export const ACTIVE_FEATURES = ALL_FEATURES.filter(
  (f) => !HISTORY_LEAKAGE_FEATURES.includes(f)
);

export const LOG_COLS = [
  'hours_since_last_login',
  'geo_distance_km_from_last',
  'impossible_travel_velocity_kmh',
  'total_bytes_downloaded_24h',
  'docs_opened_1h',
  'median_inter_open_seconds',
  'time_to_first_download_s',
  'classification_weighted_access',
];

export const COLD_START_DEFAULTS = {
  hours_since_last_login: 24.0,
  median_inter_open_seconds: 300.0,
  time_to_first_download_s: 3600.0,
  role_privilege_level: 1,
};

export const FEATURE_LABELS = {
  impossible_travel_velocity_kmh: 'Impossible travel speed between logins',
  geo_distance_km_from_last: 'Large distance from last login location',
  docs_downloaded_15m: 'Burst of downloads in 15 minutes',
  docs_downloaded_24h: 'High downloads in 24 hours',
  total_bytes_downloaded_24h: 'Unusually large data volume downloaded',
  median_inter_open_seconds: 'Documents opened faster than human pace',
  denied_access_attempts_1h: 'Repeated denied access attempts',
  role_or_dept_tamper_attempts: 'Attempts to change role or department',
  cross_department_access_ratio: "Accessing other departments' documents",
  exam_paper_access_count_24h: 'Many exam papers accessed',
  is_off_hours_login: 'Off-hours login',
  ip_address_is_new: 'Login from a new network',
  device_fingerprint_is_new: 'Login from a new device',
  docs_opened_zscore_user: "Far above this user's normal activity",
  iso_anomaly_score: 'Overall behaviour unusual vs. normal pattern',
  permission_grants_made_24h: 'Many permission grants issued',
  failed_logins_last_15m: 'Recent failed login attempts',
  file_replace_count_24h: 'Documents replaced with new file versions',
  concurrent_sessions_count: 'Multiple simultaneous sessions',
  unique_docs_touched_session: 'Many different documents opened in one session',
  download_bytes_zscore_user: "Download volume far above this user's normal",
  docs_opened_5m: 'Many documents opened in 5 minutes',
  docs_opened_1h: 'Many documents opened in the last hour',
  archive_or_delete_burst_24h: 'Burst of archive or delete actions',
  approval_bypass_or_reject_spike: 'Repeated rejected or bypassed approvals',
  search_queries_15m: 'Heavy searching in 15 minutes',
  search_to_open_ratio: 'Searching without normal reading',
  new_dept_accessed: 'First-time access to another department',
  new_doc_category_accessed: 'First-time access to a document category',
  user_agent_is_new: 'Login from a new browser or OS',
  asn_changed: 'Login from a different network provider',
  ip_subnet_changed: 'Login from a different subnet',
  is_vpn_proxy_tor: 'Login through VPN, proxy or Tor',
  is_campus_network: 'Login from outside the campus network',
  time_to_first_download_s: 'Download started unusually fast after login',
  download_to_view_ratio: 'Downloading without previewing',
  classification_weighted_access: 'Heavy access to sensitive documents',
  docs_opened_zscore_dept: "Far above department peers' activity",
  hour_deviation_from_user_mode: "Login far from this user's usual hours",
  failed_logins_last_24h: 'Failed logins in the last 24 hours',
  broad_or_external_share_flag: 'Broad or cross-department sharing',
  login_hour_sin: 'Unusual login time of day',
  login_hour_cos: 'Unusual login time of day',
  login_day_of_week: 'Unusual login day of week',
  hours_since_last_login: 'Unusual gap since last login',
  access_rate_per_minute: 'Fast document access rate',
  unique_depts_accessed_24h: 'Several departments accessed in 24 hours',
  is_non_owner_access_ratio: "Mostly other people's documents",
  off_hours_download_burst_flag: 'Bulk download outside working hours',
  rolling_risk_ema_7d: '7-day rolling risk history (excluded for leakage)',
  prev_high_risk_alerts_30d: '30-day alert count (excluded for leakage)',
};
