// DOM rendering helpers for KPI strip, filter pills, and verified deal cards.

import { dollarSavings, isEndingUrgent } from './filters.js';

const CATEGORY_ICONS = {
  Tech: '<svg viewBox="0 0 20 20" width="14" height="14" fill="none"><rect x="3" y="4" width="14" height="10" rx="2" stroke="currentColor" stroke-width="1.6"/><path d="M7 17h6M10 14v3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  Gaming: '<svg viewBox="0 0 20 20" width="14" height="14" fill="none"><path d="M4.5 7.5h11a2.5 2.5 0 0 1 2.4 3.2l-1 3.6a2 2 0 0 1-3.4.8L12 13.5H8l-1.5 1.6a2 2 0 0 1-3.4-.8l-1-3.6a2.5 2.5 0 0 1 2.4-3.2Z" stroke="currentColor" stroke-width="1.5"/><path d="M7 10v2M6 11h2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><circle cx="13.5" cy="10.5" r=".9" fill="currentColor"/></svg>',
  Software: '<svg viewBox="0 0 20 20" width="14" height="14" fill="none"><path d="M7 6 3.5 10 7 14M13 6l3.5 4-3.5 4M11 4.5 9 15.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  Home: '<svg viewBox="0 0 20 20" width="14" height="14" fill="none"><path d="M3.5 9.5 10 4l6.5 5.5V16a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1V9.5Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  Fashion: '<svg viewBox="0 0 20 20" width="14" height="14" fill="none"><path d="M6.5 4.5 10 6l3.5-1.5L17 7.5l-2 2.5-1.5-1v7.5h-7V9L5 10 3 7.5l3.5-3Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
};

const VERDICT_ICONS = {
  standout: '<svg viewBox="0 0 16 16" width="13" height="13" fill="none"><circle cx="8" cy="8" r="6.5" fill="currentColor" opacity=".16"/><path d="m5.2 8.2 1.9 1.9 3.8-4.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  strong: '<svg viewBox="0 0 16 16" width="13" height="13" fill="none"><path d="m5 8.2 2 2 4-4.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  caveat: '<svg viewBox="0 0 16 16" width="13" height="13" fill="none"><path d="M8 3.2v5.4M8 11.4v.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  routine: '<svg viewBox="0 0 16 16" width="13" height="13" fill="none"><circle cx="8" cy="8" r="4.5" stroke="currentColor" stroke-width="1.6"/></svg>',
};

export function formatUsd(amount) {
  return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatCheckedUtc(iso) {
  const time = iso.slice(11, 16);
  return `Nov 28, 2026 · ${time} UTC`;
}

export function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function renderKpis(container, kpis) {
  container.innerHTML = `
    <div class="kpi-box">
      <span class="kpi-value">${kpis.totalDeals}</span>
      <span class="kpi-label">Verified Deals</span>
    </div>
    <div class="kpi-box">
      <span class="kpi-value good">${kpis.standoutCount}</span>
      <span class="kpi-label">Standout Lows</span>
    </div>
    <div class="kpi-box">
      <span class="kpi-value accent">${kpis.avgDiscount}%</span>
      <span class="kpi-label">Avg. Discount</span>
    </div>
    <div class="kpi-box">
      <span class="kpi-value">${kpis.storeCount}</span>
      <span class="kpi-label">Live Stores</span>
    </div>
  `;
}

export function renderCategoryTabs(container, categories, activeCategory) {
  container.innerHTML = categories
    .map(
      ({ name, count }) => `
        <button
          class="pill-btn ${name === activeCategory ? 'active' : ''}"
          type="button"
          role="tab"
          aria-selected="${name === activeCategory}"
          data-category="${escapeHtml(name)}"
        >
          ${escapeHtml(name)} <span class="pill-count">${count}</span>
        </button>
      `,
    )
    .join('');
}

export function renderVerdictPills(container, activeVerdict, deals) {
  const items = [
    { id: 'all', label: 'All Verdicts', count: deals.length },
    { id: 'standout', label: 'Standout Lows', count: deals.filter((d) => d.verdict === 'standout').length },
    { id: 'strong-up', label: 'Strong+', count: deals.filter((d) => d.verdict === 'standout' || d.verdict === 'strong').length },
    { id: 'promo', label: 'Promo Codes', count: deals.filter((d) => Boolean(d.promoCode)).length },
    { id: 'ending', label: 'Ending Nov 29–30', count: deals.filter(isEndingUrgent).length },
  ];
  container.innerHTML = items
    .map(
      (item) => `
        <button
          class="pill-btn verdict-pill ${item.id === activeVerdict ? 'active' : ''}"
          type="button"
          data-verdict="${item.id}"
        >
          ${escapeHtml(item.label)} <span class="pill-count">${item.count}</span>
        </button>
      `,
    )
    .join('');
}

export function renderCompareChips(container, groups) {
  container.innerHTML = groups
    .slice(0, 7)
    .map(
      (group) => `
        <button class="compare-chip" type="button" data-compare="${escapeHtml(group.id)}">
          ${escapeHtml(group.label)} (${group.count})
        </button>
      `,
    )
    .join('');
}

export function renderDealCards(container, deals, savedIds) {
  container.innerHTML = deals
    .map((deal) => {
      const saved = savedIds.has(deal.id);
      const savings = dollarSavings(deal);
      const urgent = isEndingUrgent(deal);
      const catIcon = CATEGORY_ICONS[deal.category] ?? '';
      const verdictIcon = VERDICT_ICONS[deal.verdict] ?? '';
      const showBilling = deal.billingUnit && deal.billingUnit !== 'one-time';

      return `
        <article class="deal-card ${deal.verdict === 'standout' ? 'is-standout' : ''}" data-id="${escapeHtml(deal.id)}">
          <div class="card-top">
            <span class="store-tag">
              <span class="cat-glyph" aria-hidden="true">${catIcon}</span>
              <span>${escapeHtml(deal.store)} · ${escapeHtml(deal.category)}</span>
            </span>
            <span class="discount-badge">-${deal.discountPct}%</span>
          </div>

          <h3 class="deal-title">
            <button type="button" data-open-deal="${escapeHtml(deal.id)}">${escapeHtml(deal.product)}</button>
          </h3>

          <div class="price-block">
            <span class="sale-price">${formatUsd(deal.salePrice)}</span>
            <span class="usual-price">${formatUsd(deal.usualPrice)}</span>
            <span class="save-chip">Save ${formatUsd(savings)}</span>
            ${showBilling ? `<span class="billing-note">${escapeHtml(deal.billingUnit)}</span>` : ''}
          </div>

          <div class="verdict-box verdict-${escapeHtml(deal.verdict)}">
            <div class="verdict-head">
              <span class="verdict-label">${verdictIcon} Verified · ${escapeHtml(deal.verdictLabel)}</span>
              <span class="ends-pill ${urgent ? 'urgent' : ''}">${escapeHtml(deal.endsLabel)}</span>
            </div>
            <p class="verdict-note">${escapeHtml(deal.verdictNote)}</p>
          </div>

          <div class="promo-row">
            ${
              deal.promoCode
                ? `<button class="code-btn" type="button" data-copy-code="${escapeHtml(deal.promoCode)}" title="Click to copy promo code">Code: ${escapeHtml(deal.promoCode)}</button>`
                : ''
            }
            <span class="condition-text">${escapeHtml(deal.condition)}</span>
          </div>

          <div class="check-meta">
            <span>${escapeHtml(deal.source)}</span>
            <time datetime="${escapeHtml(deal.checkedAt)}">${formatCheckedUtc(deal.checkedAt)}</time>
          </div>

          <div class="card-actions">
            <a class="btn-store" href="${escapeHtml(deal.url)}" target="_blank" rel="noopener noreferrer">
              View at ${escapeHtml(deal.store)} &nearr;
            </a>
            <button class="btn-ghost" type="button" data-open-deal="${escapeHtml(deal.id)}">Details</button>
            <button
              class="btn-ghost ${saved ? 'saved' : ''}"
              type="button"
              data-toggle-save="${escapeHtml(deal.id)}"
              aria-pressed="${saved}"
              aria-label="${saved ? 'Remove from shortlist' : 'Save to shortlist'}"
            >
              ${saved ? 'Saved' : 'Save'}
            </button>
          </div>
        </article>
      `;
    })
    .join('');
}
