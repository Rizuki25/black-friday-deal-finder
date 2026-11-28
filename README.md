# PriceLedger — Black Friday & Cyber Monday 2026 Deal Finder

[![make.fun · black-friday-deal-finder-01](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![rank](https://make.fun/badge/black-friday-deal-finder-01/Rizuki25/black-friday-deal-finder/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![reward](https://make.fun/badge/black-friday-deal-finder-01/Rizuki25/black-friday-deal-finder/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)

Static, offline-ready Black Friday & Cyber Monday 2026 deal finder built with vanilla HTML, CSS, and ES modules (no build step, zero external network requests).

## Highlights

- **60 live-verified USD deals** checked directly on 22 official merchant storefronts on **28 November 2026** across Tech, Gaming, Software, Home, and Fashion.
- **Honest deal verdicts**: separates **Standout Lows** and **Strong Deals** from **Watch Renewal** subscription caveats and **Modest Cuts**, with store evidence on every card.
- **Fast search, multi-facet filtering & sorting**: search by product, store, or promo code; filter by category, store, minimum discount, verdict, promo code, or ending window; sort by biggest discount, ending soonest, most USD saved, best verdict, or lowest price.
- **Head-to-head comparisons & shortlist**: lazy-loaded comparison modal (`app/compare.js`) for competing products plus local shortlist saving and 1-click promo code copy.

## Local Preview & Packaging

```bash
# Preview the static site locally on http://127.0.0.1:8080
node serve.ts

# Package output + deterministic dossier.json (Node 22+)
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

See [dossier.md](./dossier.md) for the complete deal audit ledger with every store URL, sale price, usual price, and UTC check timestamp.
