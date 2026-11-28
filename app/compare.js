// Lazy-loaded detail audit modal and side-by-side product category comparison view.

import { COMPARE_LABELS, dollarSavings } from './filters.js';
import { escapeHtml, formatCheckedUtc, formatUsd } from './render.js';

export function buildDealDetailView(deal, allDeals, isSaved) {
  const savings = dollarSavings(deal);
  const peers = deal.compareGroup
    ? allDeals
        .filter((item) => item.compareGroup === deal.compareGroup && item.id !== deal.id)
        .sort((a, b) => a.salePrice - b.salePrice)
    : [];

  const title = deal.product;
  const body = `
    <div class="detail-hero">
      <div class="price-block" style="margin-bottom:0">
        <span class="sale-price" style="font-size:1.7rem">${formatUsd(deal.salePrice)}</span>
        <span class="usual-price">${formatUsd(deal.usualPrice)}</span>
        <span class="discount-badge">-${deal.discountPct}%</span>
        <span class="save-chip">Save ${formatUsd(savings)}</span>
      </div>
      <div class="card-actions" style="margin-top:0">
        <a class="btn-store" href="${escapeHtml(deal.url)}" target="_blank" rel="noopener noreferrer">
          Open on ${escapeHtml(deal.store)} &nearr;
        </a>
        <button class="btn-ghost ${isSaved ? 'saved' : ''}" type="button" data-toggle-save="${escapeHtml(deal.id)}">
          ${isSaved ? 'Saved' : 'Save'}
        </button>
      </div>
    </div>

    <div class="verdict-box verdict-${escapeHtml(deal.verdict)}">
      <div class="verdict-head">
        <span class="verdict-label">Verified Audit · ${escapeHtml(deal.verdictLabel)}</span>
        <span class="ends-pill">${escapeHtml(deal.endsLabel)}</span>
      </div>
      <p class="verdict-note">${escapeHtml(deal.verdictNote)}</p>
    </div>

    <div class="detail-facts">
      <div class="fact-cell">
        <span class="fact-label">Store &amp; Category</span>
        <span class="fact-value">${escapeHtml(deal.store)} · ${escapeHtml(deal.category)}</span>
      </div>
      <div class="fact-cell">
        <span class="fact-label">Price Checked</span>
        <span class="fact-value">${formatCheckedUtc(deal.checkedAt)}</span>
      </div>
      <div class="fact-cell">
        <span class="fact-label">Source Page</span>
        <span class="fact-value">${escapeHtml(deal.source)}</span>
      </div>
      <div class="fact-cell">
        <span class="fact-label">Billing &amp; Terms</span>
        <span class="fact-value">${escapeHtml(deal.billingUnit)} · ${escapeHtml(deal.condition)}</span>
      </div>
      ${
        deal.promoCode
          ? `
            <div class="fact-cell">
              <span class="fact-label">Promo Code</span>
              <span class="fact-value">
                <button class="code-btn" type="button" data-copy-code="${escapeHtml(deal.promoCode)}">Copy ${escapeHtml(deal.promoCode)}</button>
              </span>
            </div>
          `
          : ''
      }
      <div class="fact-cell">
        <span class="fact-label">Direct Merchant Link</span>
        <span class="fact-value" style="font-size:0.76rem;font-family:var(--font-mono)">${escapeHtml(deal.url)}</span>
      </div>
    </div>

    ${
      peers.length
        ? `
          <div style="margin-top:16px">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px">
              <strong>Compare in ${escapeHtml(COMPARE_LABELS[deal.compareGroup] ?? deal.compareGroup)}</strong>
              <button class="compare-chip" type="button" data-compare="${escapeHtml(deal.compareGroup)}">Full side-by-side table</button>
            </div>
            <div class="compare-table-wrap">
              <table class="compare-table">
                <thead>
                  <tr>
                    <th>Alternative</th>
                    <th>Store</th>
                    <th>Sale</th>
                    <th>Discount</th>
                    <th>Verdict</th>
                  </tr>
                </thead>
                <tbody>
                  ${peers
                    .map(
                      (peer) => `
                        <tr>
                          <td><button type="button" style="border:0;background:none;padding:0;text-align:left;font-weight:700;cursor:pointer" data-open-deal="${escapeHtml(peer.id)}">${escapeHtml(peer.product)}</button></td>
                          <td>${escapeHtml(peer.store)}</td>
                          <td><strong>${formatUsd(peer.salePrice)}</strong></td>
                          <td>-${peer.discountPct}%</td>
                          <td>${escapeHtml(peer.verdictLabel)}</td>
                        </tr>
                      `,
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
          </div>
        `
        : ''
    }
  `;

  return { title, body };
}

export function buildCompareView(groupId, allDeals) {
  const items = allDeals
    .filter((d) => d.compareGroup === groupId)
    .sort((a, b) => b.discountPct - a.discountPct || a.salePrice - b.salePrice);

  const label = COMPARE_LABELS[groupId] ?? groupId;
  const bestDiscount = items.length ? Math.max(...items.map((d) => d.discountPct)) : 0;

  const body = `
    <p style="margin:0 0 12px;color:var(--ink-muted);font-size:0.88rem">
      Side-by-side comparison of <strong>${items.length} verified deals</strong> checked on 28 Nov 2026 in USD. Highlighted row leads on percentage discount.
    </p>
    <div class="compare-table-wrap">
      <table class="compare-table">
        <thead>
          <tr>
            <th>Product</th>
            <th>Store</th>
            <th>Sale Price</th>
            <th>Usual</th>
            <th>Off</th>
            <th>Audit Signal</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          ${items
            .map(
              (item) => `
                <tr class="${item.discountPct === bestDiscount ? 'best-row' : ''}">
                  <td>
                    <strong>${escapeHtml(item.product)}</strong>
                    <div style="font-size:0.75rem;color:var(--ink-muted);margin-top:2px">${escapeHtml(item.verdictNote)}</div>
                  </td>
                  <td>${escapeHtml(item.store)}</td>
                  <td><strong>${formatUsd(item.salePrice)}</strong></td>
                  <td style="text-decoration:line-through;color:var(--ink-subtle)">${formatUsd(item.usualPrice)}</td>
                  <td><span class="discount-badge">-${item.discountPct}%</span></td>
                  <td><strong>${escapeHtml(item.verdictLabel)}</strong><br><span style="font-size:0.74rem;color:var(--ink-muted)">${escapeHtml(item.endsLabel)}</span></td>
                  <td>
                    <a class="btn-store" style="padding:6px 10px;font-size:0.76rem;white-space:nowrap" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">Store &nearr;</a>
                  </td>
                </tr>
              `,
            )
            .join('')}
        </tbody>
      </table>
    </div>
  `;

  return { title: `Head-to-Head · ${label}`, body };
}
