import { formatPopulation, getCurrencyCode } from './countriesApi.mjs';
import { formatMoney } from './currencyApi.mjs';
import { isTripSaved } from './storage.mjs';

export function debounce(fn, delay = 300) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

export function setStatus(message) {
  const status = document.querySelector('#status');
  if (status) status.textContent = message;
}

function languageList(country) {
  const values = Object.values(country.languages || {});
  return values.length ? values.join(', ') : 'N/A';
}

function currencyLabel(country) {
  const entries = Object.entries(country.currencies || {});
  if (!entries.length) return 'N/A';
  return entries
    .map(([code, info]) => `${code}${info?.name ? ` (${info.name})` : ''}`)
    .join(', ');
}

export function renderCards(countries) {
  const container = document.querySelector('#cards');
  if (!container) return;

  if (!countries.length) {
    container.innerHTML = '';
    setStatus('No countries match your search/filter.');
    return;
  }

  setStatus(`Showing ${countries.length} countries`);
  container.innerHTML = countries
    .map((country) => {
      const saved = isTripSaved(country.code);
      return `
      <article class="card" data-code="${country.code}">
        <button type="button" class="save-star ${saved ? 'is-saved' : ''}" data-action="toggle-save" data-code="${country.code}" aria-label="${saved ? 'Remove from My Trips' : 'Save to My Trips'}" title="${saved ? 'Saved' : 'Save'}">
          ${saved ? '★' : '☆'}
        </button>
        <button type="button" class="card-open" data-action="open-detail" data-code="${country.code}">
          <img src="${country.flag}" alt="${country.flagAlt}" loading="lazy" />
          <div class="card-body">
            <h2>${country.name}</h2>
            <p>Capital: ${country.capital}</p>
            <p>Region: ${country.region}</p>
            <p>Population: ${formatPopulation(country.population)}</p>
            <p>Currency: ${getCurrencyCode(country)}</p>
          </div>
        </button>
      </article>
    `;
    })
    .join('');
}

export function filterCountries(countries, { query = '', region = 'all' }) {
  const q = query.trim().toLowerCase();

  return countries.filter((country) => {
    const regionOk = region === 'all' || country.region === region;
    if (!regionOk) return false;
    if (!q) return true;

    return (
      country.name.toLowerCase().includes(q) ||
      country.officialName.toLowerCase().includes(q) ||
      country.capital.toLowerCase().includes(q)
    );
  });
}

export function ensureModal() {
  let modal = document.querySelector('#detail-modal');
  if (modal) return modal;

  modal = document.createElement('div');
  modal.id = 'detail-modal';
  modal.className = 'modal';
  modal.hidden = true;
  modal.innerHTML = `
    <div class="modal-backdrop" data-action="close-modal"></div>
    <div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <button type="button" class="modal-close" data-action="close-modal" aria-label="Close details">×</button>
      <div id="modal-content"></div>
    </div>
  `;
  document.body.appendChild(modal);
  return modal;
}

export function openDetailModal(country, checklist, conversionState = {}) {
  const modal = ensureModal();
  const content = modal.querySelector('#modal-content');
  const saved = isTripSaved(country.code);
  const currencyCode = getCurrencyCode(country);
  const doneCount = checklist.tasks.filter((task) => task.done).length;
  const progress = checklist.tasks.length
    ? Math.round((doneCount / checklist.tasks.length) * 100)
    : 0;

  const coat = country.coatOfArms
    ? `<img class="coat" src="${country.coatOfArms}" alt="Coat of arms of ${country.name}" />`
    : '';

  const borders = country.borders?.length
    ? country.borders
        .map(
          (code) =>
            `<button type="button" class="badge badge-button" data-action="open-detail" data-code="${code}">${code}</button>`,
        )
        .join(' ')
    : 'None listed';

  content.innerHTML = `
    <header class="modal-hero">
      <img src="${country.flag}" alt="${country.flagAlt}" />
      <div>
        <h2 id="modal-title">${country.name}</h2>
        <p class="muted">${country.officialName}</p>
        <button type="button" class="button save-button ${saved ? 'is-saved' : ''}" data-action="toggle-save" data-code="${country.code}">
          ${saved ? '★ Saved to My Trips' : '☆ Save to My Trips'}
        </button>
      </div>
      ${coat}
    </header>

    <section class="detail-grid" aria-label="Country attributes">
      <p><strong>Capital:</strong> ${country.capital}</p>
      <p><strong>Region:</strong> ${country.region}${country.subregion ? ` / ${country.subregion}` : ''}</p>
      <p><strong>Population:</strong> ${formatPopulation(country.population)}</p>
      <p><strong>Languages:</strong> ${languageList(country)}</p>
      <p><strong>Currencies:</strong> ${currencyLabel(country)}</p>
      <p><strong>Driving side:</strong> ${country.drivingSide || 'N/A'}</p>
      <p><strong>TLD:</strong> ${(country.tld || []).join(', ') || 'N/A'}</p>
      <p><strong>Area:</strong> ${country.area ? `${formatPopulation(country.area)} km²` : 'N/A'}</p>
      <p><strong>Demonym:</strong> ${country.demonym || 'N/A'}</p>
      <p><strong>Calling codes:</strong> ${(country.callingCodes || []).join(', ') || 'N/A'}</p>
      <p><strong>Landlocked:</strong> ${country.landlocked ? 'Yes' : 'No'}</p>
      <p class="span-2"><strong>Borders:</strong> ${borders}</p>
      <p class="span-2"><strong>Map:</strong> ${
        country.maps?.googleMaps
          ? `<a href="${country.maps.googleMaps}" target="_blank" rel="noopener noreferrer">Open in Google Maps</a>`
          : 'N/A'
      }</p>
    </section>

    <section class="panel" aria-label="Currency calculator">
      <h3>Currency calculator</h3>
      <p class="muted">Live ECB rates via Frankfurter. Personal planning only.</p>
      <div class="calc-row">
        <label>
          Daily budget (${currencyCode})
          <input id="budget-amount" type="number" min="0" step="1" value="${conversionState.amount ?? 50}" />
        </label>
        <label>
          Convert to
          <select id="budget-target">
            <option value="USD" ${conversionState.to === 'USD' ? 'selected' : ''}>USD</option>
            <option value="EUR" ${conversionState.to === 'EUR' ? 'selected' : ''}>EUR</option>
            <option value="MXN" ${conversionState.to === 'MXN' ? 'selected' : ''}>MXN</option>
            <option value="GBP" ${conversionState.to === 'GBP' ? 'selected' : ''}>GBP</option>
          </select>
        </label>
        <button type="button" class="button" data-action="convert-currency" data-code="${country.code}">Convert</button>
      </div>
      <div class="presets" aria-label="Daily budget presets">
        <button type="button" class="pill" data-action="preset-budget" data-amount="25">Meals ~25</button>
        <button type="button" class="pill" data-action="preset-budget" data-amount="40">Transit ~40</button>
        <button type="button" class="pill" data-action="preset-budget" data-amount="80">Lodging ~80</button>
      </div>
      <p id="conversion-result" class="conversion-result" role="status">${conversionState.message || 'Choose an amount and convert.'}</p>
    </section>

    <section class="panel" aria-label="Pre-departure checklist">
      <div class="checklist-head">
        <h3>${checklist.title}</h3>
        <p class="progress-label" id="checklist-progress-label">${progress}% ready</p>
      </div>
      <div
        class="progress"
        role="progressbar"
        aria-valuemin="0"
        aria-valuemax="100"
        aria-valuenow="${progress}"
        aria-labelledby="checklist-progress-label"
      ><span style="width:${progress}%"></span></div>
      <p class="muted disclaimer">${checklist.disclaimer}</p>
      <ul class="checklist">
        ${checklist.tasks
          .map(
            (task) => `
          <li>
            <label>
              <input type="checkbox" data-action="toggle-task" data-code="${country.code}" data-task="${task.id}" ${task.done ? 'checked' : ''} />
              <span>${task.label}</span>
            </label>
          </li>
        `,
          )
          .join('')}
      </ul>
      <form class="custom-task" data-action="add-task" data-code="${country.code}">
        <label for="custom-task-input">Add personal note/task</label>
        <div class="calc-row">
          <input id="custom-task-input" name="customTask" type="text" maxlength="120" placeholder="e.g. Call embassy for appointment hours" required />
          <button type="submit" class="button">Add</button>
        </div>
      </form>
    </section>
  `;

  modal.hidden = false;
  document.body.classList.add('modal-open');
  modal.querySelector('.modal-close')?.focus();
}

export function closeDetailModal() {
  const modal = document.querySelector('#detail-modal');
  if (!modal) return;
  modal.hidden = true;
  document.body.classList.remove('modal-open');
}

export function setConversionMessage(message, { isError = false } = {}) {
  const el = document.querySelector('#conversion-result');
  if (!el) return;
  el.textContent = message;
  el.classList.toggle('is-error', isError);
}

export function renderConversionSuccess(result) {
  setConversionMessage(
    `${formatMoney(result.amount, result.from)} ≈ ${formatMoney(result.converted, result.to)} (rate date ${result.date})`,
  );
}

export function showToast(message, { isError = false } = {}) {
  let toast = document.querySelector('#toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    toast.className = 'toast';
    toast.setAttribute('role', 'status');
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.toggle('is-error', isError);
  toast.classList.add('is-visible');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.remove('is-visible'), 3200);
}

export function renderSavedTrips(trips) {
  const container = document.querySelector('#saved-list');
  const status = document.querySelector('#saved-status');
  const summary = document.querySelector('#budget-summary');
  if (!container || !status) return;

  if (!trips.length) {
    container.innerHTML = '';
    status.textContent = 'No saved destinations yet. Open Explore and tap the star.';
    if (summary) summary.innerHTML = '';
    return;
  }

  status.textContent = `${trips.length} saved destination${trips.length === 1 ? '' : 's'}`;

  const totalsByCurrency = {};
  trips.forEach((trip) => {
    const estimate = trip.budgetEstimate;
    if (!estimate?.converted || !estimate?.to) return;
    totalsByCurrency[estimate.to] = (totalsByCurrency[estimate.to] || 0) + Number(estimate.converted);
  });

  if (summary) {
    const lines = Object.entries(totalsByCurrency);
    summary.innerHTML = lines.length
      ? `<h2>Aggregate daily budget</h2><ul>${lines
          .map(([currency, total]) => `<li>${formatMoney(total, currency)}</li>`)
          .join('')}</ul><p class="muted">Sum of converted daily estimates for saved trips.</p>`
      : `<h2>Aggregate daily budget</h2><p class="muted">Save a trip and run Convert in its detail view to include a budget here.</p>`;
  }

  container.innerHTML = trips
    .map((trip) => {
      const budget = trip.budgetEstimate
        ? `<p>Budget note: ${formatMoney(trip.budgetEstimate.amount, trip.budgetEstimate.from)} ≈ ${formatMoney(trip.budgetEstimate.converted, trip.budgetEstimate.to)}</p>`
        : '<p class="muted">No budget estimate saved yet.</p>';

      return `
        <article class="card saved-card">
          <img src="${trip.flag}" alt="${trip.name} flag" loading="lazy" />
          <div class="card-body">
            <h2>${trip.name}</h2>
            <p>Capital: ${trip.capital || 'N/A'}</p>
            <p>Region: ${trip.region || 'N/A'}</p>
            <p>Currency: ${trip.currencyCode || 'N/A'}</p>
            ${budget}
            <div class="saved-actions">
              <a class="button" href="./index.html?code=${trip.code}">Open details</a>
              <button type="button" class="button button-ghost" data-action="remove-trip" data-code="${trip.code}">Remove</button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');
}
