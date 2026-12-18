/**
 * Shared Payment, Budget Parsing & Printable Estimate Utilities
 */

function escapeHtmlText(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

export function buildUpiUri({
  upiId = '',
  payeeName = 'Syntax Studio',
  amount = 0,
  currencyCode = 'INR',
  note = 'Project Kickoff Advance'
}) {
  const cleanUpi = String(upiId || '').trim();
  if (!cleanUpi) return '';
  const params = new URLSearchParams({
    pa: cleanUpi,
    pn: String(payeeName || 'Syntax Studio').trim(),
    cu: String(currencyCode || 'INR').trim().toUpperCase(),
    tn: String(note || 'Studio Payment').trim()
  });
  const numericAmount = Number(amount);
  if (Number.isFinite(numericAmount) && numericAmount > 0) {
    params.set('am', numericAmount.toFixed(2).replace(/\.00$/, ''));
  }
  return `upi://pay?${params.toString()}`;
}

export function parseBudgetAmount(inquiry) {
  if (!inquiry) return 0;
  const quoted = Number(inquiry.quotedAmount);
  if (Number.isFinite(quoted) && quoted > 0) return quoted;

  const estFinal = Number(inquiry.estimateDetails?.finalEstimate);
  if (Number.isFinite(estFinal) && estFinal > 0) return estFinal;

  const raw = String(inquiry.budget || '');
  if (!raw || /blueprint/i.test(raw)) return 0;

  const matches = raw.match(/\d[\d,]*/g);
  if (!matches || matches.length === 0) return 0;

  const nums = matches
    .map((m) => parseInt(m.replace(/,/g, ''), 10))
    .filter((n) => Number.isFinite(n) && n > 0);

  if (nums.length === 0) return 0;
  if (nums.length >= 2) {
    return Math.round((nums[0] + nums[1]) / 2);
  }
  return nums[0];
}

export function openPrintableEstimate({
  studioName = 'Syntax Studio',
  settings = {},
  calculation,
  selectedFeatures = [],
  featureAddons = [],
  currency = '₹',
  promoActive = true,
  applyPromo = true,
  activePromoCode = 'syntaxStudio',
  promoDiscount = 10,
  gstEnabled = false,
  gstPercentage = 18,
  advancePercentage = 40
}) {
  if (typeof window === 'undefined' || !calculation) return;

  const paymentDetails = settings?.paymentDetails || {};
  const addonsList = selectedFeatures
    .map((id) => featureAddons.find((f) => f.id === id))
    .filter(Boolean);
  const milestones = Array.isArray(paymentDetails.milestoneBreakdown)
    ? paymentDetails.milestoneBreakdown
    : [];

  const dateStr = new Date().toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Scope &amp; Investment Estimate — ${escapeHtmlText(studioName)}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0F172A; margin: 0; padding: 32px; background: #F8FAF9; }
    .sheet { max-width: 760px; margin: 0 auto; border: 1px solid #E2E8E5; border-radius: 14px; overflow: hidden; background: #FFFFFF; box-shadow: 0 8px 24px -8px rgba(15, 23, 42, 0.08); }
    .head { background: linear-gradient(135deg, #064E3B 0%, #047857 100%); color: #FFFFFF; padding: 24px 28px; display: flex; justify-content: space-between; align-items: center; gap: 16px; }
    .head h1 { margin: 0; font-size: 22px; letter-spacing: -0.02em; }
    .head p { margin: 4px 0 0; color: #D1FAE5; font-size: 12px; }
    .badge { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; color: #064E3B; background: #ECFDF5; border: 1px solid #A7F3D0; padding: 5px 11px; border-radius: 999px; font-weight: 700; white-space: nowrap; }
    .body { padding: 28px; }
    .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px; padding-bottom: 16px; border-bottom: 1px solid #E2E8E5; font-size: 13px; }
    .section-title { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; text-transform: uppercase; letter-spacing: .08em; color: #047857; margin: 20px 0 10px; font-weight: 700; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { text-align: left; padding: 10px 8px; border-bottom: 1px solid #E2E8E5; }
    th { color: #475569; font-weight: 600; font-size: 12px; }
    th:last-child, td:last-child { text-align: right; }
    .total-row td { font-weight: 800; font-size: 16px; color: #047857; border-top: 2px solid #047857; border-bottom: none; padding-top: 14px; }
    .box { background: #F8FAF9; border: 1px solid #E2E8E5; border-radius: 10px; padding: 14px 16px; margin-top: 16px; font-size: 12.5px; line-height: 1.6; }
    .actions { text-align: right; margin-bottom: 16px; max-width: 760px; margin-left: auto; margin-right: auto; }
    .print-btn { background: #047857; color: #FFFFFF; border: none; padding: 10px 18px; border-radius: 8px; font-weight: 700; cursor: pointer; font-size: 13px; }
    .print-btn:hover { background: #065F46; }
    @media print { .actions { display: none; } body { padding: 0; background: #fff; } .sheet { border: none; box-shadow: none; } }
  </style>
</head>
<body>
  <div class="actions">
    <button class="print-btn" onclick="window.print()">Print / Save as PDF</button>
  </div>
  <div class="sheet">
    <div class="head">
      <div>
        <h1>${escapeHtmlText(studioName)}</h1>
        <p>Scope &amp; Investment Estimate • Generated ${escapeHtmlText(dateStr)}</p>
      </div>
      <span class="badge">FIXED-MILESTONE ESTIMATE</span>
    </div>
    <div class="body">
      <div class="meta">
        <div>
          <strong>Platform Architecture:</strong><br />
          ${escapeHtmlText(calculation.project?.title || 'Custom Engineering')}<br />
          <span style="color:#475569;">${escapeHtmlText(calculation.project?.description || '')}</span>
        </div>
        <div style="text-align:right;">
          <strong>Sprint Velocity:</strong> ${escapeHtmlText(calculation.speed?.label || 'Standard')}<br />
          <strong>Estimated Timeline:</strong> ~${calculation.estimatedWeeks} Weeks (${calculation.estimatedDays} Days)<br />
          ${settings?.contactEmail ? `<strong>Contact:</strong> ${escapeHtmlText(settings.contactEmail)}` : ''}
        </div>
      </div>

      <div class="section-title">// Scope Itemization</div>
      <table>
        <thead>
          <tr><th>Component</th><th>Investment</th></tr>
        </thead>
        <tbody>
          <tr>
            <td>Base Platform (${escapeHtmlText(calculation.project?.title || '')})</td>
            <td>${escapeHtmlText(currency)}${Number(calculation.basePrice || 0).toLocaleString('en-IN')}</td>
          </tr>
          ${addonsList.map((a) => `
          <tr>
            <td>Add-On: ${escapeHtmlText(a.label)} (+${a.days} days)</td>
            <td>+${escapeHtmlText(currency)}${Number(a.price || 0).toLocaleString('en-IN')}</td>
          </tr>`).join('')}
          ${Number(calculation.speed?.multiplier || 1) > 1 ? `
          <tr>
            <td>Sprint Acceleration (${escapeHtmlText(calculation.speed?.label || '')})</td>
            <td>+${Math.round((Number(calculation.speed.multiplier) - 1) * 100)}%</td>
          </tr>` : ''}
          ${promoActive && applyPromo && calculation.discountAmount > 0 ? `
          <tr>
            <td style="color:#15803d;">Promo Code "${escapeHtmlText(activePromoCode)}" (${promoDiscount}% OFF)</td>
            <td style="color:#15803d;">-${escapeHtmlText(currency)}${Number(calculation.discountAmount).toLocaleString('en-IN')}</td>
          </tr>` : ''}
          ${gstEnabled && calculation.gstAmount > 0 ? `
          <tr>
            <td>GST (${gstPercentage}%)${paymentDetails.gstNumber ? ` • GSTIN: ${escapeHtmlText(paymentDetails.gstNumber)}` : ''}</td>
            <td>+${escapeHtmlText(currency)}${Number(calculation.gstAmount).toLocaleString('en-IN')}</td>
          </tr>` : ''}
          <tr class="total-row">
            <td>Total Estimated Investment</td>
            <td>${escapeHtmlText(currency)}${Number(calculation.finalEstimate).toLocaleString('en-IN')}</td>
          </tr>
        </tbody>
      </table>

      ${advancePercentage > 0 ? `
      <div class="box">
        <strong>Kickoff Advance (${advancePercentage}%):</strong> ${escapeHtmlText(currency)}${Number(calculation.advanceAmount).toLocaleString('en-IN')}
        ${milestones.length > 0 ? `<br /><strong>Milestones:</strong> ${milestones.map((m) => `${escapeHtmlText(m.label)} (${m.percentage}%)`).join(' • ')}` : ''}
      </div>` : ''}

      ${(paymentDetails.upiId || paymentDetails.bankName || paymentDetails.paymentLink || paymentDetails.paymentNotes) ? `
      <div class="section-title">// Billing &amp; Payment Channels</div>
      <div class="box">
        ${paymentDetails.showUpiDetails !== false && paymentDetails.upiId ? `<div><strong>UPI ID:</strong> ${escapeHtmlText(paymentDetails.upiId)}</div>` : ''}
        ${paymentDetails.showBankDetails !== false && paymentDetails.accountNumber ? `<div><strong>Bank Transfer:</strong> ${escapeHtmlText(paymentDetails.accountHolderName || '')} • ${escapeHtmlText(paymentDetails.bankName || '')} • A/C ${escapeHtmlText(paymentDetails.accountNumber)} • IFSC ${escapeHtmlText(paymentDetails.ifscCode || '')}</div>` : ''}
        ${paymentDetails.showPaymentLink !== false && paymentDetails.paymentLink ? `<div><strong>Payment Link:</strong> ${escapeHtmlText(paymentDetails.paymentLink)}</div>` : ''}
        ${paymentDetails.paymentNotes ? `<div style="margin-top:6px;color:#475569;">${escapeHtmlText(paymentDetails.paymentNotes)}</div>` : ''}
      </div>` : ''}
    </div>
  </div>
</body>
</html>`;

  const printWin = window.open('', '_blank', 'noopener,noreferrer,width=880,height=780');
  if (!printWin) return;
  printWin.document.open();
  printWin.document.write(html);
  printWin.document.close();
}
