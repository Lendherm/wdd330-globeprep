# GlobePrep — Destination & Travel Prep Companion

WDD 330 final project (individual).

Helps Pathway / international students research destination countries and plan basic travel prep notes.

## APIs
- [REST Countries](https://restcountries.com/) (v3.1)
- [Frankfurter](https://www.frankfurter.app/) (ECB rates)

OpenWeatherMap is **not** used.

## Week 5 progress
- Project scaffold (Vite + ES modules)
- `countriesApi.mjs` with fetch + `sessionStorage` cache
- Responsive country card grid
- Debounced live search
- Regional filter pills

## Week 6 progress
- Country detail modal (12+ attributes)
- `currencyApi.mjs` with Frankfurter conversion + unsupported-currency fallback
- Live currency calculator with meals/transit/lodging presets
- `storage.mjs` localStorage CRUD for trips + checklists
- Pre-departure checklist with progress bar and custom tasks
- Save-to-My-Trips star + `saved.html` trip list
- Aggregate budget summary on My Trips
- Clickable neighboring border badges
- Toast notifications for save/API errors

## Week 7 progress
- Skip link, `:focus-visible`, and modal focus on close button
- Checklist `role="progressbar"` with live `aria-valuenow`
- Card hover transform/transition polish
- Mobile layout tweaks for header, calculator, and modal
- Accessibility / responsive verification before final submission

## Run locally
```bash
npm install
npm run start
```

## Links
- Source: https://github.com/Lendherm/wdd330-globeprep
- Live: https://lendherm.github.io/wdd330-globeprep/
- Trello: https://trello.com/b/qbBcCB1d
