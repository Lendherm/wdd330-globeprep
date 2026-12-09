import { getCountries, getCurrencyCode } from './modules/countriesApi.mjs';
import { convertCurrency, isCurrencySupported } from './modules/currencyApi.mjs';
import {
  getChecklist,
  getPrefs,
  isTripSaved,
  saveChecklist,
  setPrefs,
  toggleSavedTrip,
  updateTripBudget,
} from './modules/storage.mjs';
import {
  closeDetailModal,
  debounce,
  filterCountries,
  openDetailModal,
  renderCards,
  renderConversionSuccess,
  setConversionMessage,
  setStatus,
  showToast,
} from './modules/ui.mjs';
import defaultChecklist from '../data/defaultChecklist.json';

let allCountries = [];
let activeRegion = 'all';
let activeQuery = '';
let activeCountry = null;
const lastBudgets = new Map();

function refresh() {
  const filtered = filterCountries(allCountries, {
    query: activeQuery,
    region: activeRegion,
  });
  renderCards(filtered);
}

function findCountry(code) {
  return allCountries.find((country) => country.code === code);
}

function openCountry(code) {
  const country = findCountry(code);
  if (!country) return;
  activeCountry = country;
  const checklist = getChecklist(code, defaultChecklist);
  openDetailModal(country, checklist, {
    amount: 50,
    to: getPrefs().baseCurrency || 'USD',
  });
}

function refreshOpenModal() {
  if (!activeCountry) return;
  const checklist = getChecklist(activeCountry.code, defaultChecklist);
  const amountInput = document.querySelector('#budget-amount');
  const targetSelect = document.querySelector('#budget-target');
  openDetailModal(activeCountry, checklist, {
    amount: amountInput ? Number(amountInput.value) || 50 : 50,
    to: targetSelect?.value || getPrefs().baseCurrency || 'USD',
    message: document.querySelector('#conversion-result')?.textContent,
  });
}

function handleToggleSave(code) {
  const country = findCountry(code);
  if (!country) return;

  const result = toggleSavedTrip({
    code: country.code,
    name: country.name,
    flag: country.flag,
    region: country.region,
    capital: country.capital,
    currencyCode: getCurrencyCode(country),
    budgetEstimate: lastBudgets.get(code) || null,
  });

  // If the trip was already saved and we only toggled off, leave lastBudgets.
  // If newly saved with a prior conversion, persist that budget on the trip.
  if (result.saved && lastBudgets.has(code)) {
    updateTripBudget(code, lastBudgets.get(code));
  }

  refresh();
  if (activeCountry?.code === code) refreshOpenModal();
  const message = result.saved
    ? `Saved ${country.name} to My Trips.`
    : `Removed ${country.name} from My Trips.`;
  setStatus(message);
  showToast(message);
}

async function handleConvert(code) {
  const country = findCountry(code);
  if (!country) return;

  const amount = Number(document.querySelector('#budget-amount')?.value);
  const to = document.querySelector('#budget-target')?.value || 'USD';
  const from = getCurrencyCode(country);

  setPrefs({ baseCurrency: to });

  try {
    if (!(await isCurrencySupported(from))) {
      setConversionMessage(
        `${from} is not in Frankfurter/ECB. Try another destination or convert manually.`,
        { isError: true },
      );
      return;
    }

    const result = await convertCurrency(amount, from, to);
    renderConversionSuccess(result);

    const budgetEstimate = {
      amount: result.amount,
      from: result.from,
      to: result.to,
      converted: result.converted,
      date: result.date,
    };
    lastBudgets.set(code, budgetEstimate);

    if (isTripSaved(code)) {
      updateTripBudget(code, budgetEstimate);
    }
  } catch (error) {
    console.error(error);
    const message = error.message || 'Conversion failed.';
    setConversionMessage(message, { isError: true });
    showToast(message, { isError: true });
  }
}

function handleToggleTask(code, taskId, checked) {
  const checklist = getChecklist(code, defaultChecklist);
  checklist.tasks = checklist.tasks.map((task) =>
    task.id === taskId ? { ...task, done: checked } : task,
  );
  saveChecklist(code, checklist);
  if (activeCountry?.code === code) {
    activeCountry = findCountry(code);
    openDetailModal(activeCountry, checklist, {
      amount: Number(document.querySelector('#budget-amount')?.value) || 50,
      to: document.querySelector('#budget-target')?.value || 'USD',
      message: document.querySelector('#conversion-result')?.textContent,
    });
  }
}

function handleAddTask(code, label) {
  const checklist = getChecklist(code, defaultChecklist);
  const id = `custom-${Date.now()}`;
  checklist.tasks.push({ id, label, done: false });
  saveChecklist(code, checklist);
  activeCountry = findCountry(code);
  openDetailModal(activeCountry, checklist, {
    amount: Number(document.querySelector('#budget-amount')?.value) || 50,
    to: document.querySelector('#budget-target')?.value || 'USD',
  });
}

function bindEvents() {
  const search = document.querySelector('#search');
  const pills = document.querySelectorAll('.pill[data-region]');

  search?.addEventListener(
    'input',
    debounce((event) => {
      activeQuery = event.target.value;
      refresh();
    }, 300),
  );

  pills.forEach((pill) => {
    pill.addEventListener('click', () => {
      pills.forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      activeRegion = pill.dataset.region || 'all';
      refresh();
    });
  });

  document.addEventListener('click', (event) => {
    const target = event.target.closest('[data-action]');
    if (!target) return;

    const { action, code, amount, task } = target.dataset;

    if (action === 'open-detail' && code) {
      openCountry(code);
      return;
    }

    if (action === 'toggle-save' && code) {
      event.preventDefault();
      handleToggleSave(code);
      return;
    }

    if (action === 'close-modal') {
      closeDetailModal();
      activeCountry = null;
      return;
    }

    if (action === 'convert-currency' && code) {
      handleConvert(code);
      return;
    }

    if (action === 'preset-budget' && amount) {
      const input = document.querySelector('#budget-amount');
      if (input) input.value = amount;
      if (activeCountry) handleConvert(activeCountry.code);
      return;
    }

    if (action === 'toggle-task' && code && task) {
      handleToggleTask(code, task, target.checked);
    }
  });

  document.addEventListener('submit', (event) => {
    const form = event.target.closest('form[data-action="add-task"]');
    if (!form) return;
    event.preventDefault();
    const code = form.dataset.code;
    const input = form.querySelector('[name="customTask"]');
    const label = input?.value.trim();
    if (!code || !label) return;
    handleAddTask(code, label);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeDetailModal();
      activeCountry = null;
    }
  });
}

async function init() {
  bindEvents();

  try {
    setStatus('Loading countries…');
    allCountries = await getCountries();
    refresh();

    const params = new URLSearchParams(window.location.search);
    const deepLink = params.get('code');
    if (deepLink) openCountry(deepLink);
  } catch (error) {
    console.error(error);
    const message = 'Could not load countries. Check your connection and try again.';
    setStatus(message);
    showToast(message, { isError: true });
  }
}

init();
