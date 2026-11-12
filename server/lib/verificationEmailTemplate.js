/**
 * FACULTY GUARD — CUSTOM BRANDED EMAIL VERIFICATION TEMPLATE
 * Design Specifications:
 * - Primary background: #F3F4F6
 * - Email container: #FFFFFF (max 600px, rounded corners, border #E5E7EB)
 * - Header: #111827 (Dark navy with centered Faculty Guard branding)
 * - Primary button: #2563EB (VERIFY MY EMAIL)
 * - Main text: #111827
 * - Secondary text: #6B7280
 * - Table-based layout for Gmail, Outlook, Apple Mail, and mobile clients
 * - Inline CSS, no JavaScript, responsive media queries
 */

/**
 * Renders the custom branded Faculty Guard HTML verification email.
 * @param {Object} params
 * @param {string} params.verificationLink - The Firebase email verification URL
 * @param {string} [params.name] - User's display name
 * @param {string} params.email - Recipient email
 * @returns {string} Fully rendered HTML email
 */
export function renderVerificationEmailHtml({ verificationLink, name, email }) {
  const currentYear = new Date().getFullYear();
  const greeting = name ? `Hello ${name},` : 'Hello,';

  return `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml" lang="en">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="x-apple-disable-message-reformatting" />
  <title>Verify your email address — Faculty Guard</title>
  <style type="text/css">
    body, table, td, p, a, li, blockquote { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { -ms-interpolation-mode: bicubic; border: 0; outline: none; text-decoration: none; }
    body { margin: 0; padding: 0; width: 100% !important; background-color: #F3F4F6; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #111827; }
    
    @media only screen and (max-width: 600px) {
      .email-container { width: 100% !important; max-width: 100% !important; border-radius: 0 !important; }
      .mobile-padding { padding-left: 20px !important; padding-right: 20px !important; }
      .mobile-header-padding { padding: 24px 20px !important; }
      .button-wrapper { width: 100% !important; }
      .button-cell { display: block !important; width: 100% !important; text-align: center !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #F3F4F6; -webkit-font-smoothing: antialiased;">
  <!-- Outer Wrapper Table -->
  <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #F3F4F6; min-height: 100%;">
    <tr>
      <td align="center" style="padding: 40px 16px;">
        
        <!-- Main Card Container (max-width: 600px) -->
        <table role="presentation" class="email-container" border="0" cellpadding="0" cellspacing="0" width="600" style="width: 100%; max-width: 600px; background-color: #FFFFFF; border: 1px solid #E5E7EB; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03);">
          
          <!-- ═════════ HEADER: DARK NAVY (#111827) ═════════ -->
          <tr>
            <td align="center" class="mobile-header-padding" style="background-color: #111827; padding: 32px 40px; text-align: center;">
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td align="center">
                    <!-- Brand Icon Shield (Inline SVG representation via table) -->
                    <table role="presentation" border="0" cellpadding="0" cellspacing="0" style="margin-bottom: 12px;">
                      <tr>
                        <td align="center" style="width: 44px; height: 44px; background-color: #1F2937; border: 1px solid #374151; border-radius: 10px;">
                          <!-- Minimal SVG Shield Logo in White -->
                          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display: block; margin: 0 auto;">
                            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                            <path d="m9 12 2 2 4-4"></path>
                          </svg>
                        </td>
                      </tr>
                    </table>
                    <!-- Brand Name -->
                    <div style="font-family: 'Playfair Display', Georgia, serif, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto; font-size: 22px; font-weight: 700; color: #FFFFFF; letter-spacing: -0.3px; margin: 0;">
                      Faculty Guard
                    </div>
                    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 11px; font-weight: 600; text-transform: uppercase; color: #9CA3AF; letter-spacing: 1.2px; margin-top: 4px;">
                      Academic Integrity &amp; Document Security
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- ═════════ MAIN CONTENT ═════════ -->
          <tr>
            <td class="mobile-padding" style="padding: 40px 48px 32px 48px; background-color: #FFFFFF;">
              
              <!-- Personalized Greeting -->
              <p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.5; color: #4B5563; font-weight: 500;">
                ${greeting}
              </p>

              <!-- Heading -->
              <h1 style="margin: 0 0 16px 0; font-family: 'Playfair Display', Georgia, serif, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto; font-size: 26px; line-height: 1.3; font-weight: 700; color: #111827; letter-spacing: -0.4px;">
                Verify your email address
              </h1>

              <!-- Description -->
              <p style="margin: 0 0 32px 0; font-size: 15px; line-height: 1.6; color: #4B5563;">
                Welcome to Faculty Guard! We're glad to have you with us. Please verify your email address to activate your account and securely access your dashboard.
              </p>

              <!-- ═════════ PRIMARY VERIFICATION BUTTON (#2563EB) ═════════ -->
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 0 0 32px 0;">
                <tr>
                  <td align="center">
                    <table role="presentation" class="button-wrapper" border="0" cellpadding="0" cellspacing="0">
                      <tr>
                        <td align="center" style="border-radius: 8px; background-color: #2563EB;">
                          <a href="${verificationLink}" target="_blank" rel="noopener noreferrer" style="display: inline-block; padding: 15px 36px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 14px; font-weight: 700; letter-spacing: 0.6px; color: #FFFFFF; text-decoration: none; border-radius: 8px; background-color: #2563EB; border: 1px solid #1D4ED8; mso-padding-alt: 0;">
                            <!--[if mso]><i style="letter-spacing: 36px; mso-font-width: -100%; mso-text-raise: 30pt">&nbsp;</i><![endif]-->
                            <span style="mso-text-raise: 15pt;">VERIFY MY EMAIL</span>
                            <!--[if mso]><i style="letter-spacing: 36px; mso-font-width: -100%">&nbsp;</i><![endif]-->
                          </a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- ═════════ SECURITY INFORMATION ═════════ -->
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 0 0 28px 0; background-color: #F9FAFB; border: 1px solid #E5E7EB; border-radius: 8px;">
                <tr>
                  <td style="padding: 16px 20px;">
                    <p style="margin: 0; font-size: 13px; line-height: 1.5; color: #4B5563;">
                      <strong style="color: #111827;">Security Notice:</strong> If you didn't create a Faculty Guard account, you can safely ignore this email. Never share your verification link with anyone.
                    </p>
                  </td>
                </tr>
              </table>

              <!-- ═════════ FALLBACK LINK ═════════ -->
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td style="padding-top: 12px; border-top: 1px solid #E5E7EB;">
                    <p style="margin: 0 0 8px 0; font-size: 12px; line-height: 1.5; color: #6B7280;">
                      If the button doesn't work, copy and paste the following link into your browser:
                    </p>
                    <p style="margin: 0; font-size: 11px; line-height: 1.6; word-break: break-all;">
                      <a href="${verificationLink}" target="_blank" rel="noopener noreferrer" style="color: #2563EB; text-decoration: underline;">
                        ${verificationLink}
                      </a>
                    </p>
                  </td>
                </tr>
              </table>

            </td>
          </tr>

          <!-- ═════════ FOOTER ═════════ -->
          <tr>
            <td class="mobile-padding" style="padding: 24px 48px; background-color: #F9FAFB; border-top: 1px solid #E5E7EB; text-align: center;">
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td align="center">
                    <div style="font-family: 'Playfair Display', Georgia, serif; font-size: 14px; font-weight: 700; color: #111827; margin-bottom: 4px;">
                      Faculty Guard
                    </div>
                    <div style="font-size: 11px; font-weight: 600; text-transform: uppercase; color: #6B7280; letter-spacing: 0.8px; margin-bottom: 12px;">
                      Account Security
                    </div>
                    <p style="margin: 0; font-size: 12px; line-height: 1.5; color: #9CA3AF;">
                      &copy; ${currentYear} Faculty Guard. All rights reserved.<br />
                      This is an automated cryptographic security message.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

        </table>
        <!-- End Main Card Container -->

      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * Renders the plain-text fallback counterpart of the verification email.
 * @param {Object} params
 * @param {string} params.verificationLink
 * @param {string} [params.name]
 * @returns {string} Plain text email body
 */
export function renderVerificationEmailText({ verificationLink, name }) {
  const currentYear = new Date().getFullYear();
  const greeting = name ? `Hello ${name},` : 'Hello,';

  return `FACULTY GUARD — ACCOUNT SECURITY
==================================================

${greeting}

Verify your email address

Welcome to Faculty Guard! We're glad to have you with us. Please verify your email address to activate your account and securely access your dashboard.

To verify your account, open the link below in your browser:
${verificationLink}

Security Notice:
If you didn't create a Faculty Guard account, you can safely ignore this email. Never share your verification link with anyone.

--------------------------------------------------
Faculty Guard — Account Security
© ${currentYear} Faculty Guard. All rights reserved.
`;
}
