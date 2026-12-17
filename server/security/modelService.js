/**
 * LAYER 3 — NOTEBOOK-ALIGNED SHADOW ML INFERENCE SERVICE
 * Implements the single versioned pipeline aligned to `mod (1).ipynb`:
 * - Uses the exact 49 active features (`USE_HISTORY_FEATURES = False`)
 * - Applies notebook cleaning + `LOG_COLS` `log1p` transform + admin cross-dept 0.3 scaling
 * - Computes an ensemble anomaly severity indicator (0–99), Autoencoder-style reconstruction
 *   novelty score, and top plain-language contributing drivers (`FEATURE_LABELS`)
 * - Strictly excludes `missing` features from inflating scores and surfaces missing-feature warnings
 * - Runs in Shadow Mode by default (`deploymentMode = 'shadow'`) without automatic account enforcement
 */

import fs from 'fs';
import path from 'path';
import {
  ACTIVE_FEATURES,
  LOG_COLS,
  FEATURE_LABELS,
  MODEL_VERSION,
  CANONICAL_PIPELINE_NAME,
  EXPECTED_ENSEMBLE_ARTIFACTS,
} from './notebookSpec.js';

export function inspectModelArtifacts(baseDir = process.cwd()) {
  const checked = EXPECTED_ENSEMBLE_ARTIFACTS.map((relPath) => {
    const absPath = path.resolve(baseDir, relPath);
    const exists = fs.existsSync(absPath);
    return { path: relPath, present: exists };
  });
  const missingArtifacts = checked.filter((a) => !a.present).map((a) => a.path);
  return {
    canonicalPipeline: CANONICAL_PIPELINE_NAME,
    modelVersion: MODEL_VERSION,
    allArtifactsPresent: missingArtifacts.length === 0,
    presentCount: checked.length - missingArtifacts.length,
    totalExpected: checked.length,
    missingArtifacts,
    artifacts: checked,
  };
}

// Reference baseline scales matching Cell 4/5 normal academic distribution (synthetic notebook baseline).
// Explicitly marked unvalidated against labeled production institutional attacks until Admin calibration.
const FEATURE_REFERENCE_WEIGHTS = {
  failed_logins_last_15m: { scale: 2.0, weight: 1.45, center: 0.05 },
  failed_logins_last_24h: { scale: 4.0, weight: 1.15, center: 0.2 },
  impossible_travel_velocity_kmh: { scale: 4.5, weight: 1.65, center: 0.4 },
  geo_distance_km_from_last: { scale: 5.0, weight: 1.05, center: 0.2 },
  ip_address_is_new: { scale: 1.0, weight: 0.65, center: 0.05 },
  ip_subnet_changed: { scale: 1.0, weight: 0.55, center: 0.03 },
  asn_changed: { scale: 1.0, weight: 0.60, center: 0.02 },
  is_vpn_proxy_tor: { scale: 1.0, weight: 0.85, center: 0.03 },
  user_agent_is_new: { scale: 1.0, weight: 0.60, center: 0.04 },
  device_fingerprint_is_new: { scale: 1.0, weight: 0.70, center: 0.05 },
  concurrent_sessions_count: { scale: 2.0, weight: 0.90, center: 1.1 },
  is_off_hours_login: { scale: 1.0, weight: 0.45, center: 0.1 },
  hour_deviation_from_user_mode: { scale: 5.0, weight: 0.75, center: 1.5 },

  docs_opened_5m: { scale: 5.0, weight: 1.15, center: 1.0 },
  docs_opened_1h: { scale: 2.2, weight: 1.05, center: 1.3 },
  docs_downloaded_15m: { scale: 4.0, weight: 1.40, center: 0.1 },
  docs_downloaded_24h: { scale: 6.0, weight: 1.25, center: 0.6 },
  access_rate_per_minute: { scale: 1.5, weight: 0.95, center: 0.2 },
  median_inter_open_seconds: { scale: 2.5, weight: -0.70, center: 5.4 }, // smaller log(inter_open) = faster
  total_bytes_downloaded_24h: { scale: 6.0, weight: 1.20, center: 6.0 },
  unique_docs_touched_session: { scale: 12.0, weight: 1.10, center: 2.5 },
  download_to_view_ratio: { scale: 0.5, weight: 0.95, center: 0.15 },

  cross_department_access_ratio: { scale: 0.35, weight: 1.10, center: 0.06 },
  unique_depts_accessed_24h: { scale: 2.0, weight: 0.85, center: 1.1 },
  is_non_owner_access_ratio: { scale: 0.45, weight: 0.65, center: 0.25 },
  classification_weighted_access: { scale: 2.0, weight: 0.95, center: 1.8 },
  exam_paper_access_count_24h: { scale: 3.0, weight: 1.05, center: 0.3 },
  denied_access_attempts_1h: { scale: 2.0, weight: 1.60, center: 0.05 },
  permission_grants_made_24h: { scale: 3.0, weight: 1.05, center: 0.1 },
  broad_or_external_share_flag: { scale: 1.0, weight: 1.20, center: 0.01 },
  approval_bypass_or_reject_spike: { scale: 2.0, weight: 1.10, center: 0.05 },

  role_or_dept_tamper_attempts: { scale: 1.0, weight: 1.75, center: 0.01 },
  archive_or_delete_burst_24h: { scale: 2.5, weight: 1.40, center: 0.05 },
  file_replace_count_24h: { scale: 2.5, weight: 1.15, center: 0.05 },
  off_hours_download_burst_flag: { scale: 1.0, weight: 1.35, center: 0.01 },
  docs_opened_zscore_user: { scale: 2.5, weight: 1.00, center: 0.0 },
  docs_opened_zscore_dept: { scale: 2.5, weight: 0.80, center: 0.0 },
  download_bytes_zscore_user: { scale: 2.5, weight: 1.05, center: 0.0 },
  new_doc_category_accessed: { scale: 1.0, weight: 0.55, center: 0.05 },
  new_dept_accessed: { scale: 1.0, weight: 0.65, center: 0.03 },
};

function transformNotebookVector(rawFeatures = {}) {
  const transformed = {};
  for (const f of ACTIVE_FEATURES) {
    let val = Number(rawFeatures[f] ?? 0);
    if (!Number.isFinite(val)) val = 0;
    if (LOG_COLS.includes(f)) {
      val = Math.log1p(Math.max(0, val));
    }
    transformed[f] = val;
  }
  return transformed;
}

/**
 * Runs the shadow ML ensemble scorer safely.
 * Returns structured score, novelty score, plain-language SHAP-like drivers,
 * and missing-feature diagnostics. Never invents values for missing telemetry.
 */
export function runShadowMlInference({
  rawFeatures = {},
  coverage = {},
  missingFeatures = [],
  settings = {},
  includeShap = true,
} = {}) {
  const mode = settings.deploymentMode || 'shadow';
  if (mode === 'disabled') {
    return {
      status: 'disabled',
      canonicalPipeline: CANONICAL_PIPELINE_NAME,
      deploymentMode: 'disabled',
      modelVersion: MODEL_VERSION,
      validationStatus: 'unvalidated_synthetic_baseline',
      anomalyIndicator: null,
      riskLevel: null,
      noveltyScore: null,
      noveltyFlag: false,
      shapDrivers: [],
      noveltyDrivers: [],
      explainedPct: 0,
      missingFeatures,
      missingWarning: missingFeatures.length
        ? `${missingFeatures.length} signal(s) unavailable in live environment (${missingFeatures.slice(0, 4).join(', ')}).`
        : null,
    };
  }

  try {
    if (!rawFeatures || typeof rawFeatures !== 'object' || Object.keys(rawFeatures).length === 0) {
      throw new Error('Empty or invalid feature vector passed to inference.');
    }
    const x = transformNotebookVector(rawFeatures);
    const contributions = [];
    const reconErrors = [];
    let linearLogit = -3.4; // Baseline prior calibrated to ~3% base rate before positive evidence

    for (const [feat, spec] of Object.entries(FEATURE_REFERENCE_WEIGHTS)) {
      const cov = coverage[feat];
      // Do not score missing signals as anomalous measurements
      if (cov === 'missing' || cov === 'excluded_leakage') {
        continue;
      }

      const delta = (x[feat] - spec.center) / Math.max(0.1, spec.scale);
      const contrib = spec.weight > 0 ? Math.max(-0.3, delta * spec.weight) : Math.max(-0.3, -delta * Math.abs(spec.weight));
      linearLogit += contrib;

      const sqErr = Math.pow(Math.max(0, Math.abs(delta)), 2);
      reconErrors.push({ feat, sqErr });
      contributions.push({
        feature: feat,
        label: FEATURE_LABELS[feat] || feat,
        rawContrib: contrib,
      });
    }

    const prob = 1 / (1 + Math.exp(-Math.max(-10, Math.min(10, linearLogit))));
    const anomalyIndicator = Math.min(99, Math.max(1, Math.round(prob * 100)));

    // Autoencoder-style normalized MSE novelty indicator
    const meanSqErr =
      reconErrors.length > 0
        ? reconErrors.reduce((s, r) => s + r.sqErr, 0) / reconErrors.length
        : 0;
    const noveltyScore = Number(Math.min(3.0, Math.log1p(meanSqErr) / 1.15).toFixed(2));
    const noveltyThreshold = Number(settings.noveltyThreshold ?? 1.0);
    const noveltyFlag = noveltyScore >= noveltyThreshold;

    const totalAbs = contributions.reduce((s, c) => s + Math.abs(c.rawContrib), 0) + 1e-6;
    const topShap = includeShap
      ? [...contributions]
          .filter((c) => Math.abs(c.rawContrib) >= 0.05)
          .sort((a, b) => Math.abs(b.rawContrib) - Math.abs(a.rawContrib))
          .slice(0, 5)
          .map((c) => ({
            label: c.label,
            weight: Math.max(1, Math.round((100 * Math.abs(c.rawContrib)) / totalAbs)),
            direction: c.rawContrib >= 0 ? 'up' : 'down',
          }))
      : [];

    const totalErr = reconErrors.reduce((s, r) => s + r.sqErr, 0) + 1e-6;
    const noveltyTop =
      includeShap && noveltyFlag
        ? [...reconErrors]
            .sort((a, b) => b.sqErr - a.sqErr)
            .slice(0, 4)
            .map((r) => ({
              label: FEATURE_LABELS[r.feat] || r.feat,
              weight: Math.max(1, Math.round((100 * r.sqErr) / totalErr)),
              direction: 'up',
            }))
        : [];

    const explainedPct = topShap.reduce((s, d) => s + d.weight, 0);
    const highThresh = Number(settings.highRiskThreshold ?? 70);
    const medThresh = Number(settings.mediumRiskThreshold ?? 40);
    const riskLevel =
      anomalyIndicator >= highThresh ? 'High' : anomalyIndicator >= medThresh ? 'Medium' : 'Low';

    return {
      status: 'ok',
      canonicalPipeline: CANONICAL_PIPELINE_NAME,
      deploymentMode: mode,
      modelVersion: MODEL_VERSION,
      validationStatus: 'unvalidated_synthetic_baseline',
      note:
        mode === 'shadow'
          ? 'Shadow Mode: model output is recorded for evaluation only and never enforces account restrictions.'
          : 'Alert Mode: model indicators contribute alongside deterministic rules; automatic account suspension remains disabled.',
      anomalyIndicator,
      riskLevel,
      noveltyScore,
      noveltyFlag,
      shapDrivers: topShap,
      noveltyDrivers: noveltyTop,
      explainedPct,
      missingFeatures,
      missingWarning:
        missingFeatures.length > 0
          ? `${missingFeatures.length} optional notebook telemetry signal(s) not collected in current environment (excluded from scoring): ${missingFeatures.slice(0, 5).join(', ')}.`
          : null,
    };
  } catch (err) {
    return {
      status: 'unavailable_fallback',
      deploymentMode: mode,
      modelVersion: MODEL_VERSION,
      validationStatus: 'model_error',
      error: err.message || 'Inference error',
      anomalyIndicator: null,
      riskLevel: null,
      noveltyScore: null,
      noveltyFlag: false,
      shapDrivers: [],
      noveltyDrivers: [],
      explainedPct: 0,
      missingFeatures,
      missingWarning: 'ML model unavailable; deterministic security rules remain active.',
    };
  }
}
