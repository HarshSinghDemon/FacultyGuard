/**
 * LAYER 2 — WEEKLY REPORT HTML EMAIL TEMPLATE
 * Purpose: Generates an academic editorial email newsletter matching Faculty Guard design standards.
 * Why: Delivered automatically every Monday to notify faculty of security and access patterns.
 */

/**
 * Escapes unsafe HTML characters to prevent XSS in email clients.
 * @param {string} str - Raw input text
 * @returns {string} Sanitized string
 */
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Builds the 7-day distribution bar chart as inline HTML/CSS blocks.
 * @param {number[]} dailyCounts - Access counts for Monday through Sunday
 * @returns {string} HTML bar chart markup
 */
function buildEmailBarChart(dailyCounts = [0, 0, 0, 0, 0, 0, 0]) {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const maxVal = Math.max(...dailyCounts, 1);

  const barsHtml = dailyCounts.map((count, index) => {
    // Determine proportional height percentage (minimum 8% for visibility)
    const heightPercent = Math.max(Math.round((count / maxVal) * 100), 8);
    // Mark as high-risk crimson if the day had elevated accesses (> 2)
    const isHighRisk = count > 3;
    const barColor = isHighRisk ? '#C12E45' : '#E5E7EB';

    return `
      <td align="center" valign="bottom" style="width: 14.28%; padding: 0 4px;">
        <div style="font-size: 11px; font-weight: 600; color: #6B7280; margin-bottom: 6px;">${count}</div>
        <div style="background-color: ${barColor}; height: ${heightPercent}px; border-radius: 4px 4px 0 0; width: 100%; min-height: 8px;"></div>
        <div style="font-size: 11px; color: #6B7280; font-weight: 500; margin-top: 8px;">${days[index]}</div>
      </td>
    `;
  }).join('');

  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top: 16px; margin-bottom: 8px;">
      <tr style="height: 120px;">
        ${barsHtml}
      </tr>
    </table>
  `;
}

/**
 * Generates the responsive weekly report HTML document.
 * @param {Object} user - Target faculty or admin user
 * @param {Object} report - Aggregated weekly report data
 * @returns {string} Complete HTML email document
 */
export function generateWeeklyReportHtml(user = {}, report = {}) {
  const recipientName = escapeHtml(user.name || user.email?.split('@')[0] || 'Professor');
  const weekRange = escapeHtml(report.weekRange || 'This Past Week');
  const metrics = report.metrics || {
    totalAccesses: { value: 0, trend: '0%' },
    uniqueVisitors: { value: 0, trend: '0%' },
    highRiskEvents: { value: 0, trend: '0%' },
    documentsTouched: { value: 0, trend: '0%' }
  };

  const topDocuments = report.topDocuments || [];
  const topVisitors = report.topVisitors || [];

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>Faculty Guard — Weekly Activity Report</title>
  <style>
    body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { -ms-interpolation-mode: bicubic; border: 0; outline: none; text-decoration: none; }
    body { margin: 0; padding: 0; width: 100% !important; background-color: #F9F9F7; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }
    
    @media screen and (max-width: 600px) {
      .mobile-padding { padding: 16px !important; }
      .mobile-stack { display: block !important; width: 100% !important; }
      .mobile-heading { font-size: 22px !important; }
      .tile-pad { padding: 12px !important; }
      .stat-num { font-size: 24px !important; }
    }
  </style>
</head>
<body style="background-color: #F9F9F7; margin: 0; padding: 32px 0;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #F9F9F7;">
    <tr>
      <td align="center">
        <!-- Main Card Container -->
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" class="mobile-padding" style="width: 100%; max-width: 600px; background-color: #FFFFFF; border: 1px solid #E5E7EB; border-radius: 16px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.05); margin: 0 auto;">
          
          <!-- Header Banner -->
          <tr>
            <td style="padding: 28px 32px 20px 32px; border-bottom: 1px solid #F3F4F6;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="left" valign="middle">
                    <span style="font-family: 'Playfair Display', Georgia, serif; font-size: 20px; font-weight: 700; color: #1F2937; letter-spacing: -0.5px;">Faculty Guard</span>
                  </td>
                  <td align="right" valign="middle">
                    <span style="display: inline-block; background-color: #FDF2F4; color: #C12E45; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; padding: 4px 10px; border-radius: 9999px; border: 1px solid #FCE7EB;">Weekly report</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Welcome & Week Intro -->
          <tr>
            <td style="padding: 32px 32px 24px 32px;">
              <h1 class="mobile-heading" style="font-family: 'Playfair Display', Georgia, serif; font-size: 26px; font-weight: 700; color: #1F2937; margin: 0 0 8px 0; line-height: 1.25;">
                Hi ${recipientName},
              </h1>
              <p style="font-size: 15px; color: #4B5563; margin: 0 0 4px 0; line-height: 1.5;">
                Here's what happened with your documents this week.
              </p>
              <p style="font-size: 13px; font-weight: 600; color: #C12E45; margin: 0;">
                Week of ${weekRange}
              </p>
            </td>
          </tr>

          <!-- 4 Summary Tiles (2x2 Grid) -->
          <tr>
            <td style="padding: 0 32px 28px 32px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <!-- Tile 1: Total Accesses -->
                  <td width="50%" valign="top" class="mobile-stack" style="padding-right: 6px; padding-bottom: 12px;">
                    <div class="tile-pad" style="background-color: #F9F9F7; border: 1px solid #E5E7EB; border-radius: 12px; padding: 18px;">
                      <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #6B7280; letter-spacing: 0.5px;">Total accesses</div>
                      <div class="stat-num" style="font-family: 'Playfair Display', Georgia, serif; font-size: 32px; font-weight: 700; color: #1F2937; margin: 6px 0 2px 0;">${metrics.totalAccesses.value}</div>
                      <div style="font-size: 12px; color: #16A34A; font-weight: 600;">${metrics.totalAccesses.trend} vs last week</div>
                    </div>
                  </td>
                  <!-- Tile 2: Unique Visitors -->
                  <td width="50%" valign="top" class="mobile-stack" style="padding-left: 6px; padding-bottom: 12px;">
                    <div class="tile-pad" style="background-color: #F9F9F7; border: 1px solid #E5E7EB; border-radius: 12px; padding: 18px;">
                      <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #6B7280; letter-spacing: 0.5px;">Unique visitors</div>
                      <div class="stat-num" style="font-family: 'Playfair Display', Georgia, serif; font-size: 32px; font-weight: 700; color: #1F2937; margin: 6px 0 2px 0;">${metrics.uniqueVisitors.value}</div>
                      <div style="font-size: 12px; color: #16A34A; font-weight: 600;">${metrics.uniqueVisitors.trend} vs last week</div>
                    </div>
                  </td>
                </tr>
                <tr>
                  <!-- Tile 3: High-Risk Events -->
                  <td width="50%" valign="top" class="mobile-stack" style="padding-right: 6px;">
                    <div class="tile-pad" style="background-color: #F9F9F7; border: 1px solid #E5E7EB; border-radius: 12px; padding: 18px;">
                      <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #6B7280; letter-spacing: 0.5px;">High-risk events</div>
                      <div class="stat-num" style="font-family: 'Playfair Display', Georgia, serif; font-size: 32px; font-weight: 700; color: ${metrics.highRiskEvents.value > 0 ? '#C12E45' : '#1F2937'}; margin: 6px 0 2px 0;">${metrics.highRiskEvents.value}</div>
                      <div style="font-size: 12px; color: ${metrics.highRiskEvents.value > 0 ? '#C12E45' : '#6B7280'}; font-weight: 600;">${metrics.highRiskEvents.trend} vs last week</div>
                    </div>
                  </td>
                  <!-- Tile 4: Documents Touched -->
                  <td width="50%" valign="top" class="mobile-stack" style="padding-left: 6px;">
                    <div class="tile-pad" style="background-color: #F9F9F7; border: 1px solid #E5E7EB; border-radius: 12px; padding: 18px;">
                      <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #6B7280; letter-spacing: 0.5px;">Documents touched</div>
                      <div class="stat-num" style="font-family: 'Playfair Display', Georgia, serif; font-size: 32px; font-weight: 700; color: #1F2937; margin: 6px 0 2px 0;">${metrics.documentsTouched.value}</div>
                      <div style="font-size: 12px; color: #6B7280; font-weight: 600;">${metrics.documentsTouched.trend} vs last week</div>
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Section: Most Accessed Documents -->
          <tr>
            <td style="padding: 0 32px 28px 32px;">
              <h2 style="font-family: 'Playfair Display', Georgia, serif; font-size: 18px; font-weight: 700; color: #1F2937; margin: 0 0 14px 0;">
                Most accessed documents
              </h2>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse: collapse; font-size: 13px;">
                <thead>
                  <tr style="border-bottom: 1px solid #E5E7EB;">
                    <th align="left" style="padding-bottom: 8px; font-size: 11px; text-transform: uppercase; color: #6B7280; font-weight: 600;">Document</th>
                    <th align="center" style="padding-bottom: 8px; font-size: 11px; text-transform: uppercase; color: #6B7280; font-weight: 600;">Accesses</th>
                    <th align="right" style="padding-bottom: 8px; font-size: 11px; text-transform: uppercase; color: #6B7280; font-weight: 600;">Max Risk</th>
                  </tr>
                </thead>
                <tbody>
                  ${topDocuments.length > 0 ? topDocuments.map(doc => `
                    <tr style="border-bottom: 1px solid #F3F4F6;">
                      <td style="padding: 10px 0; color: #1F2937; font-weight: 500;">
                        ${escapeHtml(doc.title)}
                      </td>
                      <td align="center" style="padding: 10px 0; color: #4B5563; font-family: monospace; font-weight: 600;">
                        ${doc.accesses}
                      </td>
                      <td align="right" style="padding: 10px 0;">
                        <span style="font-family: monospace; font-weight: 700; color: ${doc.highestRiskScore > 0.7 ? '#C12E45' : '#16A34A'};">
                          ${doc.highestRiskScore.toFixed(2)}
                        </span>
                      </td>
                    </tr>
                  `).join('') : `
                    <tr>
                      <td colspan="3" style="padding: 16px 0; text-align: center; color: #9CA3AF;">
                        No document accesses logged for this period.
                      </td>
                    </tr>
                  `}
                </tbody>
              </table>
            </td>
          </tr>

          <!-- Section: When Files Were Accessed -->
          <tr>
            <td style="padding: 0 32px 28px 32px;">
              <h2 style="font-family: 'Playfair Display', Georgia, serif; font-size: 18px; font-weight: 700; color: #1F2937; margin: 0 0 4px 0;">
                When your files were accessed
              </h2>
              <p style="font-size: 12px; color: #6B7280; margin: 0 0 12px 0;">
                Daily breakdown across the week. Crimson bars denote high-risk activity windows.
              </p>
              ${buildEmailBarChart(report.dailyCounts)}
            </td>
          </tr>

          <!-- Section: People Who Accessed Your Files -->
          <tr>
            <td style="padding: 0 32px 32px 32px;">
              <h2 style="font-family: 'Playfair Display', Georgia, serif; font-size: 18px; font-weight: 700; color: #1F2937; margin: 0 0 14px 0;">
                People who accessed your files
              </h2>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse: collapse; font-size: 13px;">
                <tbody>
                  ${topVisitors.length > 0 ? topVisitors.map(visitor => `
                    <tr style="border-bottom: 1px solid #F3F4F6;">
                      <td style="padding: 10px 0; width: 36px;">
                        <div style="width: 28px; height: 28px; border-radius: 9999px; background-color: #F5F2EC; border: 1px solid #E5E7EB; color: #1F2937; font-size: 11px; font-weight: 700; text-align: center; line-height: 28px;">
                          ${escapeHtml(visitor.name.split(' ').map(p => p[0]).join('').substring(0, 2))}
                        </div>
                      </td>
                      <td style="padding: 10px 8px; color: #1F2937; font-weight: 600;">
                        ${escapeHtml(visitor.name)}
                        <span style="font-size: 11px; color: #6B7280; font-weight: normal; margin-left: 6px;">
                          ${escapeHtml(visitor.department)}
                        </span>
                        ${visitor.hasHighRisk ? '<span style="display:inline-block; width:6px; height:6px; background-color:#C12E45; border-radius:50%; margin-left:4px;" title="High-risk trigger"></span>' : ''}
                      </td>
                      <td align="right" style="padding: 10px 0; color: #4B5563; font-weight: 600; font-family: monospace;">
                        ${visitor.accesses} accesses
                      </td>
                    </tr>
                  `).join('') : `
                    <tr>
                      <td colspan="3" style="padding: 12px 0; text-align: center; color: #9CA3AF;">
                        No visitors recorded this week.
                      </td>
                    </tr>
                  `}
                </tbody>
              </table>
            </td>
          </tr>

          <!-- Call to Action Button -->
          <tr>
            <td align="center" style="padding: 0 32px 36px 32px;">
              <table role="presentation" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="background-color: #C12E45; border-radius: 10px;">
                    <a href="/faculty/reports" target="_blank" style="display: inline-block; padding: 14px 28px; font-size: 14px; font-weight: 600; color: #FFFFFF; text-decoration: none; border-radius: 10px; letter-spacing: 0.2px;">
                      View full report on dashboard
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

        </table>

        <!-- Email Footer -->
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width: 100%; max-width: 600px; margin: 20px auto 0 auto; text-align: center;">
          <tr>
            <td style="font-size: 12px; color: #9CA3AF; line-height: 1.5; padding: 0 16px;">
              You're receiving this because you're a faculty member on Faculty Guard.<br>
              <a href="/faculty/dashboard#preferences" style="color: #6B7280; text-decoration: underline;">Manage notification preferences</a>
            </td>
          </tr>
        </table>

      </td>
    </tr>
  </table>
</body>
</html>`;
}
