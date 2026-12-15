/**
 * LAYER 2 / INTELLIGENCE — WEEKLY REPORT AGGREGATOR
 * Computes real weekly activity from persisted audit/access logs and documents.
 * Uses plain English for teachers and avoids fabricated baselines or NaN/Infinity values.
 */

export function calculateTrend(current, previous) {
  const c = typeof current === 'number' && isFinite(current) ? current : 0;
  const p = typeof previous === 'number' && isFinite(previous) ? previous : 0;

  if (p === 0) {
    return null; // Explicitly indicate unavailable prior-week baseline
  }

  const diff = c - p;
  const percentage = Math.round((diff / p) * 100);

  if (!isFinite(percentage) || Number.isNaN(percentage)) {
    return null;
  }
  if (percentage === 0) {
    return '0%';
  }
  return `${percentage > 0 ? '+' : ''}${percentage}%`;
}

function resolveWeekBounds(offset = 0) {
  const referenceDate = new Date();
  const currentDay = referenceDate.getDay();
  const dayOffset = currentDay === 0 ? -6 : 1 - currentDay;

  const weekStart = new Date(referenceDate);
  weekStart.setDate(referenceDate.getDate() + dayOffset - offset * 7);
  weekStart.setHours(0, 0, 0, 0);

  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  weekEnd.setHours(23, 59, 59, 999);

  const prevStart = new Date(weekStart);
  prevStart.setDate(weekStart.getDate() - 7);
  const prevEnd = new Date(weekEnd);
  prevEnd.setDate(weekEnd.getDate() - 7);

  const startMonth = weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const endMonth = weekEnd.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return {
    weekStart,
    weekEnd,
    prevStart,
    prevEnd,
    rangeLabel: `${startMonth} – ${endMonth}`,
  };
}

function filterScopedLogs(logs, documents, user, role) {
  if (role === 'admin') {
    return logs;
  }

  if (role === 'head_of_dept' && user?.department) {
    const myDept = user.department.trim().toLowerCase();
    const deptDocIds = new Set(
      documents
        .filter((doc) => (doc.department || '').trim().toLowerCase() === myDept)
        .map((doc) => doc.id)
    );
    return logs.filter((log) => {
      const docId = log.document_id || log.documentId;
      const resource = (log.resource || '').toLowerCase();
      return (docId && deptDocIds.has(docId)) || resource.includes(myDept);
    });
  }

  // Strictly personal scope for Faculty members (only own documents + own actor events)
  const ownedDocIds = new Set(
    documents
      .filter(
        (doc) =>
          (user?.id && doc.ownerId === user.id) ||
          (user?.email && doc.ownerEmail?.toLowerCase() === user.email.toLowerCase())
      )
      .map((doc) => doc.id)
  );

  return logs.filter((log) => {
    const docId = log.document_id || log.documentId;
    const sameActor =
      user?.email && log.actorEmail?.toLowerCase() === user.email.toLowerCase();
    return (docId && ownedDocIds.has(docId)) || sameActor;
  });
}

function computeMetrics(logs) {
  const visitors = new Set();
  const touchedDocs = new Set();
  let attentionCount = 0;

  logs.forEach((log) => {
    const visitorKey = log.actorEmail || log.user_id || log.actor || log.user || log.ip;
    if (visitorKey) visitors.add(visitorKey);

    const docKey = log.document_id || log.documentId || log.item;
    if (docKey) touchedDocs.add(docKey);

    const rawScore = Number(log.risk_score ?? (log.riskScore !== undefined ? log.riskScore / 100 : 0));
    if (rawScore >= 0.7) {
      attentionCount += 1;
    }
  });

  return {
    totalAccesses: logs.length,
    uniqueVisitors: visitors.size,
    highRiskEvents: attentionCount,
    documentsTouched: touchedDocs.size,
  };
}

function computeTopDocuments(logs, documents) {
  const summaryMap = new Map();

  logs.forEach((log) => {
    const docId = log.document_id || log.documentId || log.item;
    if (!docId) return;
    const match = documents.find((d) => d.id === docId || d.title === log.item);
    if (!match && !log.documentTitle && !log.item) return;

    const key = match?.id || docId;
    if (!summaryMap.has(key)) {
      summaryMap.set(key, {
        id: key,
        title: match?.title || log.documentTitle || log.item,
        department: match?.department || '',
        accesses: 0,
        uniqueUsers: new Set(),
        highestRiskScore: 0,
      });
    }

    const item = summaryMap.get(key);
    item.accesses += 1;
    const actorKey = log.actorEmail || log.user || log.actor || log.ip;
    if (actorKey) item.uniqueUsers.add(actorKey);

    const score = Number(log.risk_score ?? (log.riskScore !== undefined ? log.riskScore / 100 : 0));
    if (score > item.highestRiskScore) {
      item.highestRiskScore = score;
    }
  });

  return Array.from(summaryMap.values())
    .map((doc) => ({
      ...doc,
      uniqueUsers: doc.uniqueUsers.size,
      highestRiskScore: Number(doc.highestRiskScore.toFixed(2)),
    }))
    .sort((a, b) => b.accesses - a.accesses)
    .slice(0, 5);
}

function computeDailyDistribution(logs) {
  const dailyCounts = [0, 0, 0, 0, 0, 0, 0];
  const dailyHighRisk = [false, false, false, false, false, false, false];

  logs.forEach((log) => {
    const ts = log.occurred_at || log.timestamp;
    if (!ts) return;
    const logDate = new Date(ts);
    if (Number.isNaN(logDate.getTime())) return;

    let dayIndex = logDate.getDay() - 1;
    if (dayIndex === -1) dayIndex = 6;

    if (dayIndex >= 0 && dayIndex < 7) {
      dailyCounts[dayIndex] += 1;
      const score = Number(log.risk_score ?? (log.riskScore !== undefined ? log.riskScore / 100 : 0));
      if (score >= 0.7) {
        dailyHighRisk[dayIndex] = true;
      }
    }
  });

  return { dailyCounts, dailyHighRisk };
}

function toPlainEnglishNotice(alertOrLog) {
  const raw = (alertOrLog.summary || alertOrLog.action || alertOrLog.title || '').toLowerCase();
  if (raw.includes('burst') || raw.includes('rapid') || raw.includes('41')) {
    return 'Several files were opened within a short period.';
  }
  if (raw.includes('download') || raw.includes('bulk')) {
    return 'A document was downloaded more times than usual.';
  }
  if (raw.includes('device') || raw.includes('login')) {
    return 'A sign-in occurred from a new device or browser.';
  }
  if (raw.includes('permission') || raw.includes('access')) {
    return 'Document sharing permissions were updated.';
  }
  return alertOrLog.summary || alertOrLog.plain_summary || 'Unusual activity was recorded for review.';
}

export function generateWeeklyReport(user, weekOffset = 0, data = {}, role = 'faculty') {
  const bounds = resolveWeekBounds(weekOffset);
  const documents = data.documents || [];
  const rawLogs = data.logs || [];
  const alerts = data.alerts || [];

  const scopedLogs = filterScopedLogs(rawLogs, documents, user, role);

  const currentLogs = scopedLogs.filter((log) => {
    const ts = log.occurred_at || log.timestamp;
    if (!ts) return false;
    const d = new Date(ts);
    return d >= bounds.weekStart && d <= bounds.weekEnd;
  });

  const previousLogs = scopedLogs.filter((log) => {
    const ts = log.occurred_at || log.timestamp;
    if (!ts) return false;
    const d = new Date(ts);
    return d >= bounds.prevStart && d <= bounds.prevEnd;
  });

  const currMetrics = computeMetrics(currentLogs);
  const prevMetrics = computeMetrics(previousLogs);

  const topDocuments = computeTopDocuments(currentLogs, documents);
  const { dailyCounts, dailyHighRisk } = computeDailyDistribution(currentLogs);

  const attentionAlerts = alerts
    .filter((a) => role === 'admin' || a.department === user?.department || a.userName === user?.name)
    .slice(0, 5)
    .map((a) => ({
      id: a.id,
      document: a.item || a.title,
      department: a.department,
      status: a.status || 'Open',
      plainExplanation: toPlainEnglishNotice(a),
      technicalExplanation: a.technicalSummary || a.summary || '',
      recommendedAction:
        a.status === 'Resolved'
          ? 'Reviewed and resolved.'
          : 'Confirm whether this access was expected or tighten file permissions.',
    }));

  const formatMetric = (value, prevValue) => {
    const trend = calculateTrend(value, prevValue);
    return {
      value,
      trend,
      comparisonLabel: trend ? `${trend} vs prior week` : 'No prior week baseline',
    };
  };

  return {
    weekRange: bounds.rangeLabel,
    weekOffset,
    hasActivity: currentLogs.length > 0,
    metrics: {
      totalAccesses: formatMetric(currMetrics.totalAccesses, prevMetrics.totalAccesses),
      uniqueVisitors: formatMetric(currMetrics.uniqueVisitors, prevMetrics.uniqueVisitors),
      highRiskEvents: formatMetric(currMetrics.highRiskEvents, prevMetrics.highRiskEvents),
      documentsTouched: formatMetric(currMetrics.documentsTouched, prevMetrics.documentsTouched),
    },
    topDocuments,
    dailyCounts,
    dailyHighRisk,
    notices: attentionAlerts,
    plainSummary:
      currentLogs.length === 0
        ? 'No document opens or downloads were recorded during this period.'
        : currMetrics.highRiskEvents > 0
        ? `${currMetrics.highRiskEvents} activity ${currMetrics.highRiskEvents === 1 ? 'event needs' : 'events need'} your review across ${currMetrics.documentsTouched} documents.`
        : `All ${currMetrics.totalAccesses} recorded document activities during this period followed normal patterns.`,
    recommendedNextStep:
      currMetrics.highRiskEvents > 0
        ? 'Review the flagged notices below and confirm whether those file opens were expected.'
        : 'No immediate action needed.',
  };
}
