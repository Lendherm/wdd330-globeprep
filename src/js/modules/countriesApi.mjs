/**
 * Country data provider.
 * REST Countries v3.1 was deprecated (requires paid v5 keys), so GlobePrep
 * now loads the free Flagdex countries dataset (CORS-friendly JSON CDN).
 * Docs: https://flagdex.net/api-docs
 */
const API_URL = 'https://flagdex.net/api/v1/countries.json';
const CACHE_KEY = 'globePrep_countries_v3_flagdex';

function readCache() {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writeCache(countries) {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(countries));
  } catch {
    // Ignore quota / private mode failures
  }
}

function toCurrencyObject(currencies) {
  if (!Array.isArray(currencies)) return currencies || {};
  return currencies.reduce((acc, item) => {
    if (!item?.code) return acc;
    acc[item.code] = {
      name: item.name || item.code,
      symbol: item.symbol || '',
    };
    return acc;
  }, {});
}

function toLanguageObject(languages) {
  if (!Array.isArray(languages)) return languages || {};
  return languages.reduce((acc, item, index) => {
    if (typeof item === 'string') {
      acc[`lang${index}`] = item;
      return acc;
    }
    if (item?.name) {
      acc[item.iso639_1 || item.iso639_2 || `lang${index}`] = item.name;
    }
    return acc;
  }, {});
}

function mapCountry(raw) {
  const iso2 = (raw.iso2 || raw.alpha2Code || '').toLowerCase();
  const name = raw.name?.common || raw.name || 'Unknown';
  const officialName = raw.name?.official || raw.officialName || raw.nativeName || '';
  const capitalValue = Array.isArray(raw.capital) ? raw.capital[0] : raw.capital;
  const lat = Array.isArray(raw.latlng) ? raw.latlng[0] : null;
  const lng = Array.isArray(raw.latlng) ? raw.latlng[1] : null;

  return {
    code: raw.iso3 || raw.alpha3Code || raw.cca3 || '',
    iso2: iso2.toUpperCase(),
    name,
    officialName,
    capital: capitalValue || 'N/A',
    region: raw.region || 'Unknown',
    subregion: raw.subregion || '',
    population: raw.population || 0,
    area: raw.area || 0,
    currencies: toCurrencyObject(raw.currencies),
    languages: toLanguageObject(raw.languages),
    flag: iso2 ? `https://flagcdn.com/${iso2}.svg` : raw.flags?.svg || raw.flags?.png || '',
    flagAlt: `${name} flag`,
    coatOfArms: raw.coatOfArms?.svg || '',
    timezones: raw.timezones || [],
    borders: raw.borders || [],
    drivingSide: raw.car?.side || raw.drivingSide || '',
    tld: raw.tld || raw.topLevelDomain || [],
    demonym: raw.demonym || '',
    callingCodes: raw.callingCodes || [],
    landlocked: Boolean(raw.landlocked),
    maps: raw.maps || {
      googleMaps:
        lat != null && lng != null
          ? `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
          : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name)}`,
    },
  };
}

export async function getCountries() {
  const cached = readCache();
  if (cached) return cached;

  const response = await fetch(API_URL);
  if (!response.ok) {
    throw new Error(`Countries API error: ${response.status}`);
  }

  const payload = await response.json();
  const list = Array.isArray(payload) ? payload : payload.countries;
  if (!Array.isArray(list)) {
    throw new Error('Countries API returned an unexpected payload.');
  }

  const countries = list.map(mapCountry).sort((a, b) => a.name.localeCompare(b.name));
  writeCache(countries);
  return countries;
}

export function getCurrencyCode(country) {
  const codes = Object.keys(country.currencies || {});
  return codes[0] || 'N/A';
}

export function formatPopulation(value) {
  return new Intl.NumberFormat('en-US').format(value);
}
