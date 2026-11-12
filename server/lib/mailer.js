/**
 * LAYER 2 — REUSABLE EMAIL PROVIDER ABSTRACTION
 * Supported Providers:
 * 1. Gmail SMTP (Nodemailer) -> Recommended for free Vercel domains (GMAIL_USER + GMAIL_APP_PASSWORD)
 * 2. Resend (HTTPS API)      -> For verified custom domains (RESEND_API_KEY + EMAIL_FROM)
 * 3. Custom SMTP             -> For institutional / university relays (SMTP_HOST, SMTP_PORT, etc.)
 *
 * Rules:
 * - Never hardcode sender addresses or API credentials.
 * - Always deliver to the dynamic recipient requested by the user.
 * - Never pretend an email was sent if provider credentials are not configured.
 */

import nodemailer from 'nodemailer';
import { Resend } from 'resend';
import { renderVerificationEmailHtml, renderVerificationEmailText } from './verificationEmailTemplate.js';

// Cached transporter / client singletons
let gmailTransporter = null;
let customSmtpTransporter = null;
let resendClient = null;

/**
 * Detects the active email provider based on server-side environment variables.
 * @returns {'gmail' | 'resend' | 'custom_smtp' | 'none'}
 */
export function getActiveProviderName() {
  if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD && !process.env.GMAIL_USER.includes('YOUR_')) {
    return 'gmail';
  }
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS && !process.env.SMTP_HOST.includes('YOUR_')) {
    return 'custom_smtp';
  }
  if (process.env.RESEND_API_KEY && !process.env.RESEND_API_KEY.includes('YOUR_')) {
    return 'resend';
  }
  return 'none';
}

/**
 * Resolves the configured sender email address.
 */
export function getFromAddress() {
  if (process.env.EMAIL_FROM && process.env.EMAIL_FROM.trim()) {
    return process.env.EMAIL_FROM.trim();
  }

  const provider = getActiveProviderName();
  if (provider === 'gmail' && process.env.GMAIL_USER) {
    return `Faculty Guard <${process.env.GMAIL_USER.trim()}>`;
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'EMAIL_FROM environment variable is not configured. Please set EMAIL_FROM (e.g. Faculty Guard <verify@auth.yourdomain.com> or Faculty Guard <your-email@gmail.com>).'
    );
  }

  return 'Faculty Guard <no-reply@facultyguard.com>';
}

/**
 * Dispatches an email via Gmail App Password SMTP.
 */
async function sendViaGmail({ to, subject, html, text }) {
  if (!gmailTransporter) {
    gmailTransporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.GMAIL_USER.trim(),
        pass: process.env.GMAIL_APP_PASSWORD.trim().replace(/\s+/g, ''), // Strip spaces from 16-char app password
      },
    });
  }

  const from = getFromAddress();
  const info = await gmailTransporter.sendMail({
    from,
    to,
    subject,
    html,
    text,
  });

  console.log(`[Mailer:Gmail] Message dispatched to ${to} (Message ID: ${info.messageId})`);
  return {
    success: true,
    provider: 'gmail',
    messageId: info.messageId,
    status: 'accepted',
    recipient: to,
  };
}

/**
 * Dispatches an email via Custom SMTP.
 */
async function sendViaCustomSmtp({ to, subject, html, text }) {
  if (!customSmtpTransporter) {
    customSmtpTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST.trim(),
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: process.env.SMTP_SECURE === 'true' || process.env.SMTP_PORT === '465',
      auth: {
        user: process.env.SMTP_USER.trim(),
        pass: process.env.SMTP_PASS.trim(),
      },
    });
  }

  const from = getFromAddress();
  const info = await customSmtpTransporter.sendMail({
    from,
    to,
    subject,
    html,
    text,
  });

  console.log(`[Mailer:SMTP] Message dispatched to ${to} (Message ID: ${info.messageId})`);
  return {
    success: true,
    provider: 'custom_smtp',
    messageId: info.messageId,
    status: 'accepted',
    recipient: to,
  };
}

/**
 * Dispatches an email via Resend HTTPS API.
 */
async function sendViaResend({ to, subject, html, text }) {
  if (!resendClient) {
    resendClient = new Resend(process.env.RESEND_API_KEY.trim());
  }

  const from = getFromAddress();
  const { data, error } = await resendClient.emails.send({
    from,
    to: [to],
    subject,
    html,
    text,
  });

  if (error) {
    console.error(`[Mailer:Resend] Rejected email to ${to}:`, error);
    const isDomainRestriction =
      error.statusCode === 403 ||
      error.message?.includes('testing emails to your own email') ||
      error.name === 'validation_error';

    const errorDetail = isDomainRestriction
      ? `Resend Domain Restriction: You attempted to send to an external recipient (${to}) using an unverified test domain. Configure a verified domain in Resend or switch to Gmail sending (GMAIL_USER + GMAIL_APP_PASSWORD). Details: ${error.message}`
      : (error.message || 'Resend API rejected message request');

    return {
      success: false,
      provider: 'resend',
      status: error.statusCode || 403,
      error: errorDetail,
      rawError: error,
    };
  }

  console.log(`[Mailer:Resend] Accepted email for ${to} (Message ID: ${data.id})`);
  return {
    success: true,
    provider: 'resend',
    messageId: data.id,
    status: 'accepted',
    recipient: to,
  };
}

/**
 * Reusable email dispatch function routing to the active provider.
 * @param {Object} options
 * @param {string} options.to - Recipient email
 * @param {string} options.subject - Email subject
 * @param {string} options.html - HTML content
 * @param {string} [options.text] - Plain text content
 * @returns {Promise<{ success: boolean, provider?: string, messageId?: string, status?: string, error?: string }>}
 */
export async function sendEmail({ to, subject, html, text }) {
  if (!to || typeof to !== 'string' || !to.includes('@')) {
    return { success: false, status: 400, error: 'A valid recipient email address is required.' };
  }

  const recipient = to.trim().toLowerCase();
  const provider = getActiveProviderName();

  if (provider === 'none') {
    const errorMsg =
      'No email delivery provider is configured. Please configure GMAIL_USER + GMAIL_APP_PASSWORD (recommended for free Vercel domains) or RESEND_API_KEY in .env.';
    console.warn(`[Mailer] Cannot send email to ${recipient}: ${errorMsg}`);
    return {
      success: false,
      status: 503,
      provider: 'none',
      error: errorMsg,
      recipient,
    };
  }

  try {
    if (provider === 'gmail') {
      return await sendViaGmail({ to: recipient, subject, html, text });
    }
    if (provider === 'custom_smtp') {
      return await sendViaCustomSmtp({ to: recipient, subject, html, text });
    }
    if (provider === 'resend') {
      return await sendViaResend({ to: recipient, subject, html, text });
    }
  } catch (err) {
    console.error(`[Mailer:${provider}] Dispatch failed for ${recipient}:`, err.message);
    return {
      success: false,
      provider,
      status: 502,
      error: err.message || 'Email provider dispatch failed.',
    };
  }

  return { success: false, status: 500, error: 'Unhandled provider' };
}

/**
 * Sends a custom Faculty Guard branded Firebase email verification link.
 * @param {Object} params
 * @param {string} params.to - Recipient email
 * @param {string} params.verificationLink - The Firebase verification URL
 * @param {string} [params.name] - User's name
 * @returns {Promise<{ success: boolean, provider?: string, messageId?: string, error?: string }>}
 */
export async function sendCustomVerificationEmail({ to, verificationLink, name }) {
  const recipient = to.trim().toLowerCase();
  const subject = 'Verify your email address — Faculty Guard';

  const html = renderVerificationEmailHtml({
    verificationLink,
    name,
    email: recipient,
  });

  const text = renderVerificationEmailText({
    verificationLink,
    name,
  });

  return sendEmail({
    to: recipient,
    subject,
    html,
    text,
  });
}

/**
 * Checks email delivery lifecycle status if supported by provider.
 */
export async function getEmailStatus(messageId) {
  const provider = getActiveProviderName();
  if (provider === 'resend' && resendClient) {
    try {
      const { data, error } = await resendClient.emails.get(messageId);
      if (error) return { success: false, error: error.message };
      return {
        success: true,
        status: data.last_event || 'accepted',
        recipient: Array.isArray(data.to) ? data.to[0] : data.to,
        createdAt: data.created_at,
      };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }

  return {
    success: true,
    status: 'accepted',
    messageId,
  };
}

/**
 * Sends a weekly activity summary report.
 */
export async function sendWeeklyReportEmail(user, html) {
  if (!user || !user.email) {
    return { success: false, status: 400, error: 'Recipient user email is required' };
  }

  const subject = `Faculty Guard — Weekly Document Activity Report (${user.name})`;
  const text = `Hi ${user.name},\n\nYour Faculty Guard Weekly Activity Report has been generated. Please view the HTML version in your email client or log in to your dashboard to inspect your full document analytics.\n\nFaculty Guard — Academic Integrity Platform`;

  return sendEmail({
    to: user.email,
    subject,
    html,
    text,
  });
}

/**
 * Backwards-compatibility wrapper for legacy OTP dispatches.
 */
export async function sendOtpEmail({ to, otp }) {
  return sendEmail({
    to,
    subject: `Your Faculty Guard verification code: ${otp}`,
    html: `<p>Your verification code is: <strong>${otp}</strong></p>`,
    text: `Your verification code is: ${otp}`,
  });
}

export default {
  getActiveProviderName,
  getFromAddress,
  sendEmail,
  sendOtpEmail,
  sendCustomVerificationEmail,
  getEmailStatus,
  sendWeeklyReportEmail,
};
