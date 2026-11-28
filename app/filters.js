// Pure filtering, sorting, and summary calculations for PriceLedger deals.

export const VERDICT_RANK = {
  standout: 1,
  strong: 2,
  caveat: 3,
  routine: 4,
};

export const COMPARE_LABELS = {
  'anc-headphones': 'ANC Headphones',
  'cordless-vacuums': 'Cordless Vacuums',
  'espresso-coffee': 'Espresso & Coffee',
  'vpn-privacy': 'VPN & Privacy',
  'everyday-slings': 'Everyday Slings',
  'soundbars': 'Soundbars',
  'portable-speakers': 'Portable Speakers',
  'charging-power': 'GaN Chargers & Docks',
  'mice': 'Mice',
  'keyboards': 'Keyboards',
  'travel-bags': 'Travel & Commuter Bags',
};

export function dollarSavings(deal) {
  return Math.max(0, Number((deal.usualPrice - deal.salePrice).toFixed(2)));
}

export function isEndingUrgent(deal) {
  return deal.endsLabel === 'Ends Nov 29' || deal.endsLabel === 'Ends Nov 30';
}

export function getUniqueStores(deals) {
  return [...new Set(deals.map((d) => d.store))].sort((a, b) => a.localeCompare(b));
}

export function getCategoryCounts(deals) {
  const order = ['All', 'Tech', 'Gaming', 'Software', 'Home', 'Fashion'];
  const counts = { All: deals.length };
  for (const deal of deals) {
    counts[deal.category] = (counts[deal.category] ?? 0) + 1;
  }
  return order.map((name) => ({ name, count: counts[name] ?? 0 }));
}

export function getCompareGroups(deals) {
  const groups = new Map();
  for (const deal of deals) {
    if (!deal.compareGroup) continue;
    const list = groups.get(deal.compareGroup) ?? [];
    list.push(deal);
    groups.set(deal.compareGroup, list);
  }
  return [...groups.entries()]
    .filter(([, list]) => list.length >= 2)
    .map(([id, list]) => ({
      id,
      label: COMPARE_LABELS[id] ?? id,
      count: list.length,
    }))
    .sort((a, b) => b.count - a.count);
}

const FEATURED_SCORE_BONUS = {
  standout: 1000,
  strong: 500,
  caveat: 180,
  routine: 0,
};

function featuredScore(deal) {
  const verdictBase = FEATURED_SCORE_BONUS[deal.verdict] ?? 0;
  const savings = dollarSavings(deal);
  const dollarsWeight = Math.min(260, savings);
  const pctWeight = deal.discountPct * 2.2;
  const promoBonus = deal.promoCode ? 35 : 0;
  const urgentBonus = isEndingUrgent(deal) ? 45 : 0;
  return verdictBase + dollarsWeight + pctWeight + promoBonus + urgentBonus;
}

export function filterAndSortDeals(deals, state, savedIds) {
  const query = state.query.trim().toLowerCase();
  const minDisc = Number(state.minDiscount) || 0;

  const filtered = deals.filter((deal) => {
    if (state.savedOnly && !savedIds.has(deal.id)) return false;
    if (state.category !== 'All' && deal.category !== state.category) return false;
    if (state.store !== 'all' && deal.store !== state.store) return false;
    if (deal.discountPct < minDisc) return false;

    if (state.verdict === 'standout' && deal.verdict !== 'standout') return false;
    if (state.verdict === 'strong-up' && deal.verdict !== 'standout' && deal.verdict !== 'strong') return false;
    if (state.verdict === 'promo' && !deal.promoCode) return false;
    if (state.verdict === 'ending' && !isEndingUrgent(deal)) return false;

    if (query) {
      const haystack = `${deal.product} ${deal.store} ${deal.category} ${deal.promoCode ?? ''} ${deal.condition} ${deal.verdictNote}`.toLowerCase();
      const terms = query.split(/\s+/).filter(Boolean);
      for (const term of terms) {
        if (!haystack.includes(term)) return false;
      }
    }
    return true;
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    switch (state.sort) {
      case 'ending-soon': {
        const aExplicit = a.endsLabel && a.endsLabel.startsWith('Ends ') ? 0 : 1;
        const bExplicit = b.endsLabel && b.endsLabel.startsWith('Ends ') ? 0 : 1;
        if (aExplicit !== bExplicit) return aExplicit - bExplicit;
        const aTime = a.endsAt ? Date.parse(a.endsAt) : Number.MAX_SAFE_INTEGER;
        const bTime = b.endsAt ? Date.parse(b.endsAt) : Number.MAX_SAFE_INTEGER;
        if (aTime !== bTime) return aTime - bTime;
        return b.discountPct - a.discountPct;
      }
      case 'savings-desc': {
        const diff = dollarSavings(b) - dollarSavings(a);
        return diff !== 0 ? diff : b.discountPct - a.discountPct;
      }
      case 'verdict-rank': {
        const rankDiff = (VERDICT_RANK[a.verdict] ?? 9) - (VERDICT_RANK[b.verdict] ?? 9);
        return rankDiff !== 0 ? rankDiff : b.discountPct - a.discountPct;
      }
      case 'price-asc': {
        if (a.salePrice !== b.salePrice) return a.salePrice - b.salePrice;
        return b.discountPct - a.discountPct;
      }
      case 'featured': {
        const diff = featuredScore(b) - featuredScore(a);
        return diff !== 0 ? diff : b.discountPct - a.discountPct;
      }
      case 'discount-desc':
      default: {
        if (b.discountPct !== a.discountPct) return b.discountPct - a.discountPct;
        return dollarSavings(b) - dollarSavings(a);
      }
    }
  });

  return sorted;
}

export function computeKpis(deals) {
  const storeCount = new Set(deals.map((d) => d.store)).size;
  const standoutCount = deals.filter((d) => d.verdict === 'standout').length;
  const avgDiscount = deals.length
    ? Math.round(deals.reduce((sum, d) => sum + d.discountPct, 0) / deals.length)
    : 0;
  return {
    totalDeals: deals.length,
    storeCount,
    standoutCount,
    avgDiscount,
  };
}
