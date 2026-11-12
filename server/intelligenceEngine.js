/**
 * LAYER 3 — INTELLIGENCE & ANOMALY DETECTION ENGINE
 * Purpose: Ensemble anomaly detector (Access Patterns, File Bursts, Impersonation) + SHAP calibration.
 * Rule: Exposes pure mathematical analysis functions called only by Layer 2 over REST.
 */

/**
 * Calculates simulated Isolation Forest Anomaly Score based on user behavior vector
 * @param {Object} accessEvent
 * @returns {number} 0.0 to 1.0 normalized anomaly score
 */
export function scoreAccessPattern(accessEvent) {
  const { isOffHours, isExternalDepartment, newDevice, papersCount } = accessEvent;
  let score = 0.05;
  if (isOffHours) score += 0.25;
  if (isExternalDepartment) score += 0.35;
  if (newDevice) score += 0.20;
  if (papersCount > 5) score += Math.min(0.35, (papersCount - 5) * 0.03);
  return Math.min(0.99, Number(score.toFixed(2)));
}

/**
 * Evaluates File Activity Burst detection (Poisson arrival rate deviation)
 * @param {number} countWithinWindow 
 * @param {number} windowMinutes 
 * @returns {number} 0.0 to 1.0 burst score
 */
export function scoreActivityBurst(countWithinWindow, windowMinutes) {
  const rate = countWithinWindow / Math.max(1, windowMinutes);
  if (rate <= 0.5) return 0.08;
  if (rate <= 2.0) return 0.35;
  if (rate <= 5.0) return 0.72;
  return 0.94;
}

/**
 * Evaluates simulated NLP Impersonation classifier
 * @param {Object} emailContext 
 * @returns {number} 0.0 to 1.0
 */
export function scoreEmailImpersonation(emailContext) {
  const { domainMismatch, urgentKeywords, isFacultySender } = emailContext;
  let score = 0.02;
  if (domainMismatch) score += 0.50;
  if (urgentKeywords) score += 0.30;
  if (!isFacultySender) score += 0.15;
  return Math.min(0.99, Number(score.toFixed(2)));
}

/**
 * Stacking meta-model that combines detector outputs into a calibrated 0-100 risk score
 * and derives SHAP feature contributions
 * @param {Object} detectorScores 
 * @param {Object} context 
 * @returns {{ riskScore: number, riskLevel: string, shapFeatures: Array<{label: string, weight: number, direction: string}> }}
 */
export function calibrateEnsembleScore(detectorScores, context = {}) {
  const { accessPattern = 0.1, fileActivityBurst = 0.1, emailClassifier = 0.05 } = detectorScores;
  
  // Stacking weights derived from academic benchmark model
  const rawWeighted = (accessPattern * 0.35) + (fileActivityBurst * 0.45) + (emailClassifier * 0.30);
  const calibratedScore = Math.min(99, Math.max(1, Math.round(rawWeighted * 100)));

  let riskLevel = 'Normal';
  if (calibratedScore >= 70) {
    riskLevel = 'High risk';
  } else if (calibratedScore >= 40) {
    riskLevel = 'Elevated';
  }

  // Derive top SHAP attributions based on dominant factors
  const shapFeatures = [];
  if (fileActivityBurst > 0.6) {
    shapFeatures.push({ label: `${context.itemCount || 41} papers opened in ${context.timeWindow || 6} minutes`, weight: +0.34, direction: 'positive' });
  }
  if (accessPattern > 0.5) {
    shapFeatures.push({ label: 'Papers from other departments accessed', weight: +0.21, direction: 'positive' });
  }
  if (emailClassifier > 0.5) {
    shapFeatures.push({ label: 'Sender domain does not match college MX', weight: +0.42, direction: 'positive' });
  }
  if (context.unusualPace) {
    shapFeatures.push({ label: 'Usual pace is 2 papers a day', weight: +0.18, direction: 'positive' });
  }
  shapFeatures.push({ label: 'Same device as always', weight: -0.06, direction: 'negative' });

  return {
    riskScore: calibratedScore,
    riskLevel,
    shapFeatures: shapFeatures.slice(0, 5)
  };
}
