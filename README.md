# GlobePrep — Destination & Travel Prep Companion

WDD 330 final project (individual).

Helps Pathway / international students research destination countries and plan basic travel prep notes.

## APIs
- [Flagdex Countries API](https://flagdex.net/api-docs) (`/api/v1/countries.json`) — free JSON dataset used after REST Countries v3.1 was deprecated / v5 became key-gated
- [Frankfurter](https://www.frankfurter.dev/) — ECB currency rates (`/v1/currencies`, `/v1/latest`; `.app` kept as fallback)

OpenWeatherMap is **not** used.

## Features
- Vite + ES modules scaffold
- Country explore grid with debounced search + region filters
- Detail modal (12+ attributes) with clickable border badges
- Frankfurter currency calculator + daily budget presets
- localStorage trips / checklists / prefs
- Pre-departure checklist with progress bar
- My Trips page with aggregate budget summary
- Toast notifications + accessibility polish (skip link, focus-visible)

## Run locally
```bash
npm install
npm run start
```

## Links
- Live: https://lendherm.github.io/wdd330-globeprep/
- Source: https://github.com/Lendherm/wdd330-globeprep
- Trello: https://trello.com/b/qbBcCB1d
