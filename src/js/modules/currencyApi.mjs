const CURRENCIES_URL = 'https://api.frankfurter.app/currencies';
const LATEST_URL = 'https://api.frankfurter.app/latest';
const CACHE_KEY = 'globePrep_frankfurter_currencies_v1';

let supportedCodes = null;

async function loadSupportedCurrencies() {
  if (supportedCodes) return supportedCodes;

  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (raw) {
      supportedCodes = JSON.parse(raw);
      return supportedCodes;
    }
  } catch {
    // Ignore cache read failures
  }

  const response = await fetch(CURRENCIES_URL);
  if (!response.ok) {
    throw new Error(`Frankfurter currencies error: ${response.status}`);
  }

  const data = await response.json();
  supportedCodes = Object.keys(data);

  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(supportedCodes));
  } catch {
    // Ignore cache write failures
  }

  return supportedCodes;
}

export async function isCurrencySupported(code) {
  if (!code || code === 'N/A') return false;
  const codes = await loadSupportedCurrencies();
  return codes.includes(code.toUpperCase());
}

export async function convertCurrency(amount, from, to = 'USD') {
  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount) || numericAmount < 0) {
    throw new Error('Enter a valid amount.');
  }

  const fromCode = String(from || '').toUpperCase();
  const toCode = String(to || 'USD').toUpperCase();

  if (fromCode === toCode) {
    return {
      amount: numericAmount,
      from: fromCode,
      to: toCode,
      rate: 1,
      converted: numericAmount,
      date: new Date().toISOString().slice(0, 10),
    };
  }

  const supported = await loadSupportedCurrencies();
  if (!supported.includes(fromCode) || !supported.includes(toCode)) {
    const error = new Error('Currency not supported by Frankfurter/ECB.');
    error.code = 'UNSUPPORTED_CURRENCY';
    throw error;
  }

  const url = `${LATEST_URL}?amount=${encodeURIComponent(numericAmount)}&from=${fromCode}&to=${toCode}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Frankfurter convert error: ${response.status}`);
  }

  const data = await response.json();
  const converted = data.rates?.[toCode];
  if (converted == null) {
    throw new Error('Conversion rate unavailable.');
  }

  return {
    amount: numericAmount,
    from: fromCode,
    to: toCode,
    rate: converted / (numericAmount || 1),
    converted,
    date: data.date,
  };
}

export function formatMoney(value, currency = 'USD') {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${Number(value).toFixed(2)} ${currency}`;
  }
}
