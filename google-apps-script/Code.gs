/**
 * FACULTY GUARD — FREE WEEKLY EMAIL REPORT WORKER (Google Apps Script)
 * Schedule: Weekly on Monday around 8:00 AM Asia/Kolkata
 * Sender: Dedicated Gmail account owning this Apps Script project via MailApp
 * Security: Communicates with Vercel backend exclusively via HMAC-SHA256 signed requests.
 *           Never embeds Supabase keys or email passwords.
 */

var CONTINUATION_HANDLER = 'processNextEmailBatch';
var SCHEDULED_HANDLER = 'runWeeklyReports';
var DEFAULT_BATCH_SIZE = 15; // Safe batch size (10-20 emails per execution)

function getWorkerConfig_() {
  var props = PropertiesService.getScriptProperties();
  var baseUrl = (props.getProperty('APP_BASE_URL') || '').trim().replace(/\/+$/, '');
  var timezone = (props.getProperty('REPORT_TIMEZONE') || 'Asia/Kolkata').trim();
  var hmacSecret = (props.getProperty('WEEKLY_REPORT_HMAC_SECRET') || '').trim();

  if (!baseUrl) {
    throw new Error('Missing Script Property APP_BASE_URL (e.g. https://your-app.vercel.app).');
  }
  if (!hmacSecret || hmacSecret.length < 16) {
    throw new Error('Missing or short Script Property WEEKLY_REPORT_HMAC_SECRET.');
  }

  return {
    baseUrl: baseUrl,
    timezone: timezone,
    hmacSecret: hmacSecret,
  };
}

function bytesToHex_(bytes) {
  var out = [];
  for (var i = 0; i < bytes.length; i++) {
    var v = (bytes[i] + 256) % 256;
    out.push(('0' + v.toString(16)).slice(-2));
  }
  return out.join('');
}

/**
 * Sends a signed HMAC-SHA256 request to the Vercel backend.
 * Canonical string: `${timestamp}.${requestId}.${operation}.${method}.${rawBody}`
 */
function callSignedBackend_(path, method, operation, bodyObj) {
  var cfg = getWorkerConfig_();
  var upperMethod = String(method || 'POST').toUpperCase();
  var rawBody =
    upperMethod === 'GET' || bodyObj === undefined || bodyObj === null
      ? ''
      : JSON.stringify(bodyObj);

  var timestamp = String(Math.floor(Date.now() / 1000));
  var requestId = Utilities.getUuid();
  var canonical = timestamp + '.' + requestId + '.' + operation + '.' + upperMethod + '.' + rawBody;

  var rawSig = Utilities.computeHmacSha256Signature(canonical, cfg.hmacSecret, Utilities.Charset.UTF_8);
  var signatureHex = bytesToHex_(rawSig);

  var headers = {
    'x-fg-timestamp': timestamp,
    'x-fg-request-id': requestId,
    'x-fg-operation': operation,
    'x-fg-signature': signatureHex,
  };

  var fetchOptions = {
    method: upperMethod,
    headers: headers,
    muteHttpExceptions: true,
  };
  if (upperMethod !== 'GET') {
    fetchOptions.contentType = 'application/json';
    fetchOptions.payload = rawBody;
  }

  var response = UrlFetchApp.fetch(cfg.baseUrl + path, fetchOptions);
  var statusCode = response.getResponseCode();
  var responseText = response.getContentText() || '{}';
  var parsed;
  try {
    parsed = JSON.parse(responseText);
  } catch (e) {
    throw new Error('Backend returned non-JSON response (HTTP ' + statusCode + ').');
  }

  if (statusCode < 200 || statusCode >= 300 || parsed.success === false) {
    throw new Error(parsed.message || 'Backend request failed with HTTP ' + statusCode);
  }

  return parsed;
}

function clearTriggersByHandler_(handlerName) {
  var triggers = ScriptApp.getProjectTriggers();
  var removed = 0;
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === handlerName) {
      ScriptApp.deleteTrigger(triggers[i]);
      removed += 1;
    }
  }
  return removed;
}

function scheduleContinuationTrigger_() {
  clearTriggersByHandler_(CONTINUATION_HANDLER);
  ScriptApp.newTrigger(CONTINUATION_HANDLER)
    .timeBased()
    .after(2 * 60 * 1000)
    .create();
}

/**
 * Installs exactly one recurring weekly Monday trigger around 8:00 AM Asia/Kolkata.
 * Checks and removes any duplicate triggers belonging to this report worker first.
 */
function setupWeeklyReportTrigger() {
  var cfg = getWorkerConfig_();
  var removedScheduled = clearTriggersByHandler_(SCHEDULED_HANDLER);
  var removedCont = clearTriggersByHandler_(CONTINUATION_HANDLER);

  // Note: Google Apps Script fires nearHour(8) within Google's scheduled hour window (~8:00-9:00 AM)
  // in the script's timezone. Exact minute delivery is managed by Google's scheduler.
  var trigger = ScriptApp.newTrigger(SCHEDULED_HANDLER)
    .timeBased()
    .onWeekDay(ScriptApp.WeekDay.MONDAY)
    .atHour(8)
    .inTimezone(cfg.timezone || 'Asia/Kolkata')
    .create();

  Logger.log(
    'Weekly trigger configured cleanly. ID=%s, timezone=%s, removedDuplicates=%s',
    trigger.getUniqueId(),
    cfg.timezone || 'Asia/Kolkata',
    removedScheduled + removedCont
  );
  return {
    triggerId: trigger.getUniqueId(),
    timezone: cfg.timezone || 'Asia/Kolkata',
    removedDuplicates: removedScheduled + removedCont,
  };
}

/**
 * Safely disables all scheduled and continuation triggers for Faculty Guard reports.
 */
function removeWeeklyReportTrigger() {
  var removedMain = clearTriggersByHandler_(SCHEDULED_HANDLER);
  var removedCont = clearTriggersByHandler_(CONTINUATION_HANDLER);
  Logger.log('Removed %s main trigger(s) and %s continuation trigger(s).', removedMain, removedCont);
  return {
    removedMain: removedMain,
    removedContinuation: removedCont,
  };
}

/**
 * Dynamically inspects remaining daily Google Mail recipient quota.
 */
function getRemainingEmailQuota() {
  var remaining = MailApp.getRemainingDailyQuota();
  Logger.log('Remaining Google Mail daily recipient quota: %s', remaining);
  return remaining;
}

/**
 * Fetches current automation & queue execution status from Vercel without sensitive logs.
 */
function getWeeklyReportExecutionStatus() {
  var quota = getRemainingEmailQuota();
  var statusRes = callSignedBackend_('/api/internal/weekly-reports/status', 'GET', 'get_status', null);
  Logger.log(
    'Status: enabled=%s | latestRunStatus=%s | pending=%s | quota=%s',
    statusRes.config && statusRes.config.enabled,
    statusRes.latestRun ? statusRes.latestRun.status : 'none',
    statusRes.latestRun ? statusRes.latestRun.pendingCount : 0,
    quota
  );
  return {
    remainingDailyQuota: quota,
    backendStatus: statusRes,
  };
}

/**
 * Main scheduled Monday entrypoint.
 * Prepares the weekly report run safely and processes the first batch if work exists.
 */
function runWeeklyReports() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) {
    Logger.log('Skipped overlapping runWeeklyReports execution (lock busy).');
    return { skipped: true, reason: 'LOCK_BUSY' };
  }

  try {
    var prepRes = callSignedBackend_('/api/internal/weekly-reports/prepare', 'POST', 'prepare_run', {
      triggerType: 'scheduled',
      triggeredBy: 'apps_script_monday',
    });

    if (prepRes.skipped || prepRes.alreadyCompleted) {
      clearTriggersByHandler_(CONTINUATION_HANDLER);
      Logger.log('Weekly run skipped/already completed: %s', prepRes.message || prepRes.reason);
      return prepRes;
    }

    var runId = prepRes.run && prepRes.run.id ? prepRes.run.id : null;
    if (!runId) {
      clearTriggersByHandler_(CONTINUATION_HANDLER);
      return prepRes;
    }

    lock.releaseLock();
    return processNextEmailBatch(runId);
  } finally {
    try {
      lock.releaseLock();
    } catch (e) {}
  }
}

/**
 * Claims and sends a quota-safe batch of individual emails (10-20 max per run).
 * Uses LockService to prevent overlapping executions and continuation triggers when work remains.
 */
function processNextEmailBatch(optionalRunId) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) {
    Logger.log('Skipped overlapping processNextEmailBatch execution (lock busy).');
    return { skipped: true, reason: 'LOCK_BUSY' };
  }

  try {
    var quotaBefore = MailApp.getRemainingDailyQuota();
    if (quotaBefore <= 0) {
      clearTriggersByHandler_(CONTINUATION_HANDLER);
      callSignedBackend_('/api/internal/weekly-reports/claim-batch', 'POST', 'claim_batch', {
        runId: optionalRunId || null,
        batchSize: DEFAULT_BATCH_SIZE,
        workerId: 'apps_script',
        remainingQuota: 0,
      });
      Logger.log('Daily MailApp quota exhausted (0 remaining). Paused safely with unsent jobs queued.');
      return { quotaExhausted: true, remainingQuota: 0 };
    }

    var claimRes = callSignedBackend_('/api/internal/weekly-reports/claim-batch', 'POST', 'claim_batch', {
      runId: optionalRunId || null,
      batchSize: DEFAULT_BATCH_SIZE,
      workerId: 'apps_script',
      remainingQuota: quotaBefore,
    });

    var jobs = claimRes.jobs || [];
    if (jobs.length === 0) {
      clearTriggersByHandler_(CONTINUATION_HANDLER);
      Logger.log('No pending jobs returned (hasMore=%s, quotaExhausted=%s).', claimRes.hasMore, claimRes.quotaExhausted);
      return claimRes;
    }

    var submitted = 0;
    var failed = 0;
    var needsReview = 0;

    for (var i = 0; i < jobs.length; i++) {
      var job = jobs[i];
      var liveQuota = MailApp.getRemainingDailyQuota();
      if (liveQuota <= 0) {
        Logger.log('Quota hit zero mid-batch; leaving remaining claimed jobs to expire or resume cleanly.');
        break;
      }

      // Mark sending state before calling MailApp.sendEmail
      try {
        callSignedBackend_('/api/internal/weekly-reports/record-result', 'POST', 'record_result', {
          jobId: job.id,
          claimToken: job.claimToken,
          status: 'sending',
          workerId: 'apps_script',
          quotaRemaining: liveQuota,
        });
      } catch (markErr) {
        Logger.log('Could not mark sending before dispatch for job %s; skipping blind send.', job.id);
        continue;
      }

      var sentAcceptedByMailApp = false;
      try {
        MailApp.sendEmail({
          to: job.recipientEmail,
          subject: job.subject,
          htmlBody: job.htmlBody,
          body: job.textBody || 'Open your Faculty Guard dashboard to view this week\'s report.',
          name: 'Faculty Guard Reports',
        });
        sentAcceptedByMailApp = true;
      } catch (mailErr) {
        failed += 1;
        try {
          callSignedBackend_('/api/internal/weekly-reports/record-result', 'POST', 'record_result', {
            jobId: job.id,
            claimToken: job.claimToken,
            status: 'failed',
            workerId: 'apps_script',
            errorCode: 'MAILAPP_ERROR',
            errorMessage: String(mailErr && mailErr.message ? mailErr.message : mailErr).slice(0, 300),
            quotaRemaining: MailApp.getRemainingDailyQuota(),
          });
        } catch (recFailErr) {
          Logger.log('Failed recording MAILAPP_ERROR for job %s.', job.id);
        }
        continue;
      }

      if (sentAcceptedByMailApp) {
        try {
          callSignedBackend_('/api/internal/weekly-reports/record-result', 'POST', 'record_result', {
            jobId: job.id,
            claimToken: job.claimToken,
            status: 'submitted_to_gmail',
            workerId: 'apps_script',
            quotaRemaining: MailApp.getRemainingDailyQuota(),
          });
          submitted += 1;
        } catch (recErr) {
          // MailApp accepted the send, so NEVER auto-retry; move to needs_review.
          needsReview += 1;
          try {
            callSignedBackend_('/api/internal/weekly-reports/record-result', 'POST', 'record_result', {
              jobId: job.id,
              claimToken: job.claimToken,
              status: 'needs_review',
              workerId: 'apps_script',
              errorCode: 'AMBIGUOUS_RECORDING',
              errorMessage: 'MailApp accepted send but result recording failed.',
              quotaRemaining: MailApp.getRemainingDailyQuota(),
            });
          } catch (ignored) {}
        }
      }
    }

    // Re-check backend status cleanly to decide whether continuation trigger is required
    var postStatus = callSignedBackend_('/api/internal/weekly-reports/status', 'GET', 'get_status', null);
    var postQuota = MailApp.getRemainingDailyQuota();
    var hasPendingRun = Boolean(postStatus.pendingRun && postStatus.pendingRun.pendingCount > 0);

    if (hasPendingRun && postQuota > 0) {
      scheduleContinuationTrigger_();
      Logger.log(
        'Batch complete (submitted=%s, failed=%s, needsReview=%s). Scheduled continuation trigger.',
        submitted,
        failed,
        needsReview
      );
    } else {
      clearTriggersByHandler_(CONTINUATION_HANDLER);
      Logger.log(
        'Batch finished cleanly (submitted=%s, failed=%s, needsReview=%s, remainingQuota=%s).',
        submitted,
        failed,
        needsReview,
        postQuota
      );
    }

    return {
      submitted: submitted,
      failed: failed,
      needsReview: needsReview,
      remainingQuota: postQuota,
      continuationScheduled: hasPendingRun && postQuota > 0,
    };
  } finally {
    try {
      lock.releaseLock();
    } catch (e) {}
  }
}

/**
 * Safely dispatches ONE test email to the configured Admin test address.
 * Never sends bulk institutional emails.
 */
function sendTestWeeklyReport(optionalEmail) {
  var quota = MailApp.getRemainingDailyQuota();
  if (quota <= 0) {
    throw new Error('Daily Google Mail quota is 0; cannot send test email today.');
  }

  var testRes = callSignedBackend_('/api/internal/weekly-reports/test', 'POST', 'test_report', {
    testEmail: optionalEmail || undefined,
  });

  var job = testRes.job;
  if (!job) {
    throw new Error('Backend did not return a claimed test email job.');
  }

  try {
    callSignedBackend_('/api/internal/weekly-reports/record-result', 'POST', 'record_result', {
      jobId: job.id,
      claimToken: job.claimToken,
      status: 'sending',
      workerId: 'apps_script_test',
      quotaRemaining: quota,
    });

    MailApp.sendEmail({
      to: job.recipientEmail,
      subject: job.subject,
      htmlBody: job.htmlBody,
      body: job.textBody || 'Faculty Guard test weekly report.',
      name: 'Faculty Guard Reports',
    });

    callSignedBackend_('/api/internal/weekly-reports/record-result', 'POST', 'record_result', {
      jobId: job.id,
      claimToken: job.claimToken,
      status: 'submitted_to_gmail',
      workerId: 'apps_script_test',
      quotaRemaining: MailApp.getRemainingDailyQuota(),
    });

    Logger.log('Single test report submitted to Gmail successfully (jobId=%s).', job.id);
    return { success: true, jobId: job.id, remainingQuota: MailApp.getRemainingDailyQuota() };
  } catch (err) {
    callSignedBackend_('/api/internal/weekly-reports/record-result', 'POST', 'record_result', {
      jobId: job.id,
      claimToken: job.claimToken,
      status: 'failed',
      workerId: 'apps_script_test',
      errorCode: 'TEST_MAILAPP_ERROR',
      errorMessage: String(err && err.message ? err.message : err).slice(0, 300),
      quotaRemaining: MailApp.getRemainingDailyQuota(),
    });
    throw err;
  }
}
