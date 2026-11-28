// PriceLedger main controller: loads deals.json, manages filters, hash routing, and shortlist state.

import {
  computeKpis,
  filterAndSortDeals,
  getCategoryCounts,
  getCompareGroups,
  getUniqueStores,
} from './filters.js';
import {
  escapeHtml,
  renderCategoryTabs,
  renderCompareChips,
  renderDealCards,
  renderKpis,
  renderVerdictPills,
} from './render.js';

const STORAGE_KEY = 'priceledger-shortlist-v1';

const state = {
  query: '',
  category: 'All',
  store: 'all',
  minDiscount: 0,
  verdict: 'all',
  sort: 'featured',
  savedOnly: false,
};

let allDeals = [];
let savedIds = loadSavedIds();
let compareModulePromise = null;
let toastTimer = null;

const el = {
  kpiGrid: document.getElementById('kpiGrid'),
  searchInput: document.getElementById('searchInput'),
  clearSearch: document.getElementById('clearSearch'),
  storeFilter: document.getElementById('storeFilter'),
  discountFilter: document.getElementById('discountFilter'),
  sortSelect: document.getElementById('sortSelect'),
  categoryTabs: document.getElementById('categoryTabs'),
  verdictPills: document.getElementById('verdictPills'),
  compareChips: document.getElementById('compareChips'),
  resultsSummary: document.getElementById('resultsSummary'),
  activeChips: document.getElementById('activeChips'),
  resetFilters: document.getElementById('resetFilters'),
  dealGrid: document.getElementById('dealGrid'),
  emptyState: document.getElementById('emptyState'),
  emptyReset: document.getElementById('emptyReset'),
  savedToggle: document.getElementById('savedToggle'),
  savedCount: document.getElementById('savedCount'),
  modalBackdrop: document.getElementById('modalBackdrop'),
  modalTitle: document.getElementById('modalTitle'),
  modalBody: document.getElementById('modalBody'),
  modalClose: document.getElementById('modalClose'),
  toast: document.getElementById('toast'),
};

function loadSavedIds() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function persistSavedIds() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...savedIds]));
  } catch {
    // Ignore storage errors in restricted browsing contexts.
  }
}

function showToast(message) {
  el.toast.textContent = message;
  el.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.toast.hidden = true;
  }, 2200);
}

function loadCompareModule() {
  if (!compareModulePromise) {
    compareModulePromise = import('./compare.js');
  }
  return compareModulePromise;
}

function populateStoreSelect(deals) {
  const stores = getUniqueStores(deals);
  el.storeFilter.innerHTML =
    '<option value="all">All stores (' + stores.length + ')</option>' +
    stores.map((store) => `<option value="${escapeHtml(store)}">${escapeHtml(store)}</option>`).join('');
}

function hasActiveFilters() {
  return (
    state.query.trim() !== '' ||
    state.category !== 'All' ||
    state.store !== 'all' ||
    Number(state.minDiscount) > 0 ||
    state.verdict !== 'all' ||
    state.savedOnly
  );
}

function renderActiveChips() {
  const tags = [];
  if (state.query.trim()) tags.push(`Search: "${state.query.trim()}"`);
  if (state.category !== 'All') tags.push(state.category);
  if (state.store !== 'all') tags.push(state.store);
  if (Number(state.minDiscount) > 0) tags.push(`${state.minDiscount}%+ off`);
  if (state.verdict === 'standout') tags.push('Standout Lows');
  if (state.verdict === 'strong-up') tags.push('Strong+');
  if (state.verdict === 'promo') tags.push('Promo Codes');
  if (state.verdict === 'ending') tags.push('Ending Nov 29–30');
  if (state.savedOnly) tags.push('Shortlist only');

  el.activeChips.innerHTML = tags.map((t) => `<span class="filter-tag">${escapeHtml(t)}</span>`).join('');
  el.resetFilters.hidden = !hasActiveFilters();
}

function updateView() {
  const visible = filterAndSortDeals(allDeals, state, savedIds);

  el.savedCount.textContent = String(savedIds.size);
  el.savedToggle.setAttribute('aria-pressed', String(state.savedOnly));
  el.clearSearch.hidden = state.query.length === 0;

  renderCategoryTabs(el.categoryTabs, getCategoryCounts(allDeals), state.category);
  renderVerdictPills(el.verdictPills, state.verdict, allDeals);
  renderActiveChips();

  const sortLabels = {
    featured: 'best verified mix',
    'discount-desc': 'biggest discount',
    'ending-soon': 'ending soonest',
    'savings-desc': 'most $ saved',
    'verdict-rank': 'best verdict',
    'price-asc': 'lowest price',
  };
  el.resultsSummary.innerHTML = `Showing <strong>${visible.length}</strong> of <strong>${allDeals.length}</strong> verified USD deals · Sorted by ${sortLabels[state.sort]}`;

  if (visible.length === 0) {
    el.dealGrid.innerHTML = '';
    el.emptyState.hidden = false;
  } else {
    el.emptyState.hidden = true;
    renderDealCards(el.dealGrid, visible, savedIds);
  }
}

function resetAllFilters() {
  state.query = '';
  state.category = 'All';
  state.store = 'all';
  state.minDiscount = 0;
  state.verdict = 'all';
  state.savedOnly = false;

  el.searchInput.value = '';
  el.storeFilter.value = 'all';
  el.discountFilter.value = '0';
  updateView();
}

async function openDealModal(dealId) {
  const deal = allDeals.find((d) => d.id === dealId);
  if (!deal) return;
  const { buildDealDetailView } = await loadCompareModule();
  const { title, body } = buildDealDetailView(deal, allDeals, savedIds.has(deal.id));
  el.modalTitle.textContent = title;
  el.modalBody.innerHTML = body;
  el.modalBackdrop.hidden = false;
  if (location.hash !== `#/deal/${deal.id}`) {
    history.replaceState(null, '', `#/deal/${deal.id}`);
  }
}

async function openCompareModal(groupId) {
  const { buildCompareView } = await loadCompareModule();
  const { title, body } = buildCompareView(groupId, allDeals);
  el.modalTitle.textContent = title;
  el.modalBody.innerHTML = body;
  el.modalBackdrop.hidden = false;
  if (location.hash !== `#/compare/${groupId}`) {
    history.replaceState(null, '', `#/compare/${groupId}`);
  }
}

function closeModal() {
  if (el.modalBackdrop.hidden) return;
  el.modalBackdrop.hidden = true;
  if (location.hash && location.hash !== '#/') {
    history.replaceState(null, '', '#/');
  }
}

function handleToggleSave(dealId) {
  if (savedIds.has(dealId)) {
    savedIds.delete(dealId);
    showToast('Removed from shortlist');
  } else {
    savedIds.add(dealId);
    showToast('Saved to shortlist');
  }
  persistSavedIds();
  updateView();
  if (!el.modalBackdrop.hidden && location.hash.startsWith('#/deal/')) {
    openDealModal(location.hash.slice('#/deal/'.length));
  }
}

async function handleCopyCode(code) {
  try {
    await navigator.clipboard.writeText(code);
    showToast(`Copied promo code: ${code}`);
  } catch {
    showToast(`Promo code: ${code}`);
  }
}

function applyHashRoute() {
  const hash = location.hash || '#/';
  if (hash.startsWith('#/deal/')) {
    openDealModal(decodeURIComponent(hash.slice('#/deal/'.length)));
    return;
  }
  if (hash.startsWith('#/compare/')) {
    openCompareModal(decodeURIComponent(hash.slice('#/compare/'.length)));
    return;
  }
  if (hash.startsWith('#/filter?')) {
    const params = new URLSearchParams(hash.slice('#/filter?'.length));
    state.category = params.get('category') || 'All';
    state.store = params.get('store') || 'all';
    state.minDiscount = Number(params.get('minDiscount') || 0);
    state.verdict = params.get('verdict') || 'all';
    state.sort = params.get('sort') || 'featured';
    state.query = params.get('q') || '';
    el.searchInput.value = state.query;
    el.storeFilter.value = state.store;
    el.discountFilter.value = String(state.minDiscount);
    el.sortSelect.value = state.sort;
    closeModal();
    updateView();
    return;
  }
  closeModal();
}

function bindEvents() {
  el.searchInput.addEventListener('input', (event) => {
    state.query = event.target.value;
    updateView();
  });

  el.clearSearch.addEventListener('click', () => {
    state.query = '';
    el.searchInput.value = '';
    el.searchInput.focus();
    updateView();
  });

  el.storeFilter.addEventListener('change', (event) => {
    state.store = event.target.value;
    updateView();
  });

  el.discountFilter.addEventListener('change', (event) => {
    state.minDiscount = Number(event.target.value);
    updateView();
  });

  el.sortSelect.addEventListener('change', (event) => {
    state.sort = event.target.value;
    updateView();
  });

  el.categoryTabs.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-category]');
    if (!btn) return;
    state.category = btn.dataset.category;
    updateView();
  });

  el.verdictPills.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-verdict]');
    if (!btn) return;
    state.verdict = btn.dataset.verdict;
    updateView();
  });

  el.compareChips.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-compare]');
    if (!btn) return;
    openCompareModal(btn.dataset.compare);
  });

  el.savedToggle.addEventListener('click', () => {
    state.savedOnly = !state.savedOnly;
    updateView();
  });

  el.resetFilters.addEventListener('click', resetAllFilters);
  el.emptyReset.addEventListener('click', resetAllFilters);

  document.addEventListener('click', (event) => {
    const saveBtn = event.target.closest('[data-toggle-save]');
    if (saveBtn) {
      handleToggleSave(saveBtn.dataset.toggleSave);
      return;
    }
    const copyBtn = event.target.closest('[data-copy-code]');
    if (copyBtn) {
      handleCopyCode(copyBtn.dataset.copyCode);
      return;
    }
    const openBtn = event.target.closest('[data-open-deal]');
    if (openBtn) {
      openDealModal(openBtn.dataset.openDeal);
      return;
    }
    const compareBtn = event.target.closest('[data-compare]');
    if (compareBtn && el.modalBackdrop.contains(compareBtn)) {
      openCompareModal(compareBtn.dataset.compare);
    }
  });

  el.modalClose.addEventListener('click', closeModal);
  el.modalBackdrop.addEventListener('click', (event) => {
    if (event.target === el.modalBackdrop) closeModal();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeModal();
  });
  window.addEventListener('hashchange', applyHashRoute);
}

async function init() {
  bindEvents();
  const response = await fetch('./deals.json');
  const payload = await response.json();
  allDeals = payload.deals;

  renderKpis(el.kpiGrid, computeKpis(allDeals));
  populateStoreSelect(allDeals);
  renderCompareChips(el.compareChips, getCompareGroups(allDeals));
  updateView();
  applyHashRoute();
}

init();
