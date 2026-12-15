# Faculty Guard — Insider Threat & Sign-In Anomaly Detection ML Feature Specification

> **Purpose:** Shareable feature engineering specification and data contract for training sign-in anomaly detection and post-login insider threat models tailored to **Faculty Guard** (academic document vault & security platform).
> **Compatible Models:** Isolation Forest, One-Class SVM / Autoencoder, LightGBM / XGBoost Risk Classifier, and SHAP Feature Attribution (calibrated to Faculty Guard's `0–99` risk score).

---

## 1. System Architecture & Two-Stage Scoring Model

An effective insider-threat pipeline separates **authentication-time risk** from **post-login session behavior**, then fuses them with **user & department baselines**:

1. **Stage 1 — Sign-In Risk Scorer (Triggered at `/api/auth/login` & token refresh):** Evaluates device, IP/network, velocity/geo-jump, failed-attempt history, and temporal context immediately when a session is issued.
2. **Stage 2 — Continuous Post-Login Session & Document Scorer (Triggered on view, download, search, permission grant, replace, or archive):** Tracks sliding-window bursts, cross-department drift, privilege probing, and exfiltration volume relative to the professor's 30-day norm.
3. **Explainability Layer (SHAP):** Outputs top contributing factors in plain language compatible with Faculty Guard's `calibrateEnsembleScore()` format (`{ label, weight, direction }`) in `server/intelligenceEngine.js`.

---

## 2. Detailed Feature Dictionary

### Group A — Sign-In & Authentication Anomaly Features (18 Features)

Captured at login from Express request headers, Firebase Auth ID token claims, `profiles`, and `audit_logs`:

| # | Feature Name | Data Type | Range / Encoding | Source / Computation | Threat Signal & Rationale | Missing / Cold-Start Handling |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `login_hour_sin` | `float32` | `[-1.0, 1.0]` | `sin(2 * pi * hour_local / 24)` | Captures cyclic time-of-day without artificial midnight discontinuity (`23:59` vs `00:01`). | Compute from UTC fallback if timezone missing. |
| 2 | `login_hour_cos` | `float32` | `[-1.0, 1.0]` | `cos(2 * pi * hour_local / 24)` | Paired with `login_hour_sin` to encode exact circular login hour. | Compute from UTC fallback. |
| 3 | `login_day_of_week` | `int8` | `0–6` (or one-hot / sin-cos) | Local calendar weekday of login timestamp. | Weekend/holiday logins from campus admin/exam accounts carry elevated suspicion. | Never missing (`occurred_at`). |
| 4 | `is_off_hours_login` | `uint8` | `{0, 1}` | `1` if local hour `< 07` or `>= 21` or university holiday. | Credential misuse and stealth exfiltration often happen outside campus hours. Maps to `isOffHours` in `intelligenceEngine.js`. | Default `0`. |
| 5 | `hours_since_last_login` | `float32` | `[0, +inf)` | `(t_now - prev_success_login_t) / 3600` | Sudden reactivation of dormant accounts (`> 720h`) or rapid machine-paced re-logins (`< 0.01h`). | Impute with institution median (`24.0`) + binary `is_first_login = 1`. |
| 6 | `failed_logins_last_15m` | `int32` | `[0, +inf)` | Count of failed login audit events targeting user or source IP in trailing 15 min. | Detects active brute-force, password spraying, or credential stuffing before breach. | `0` if none recorded. |
| 7 | `failed_logins_last_24h` | `int32` | `[0, +inf)` | Count of failed login attempts on account in trailing 24h. | Detects slower, low-and-slow guessing attacks evading 15-minute lockouts. | `0` if none recorded. |
| 8 | `ip_address_is_new` | `uint8` | `{0, 1}` | `1` if `ip_address` hash not seen in user's past 90d successful logins. | Unfamiliar network entry point often indicates compromised credentials or VPN exit. | `1` on very first login (down-weight with `account_age_days`). |
| 9 | `ip_subnet_changed` | `uint8` | `{0, 1}` | `1` if IPv4 `/24` (or IPv6 `/48`) differs from user's top-3 historical subnets. | More resilient to dynamic ISP IP rotation than exact IP equality. | `0` if single-subnet history unavailable. |
| 10 | `asn_changed` | `uint8` | `{0, 1}` | `1` if Autonomous System Number (ISP/University/Cloud host) differs from user history. | Hosting/cloud ASNs (AWS/GCP/DigitalOcean) signing in as a professor strongly flag scripted bots. | `0` if GeoIP lookup skipped. |
| 11 | `is_campus_network` | `uint8` | `{0, 1}` | `1` if IP matches institution CIDR blocks. | Differentiates trusted on-campus office logins from external remote access. | Default `0`. |
| 12 | `is_vpn_proxy_tor` | `uint8` | `{0, 1}` | IP reputation / Tor exit / commercial VPN ASN lookup. | Anonymizing relays hide attacker origin and insider identity. | Default `0`. |
| 13 | `geo_distance_km_from_last` | `float32` | `[0, 20015]` | Haversine distance (km) between current and prior login IP geolocation. | Large geographic jumps outside normal commute/travel bounds. | `0.0` if GeoIP unknown. |
| 14 | `impossible_travel_velocity_kmh` | `float32` | `[0, +inf)` | `geo_distance_km_from_last / max(hours_since_last_login, 0.05)` | Values `> 900 km/h` indicate simultaneous credential sharing or stolen session tokens. | `0.0` when distance `0` or first login. |
| 15 | `user_agent_is_new` | `uint8` | `{0, 1}` | `1` if `(browser_family, os_family)` unseen for user in 90 days. | Sudden switch (e.g., Windows Edge -> Linux Headless Chrome / `curl` / Python `requests`). | `1` on first login. |
| 16 | `device_fingerprint_is_new` | `uint8` | `{0, 1}` | `1` if client device hash / WebAuthn passkey ID not in trusted device set. | Maps directly to `newDevice` in `scoreAccessPattern()`. | `1` on first login. |
| 17 | `concurrent_sessions_count` | `int16` | `[1, +inf)` | Active distinct `(ip_subnet, device_hash)` tokens overlapping in Redis/session store. | Session hijacking or shared credentials across locations simultaneously. | `1` (current session). |
| 18 | `role_privilege_level` | `int8` | `{1, 2, 3}` | Ordinal encoding from `profiles.role`: `faculty=1`, `head_of_dept=2`, `admin=3`. | Higher-privilege compromises carry much higher blast radius; helps cost-sensitive scoring. | Default `1`. |

*(Optional high-signal extras if collected: `account_age_days`, `auth_method` one-hot (`password` / `passkey` / `token_refresh`), and `email_domain_type` (`institutional` vs `public_free_mail`).)*

---

### Group B — Post-Login Access Burst & Exfiltration Features (9 Features)

Computed over rolling time windows (`5m`, `15m`, `1h`, `24h`) from `audit_logs` + `documents`:

| # | Feature Name | Data Type | Range | Formula / Derivation | Insider Threat Signal |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 19 | `docs_opened_5m` | `int32` | `[0, +inf)` | Count of document view/open events by `actor_id` in trailing 5 minutes. | Immediate spike beyond human reading speed. |
| 20 | `docs_opened_1h` | `int32` | `[0, +inf)` | Count of document opens by `actor_id` in trailing 60 minutes. | Sustained automated crawling or vault enumeration. |
| 21 | `docs_downloaded_15m` | `int32` | `[0, +inf)` | Count of downloads / signed-URL fetches in trailing 15 minutes. | Acute pre-departure or compromised-account exfiltration burst. |
| 22 | `docs_downloaded_24h` | `int32` | `[0, +inf)` | Count of downloads in trailing 24 hours. | Multi-hour slow-bleed exfiltration designed to stay under per-minute alerts. |
| 23 | `access_rate_per_minute` | `float32` | `[0, +inf)` | `docs_opened_window / max(1, burst_window_minutes)` | Poisson arrival rate matching `scoreActivityBurst()` in `server/intelligenceEngine.js`. |
| 24 | `median_inter_open_seconds` | `float32` | `[0, +inf)` | Median `t[i] - t[i-1]` across consecutive opens in current session. | `< 3s` strongly separates scripts/crawlers from professors reading PDFs. (Impute `300.0` if `< 2` opens). |
| 25 | `total_bytes_downloaded_24h` | `float64` | `[0, +inf)` | Sum of `documents.file_size_bytes` for downloaded documents in trailing 24h (`log1p` recommended). | Captures bulk theft even if file count is modest (e.g., giant lab archives / question bank ZIPs). |
| 26 | `unique_docs_touched_session` | `int32` | `[0, +inf)` | `COUNT(DISTINCT document_id)` touched in current active session. | Distinguishes opening 1 doc 10 times (legitimate edits) vs sweeping 40 distinct files. |
| 27 | `download_to_view_ratio` | `float32` | `[0.0, 1.0]` | `downloads_24h / max(1, views_24h + downloads_24h)` | Pure downloading without previewing indicates targeted harvesting rather than normal teaching prep. |

---

### Group C — Authorization, Department Scope & Sensitivity Features (9 Features)

Derived by joining `audit_logs.actor_id` (`profiles`) with `documents` and `document_permissions`:

| # | Feature Name | Data Type | Range | Formula / Derivation | Insider Threat Signal |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 28 | `cross_department_access_ratio` | `float32` | `[0.0, 1.0]` | Fraction of session docs where `document.department != profile.department_name`. | Maps to `isExternalDepartment`. Sudden snooping across Physics -> Administration / Chemistry. *(Note: weight lower for `role = 'admin'`)* |
| 29 | `unique_depts_accessed_24h` | `int16` | `[0, +inf)` | `COUNT(DISTINCT document.department)` touched by user in trailing 24h. | Multi-department sweep indicates privilege abuse or compromised Admin/HOD token. |
| 30 | `is_non_owner_access_ratio` | `float32` | `[0.0, 1.0]` | Fraction of accessed docs where `document.owner_id != actor_id`. | High ratio of reading/downloading colleagues' files rather than own teaching materials. |
| 31 | `classification_weighted_access` | `float32` | `[0, +inf)` | Sum of weights over 24h opens (`Public=1`, `Department=2`, `Restricted/Confidential=4`). | Concentrates attention on sensitive confidential institutional documents. |
| 32 | `exam_paper_access_count_24h` | `int32` | `[0, +inf)` | Count of accessed docs where `category = 'Exam paper'` in trailing 24h. | High academic integrity risk (leaking upcoming semester exam papers / answer keys). |
| 33 | `denied_access_attempts_1h` | `int32` | `[0, +inf)` | Count of HTTP `401`/`403` events (`outcome != 'Success'`) in trailing 1h. | Reconnaissance / IDOR guessing / probing unauthorized document URLs or admin endpoints. |
| 34 | `permission_grants_made_24h` | `int32` | `[0, +inf)` | Count of `document_permissions` grants issued by user in trailing 24h. | Rogue insider provisioning backdoor read/manage rights to external or peer accounts. |
| 35 | `broad_or_external_share_flag` | `uint8` | `{0, 1}` | `1` if user granted cross-department access or `can_edit = true` on a restricted doc. | High-impact authorization drift requiring immediate review. |
| 36 | `approval_bypass_or_reject_spike` | `int32` | `[0, +inf)` | Rejected `document_submissions` or repeated uploads after rejection (when `approval_required = true`). | Indicates persistent attempts to push unauthorized/policy-violating files. |

---

### Group D — Session Action Sequence & Sabotage / Tampering Features (7 Features)

Captures **how** actions unfold chronologically within a session:

| # | Feature Name | Data Type | Range | Formula / Derivation | Threat Signal |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 37 | `time_to_first_download_s` | `float32` | `[0, +inf)` | Seconds between session login and first document download. | Very fast downloads (`< 10s`) immediately after login suggest scripted exfiltration. (Impute `-1` or `3600` if no download). |
| 38 | `search_queries_15m` | `int32` | `[0, +inf)` | Count of global/document search requests in trailing 15 minutes. | Keyword harvesting (`"exam"`, `"key"`, `"salary"`, `"password"`, `"confidential"`). |
| 39 | `search_to_open_ratio` | `float32` | `[0, +inf)` | `search_queries_15m / max(1, docs_opened_15m)` | Heavy searching across metadata without normal reading workflow. |
| 40 | `role_or_dept_tamper_attempts` | `int32` | `[0, +inf)` | Attempts by non-admin to mutate role, department, `/admin/settings`, or `/users/:id/role`. | Active insider privilege escalation attempt (already logged as `outcome: 'Denied'`). |
| 41 | `archive_or_delete_burst_24h` | `int32` | `[0, +inf)` | Count of `Archived document` or delete operations in trailing 24h. | Sabotage, disgruntled employee wiping records, or covering tracks. |
| 42 | `file_replace_count_24h` | `int32` | `[0, +inf)` | Count of `Replaced document binary` events in trailing 24h. | Silent tampering / swapping exam papers or approved records with altered versions. |
| 43 | `off_hours_download_burst_flag` | `uint8` | `{0, 1}` | `1` if `is_off_hours_login == 1` AND `docs_downloaded_15m >= 3`. | Explicit interaction term linking suspicious timing with bulk exfiltration. |

---

### Group E — Personalized 30-Day Baseline & Peer-Group Deviation Features (8 Features)

Essential for reducing false positives between heavy users (e.g., an Admin/Exam Coordinator) and light users (a single-course lecturer):

| # | Feature Name | Data Type | Range | Formula / Derivation | Insider Threat Signal |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 44 | `docs_opened_zscore_user` | `float32` | `(-inf, +inf)` | `(docs_opened_24h - user_30d_mean) / (user_30d_std + 1e-3)` | Activity relative to *this user's* own normal pace (`Usual pace is 2 papers a day` in `intelligenceEngine.js`). |
| 45 | `docs_opened_zscore_dept` | `float32` | `(-inf, +inf)` | `(docs_opened_24h - dept_30d_mean) / (dept_30d_std + 1e-3)` | Peer-group deviation compared to colleagues in the same department. |
| 46 | `download_bytes_zscore_user` | `float32` | `(-inf, +inf)` | `(log1p(bytes_24h) - user_30d_log_bytes_mean) / (user_30d_log_bytes_std + 1e-3)` | Catches sudden bulk data downloads far exceeding user history. |
| 47 | `hour_deviation_from_user_mode` | `float32` | `[0.0, 12.0]` | Circular distance: `min(abs(h - mode_h), 24 - abs(h - mode_h))` | Detects a morning-only professor signing in at 02:30 AM, without falsely flagging night-owl researchers. |
| 48 | `new_doc_category_accessed` | `uint8` | `{0, 1}` | `1` if user opens a `category` (e.g., `Administrative` or `Exam paper`) never accessed in trailing 30d. | Behavioral drift into unfamiliar document types. |
| 49 | `new_dept_accessed` | `uint8` | `{0, 1}` | `1` if user accesses a department never accessed in trailing 30d. | First-time cross-department curiosity or lateral movement. |
| 50 | `rolling_risk_ema_7d` | `float32` | `[0, 100]` | Exponential moving average (`alpha = 0.3`) of user's `audit_logs.risk_score` over 7d. | Captures slow, escalating insider campaigns across multiple days. |
| 51 | `prev_high_risk_alerts_30d` | `int32` | `[0, +inf)` | Count of `security_alerts` (`risk_score >= 70`) triggered for user in trailing 30d. | Prior warning history amplifies weight of any new mild anomaly. |

---

## 3. Mapping to Current Faculty Guard Schema & Telemetry Gaps

### Already Available in Faculty Guard
- **Heuristic / Score Functions (`server/intelligenceEngine.js`):** `scoreAccessPattern({ isOffHours, isExternalDepartment, newDevice, papersCount })`, `scoreActivityBurst(countWithinWindow, windowMinutes)`, `scoreEmailImpersonation({ domainMismatch, urgentKeywords, isFacultySender })`, and `calibrateEnsembleScore()`.
- **Database Columns (`supabase/migrations/001_faculty_guard_schema.sql`):**
  - `profiles`: `id`, `role`, `department_name`, `status`, `email_verified`, `last_active_at`, `created_at`.
  - `documents`: `id`, `owner_id`, `department`, `category`, `folder`, `file_format`, `file_size_bytes`, `security_classification`, `access_level`, `status`, `open_count`, `thresholds`, `created_at`.
  - `document_permissions`: `document_id`, `grantee_email`, `grantee_department`, `permission_level`, `can_view`, `can_download`, `can_edit`, `expires_at`, `created_at`.
  - `audit_logs`: `actor_id`, `actor_role`, `action`, `item`, `resource` (department), `document_id`, `ip_address`, `outcome`, `risk_score`, `risk_level`, `details` (JSONB), `occurred_at`.
  - `security_alerts`: `document_id`, `user_id`, `department`, `risk_score`, `risk_level`, `status`, `shap_features`, `created_at`.

### Telemetry Additions Needed in Backend Logging (JSONB `audit_logs.details`)
To populate all 51 features cleanly without changing database tables, log these fields inside `audit_logs.details` on `/api/auth/login` and `/api/documents/:id/*`:

```json
{
  "event_phase": "auth_login",
  "user_agent": "Mozilla/5.0 ...",
  "browser_family": "Edge",
  "os_family": "Windows",
  "device_hash": "sha256:...",
  "ip_subnet": "203.0.113.0/24",
  "asn": 15169,
  "geo_country": "IN",
  "geo_city": "Kolkata",
  "geo_lat": 22.5726,
  "geo_lon": 88.3639,
  "auth_method": "password",
  "latency_since_prev_event_ms": 4200,
  "file_size_bytes": 1843200,
  "http_status": 200
}
```

---

## 4. Machine Learning Training & Privacy Guidelines

1. **Recommended Model Ensemble:**
   - **Unsupervised Detector (`Isolation Forest` or `Autoencoder`):** Train exclusively on verified normal institutional activity (`audit_logs` where `outcome = 'Success'` and no incident confirmed) to catch novel zero-day insider behaviors.
   - **Supervised / Semi-Supervised Classifier (`LightGBM` / `XGBoost`):** Combine raw + engineered baseline features (`Z-scores`) + unsupervised anomaly score, calibrated via `CalibratedClassifierCV` to probability `0.00–0.99` (`riskScore = round(prob * 100)`).
   - **TreeSHAP / KernelSHAP:** Extract top 4–5 signed feature attributions per scored event and pass directly into Faculty Guard's `ShapDrawer` UI component.
2. **Preventing Data Leakage & Overfitting:**
   - Use **chronological (time-based) train/validation/test splits** (never random row splits over rolling time-window events).
   - Strip raw PII (`email`, raw `ip_address`, `full_name`) before training — keep only salted hashes or engineered relational/boolean flags (`ip_address_is_new`, `role_privilege_level`, `cross_department_access_ratio`).
   - Do **not** include `risk_score`, `risk_level`, or `prev_high_risk_alerts_30d` if predicting the very first alert for an event without lagging strictly by `t < t_event` (to avoid target leakage).
3. **False-Positive Controls for Academic Workflows:**
   - Suppress or normalize `cross_department_access_ratio` when `role_privilege_level === 3` (`admin`), because institution administrators naturally inspect multiple departments.
   - Account for seasonal academic spikes (end-of-semester exam week) using **department peer Z-scores** (`docs_opened_zscore_dept`) alongside personal 30-day baselines (`docs_opened_zscore_user`).
4. **Evaluation Metrics:**
   - Because true insider incidents are rare (`< 1%`), optimize **PR-AUC (Precision-Recall AUC)**, **Recall @ Top-5% Alert Volume**, and **Mean Time to Detect (MTTD)** across red-team test scenarios (credential theft with impossible travel, pre-resignation bulk exam download, unauthorized role escalation probing).
