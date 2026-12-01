const KEYS = {
  trips: 'globePrep_savedTrips',
  checklists: 'globePrep_checklists',
  prefs: 'globePrep_userPrefs',
};

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function getSavedTrips() {
  const trips = readJson(KEYS.trips, []);
  return Array.isArray(trips) ? trips : [];
}

export function isTripSaved(code) {
  return getSavedTrips().some((trip) => trip.code === code);
}

export function toggleSavedTrip(trip) {
  const trips = getSavedTrips();
  const index = trips.findIndex((item) => item.code === trip.code);

  if (index >= 0) {
    trips.splice(index, 1);
    writeJson(KEYS.trips, trips);
    return { saved: false, trips };
  }

  trips.push({
    code: trip.code,
    name: trip.name,
    flag: trip.flag,
    region: trip.region,
    capital: trip.capital,
    currencyCode: trip.currencyCode,
    notes: trip.notes || '',
    budgetEstimate: trip.budgetEstimate || null,
    savedAt: new Date().toISOString(),
  });
  writeJson(KEYS.trips, trips);
  return { saved: true, trips };
}

export function updateTripBudget(code, budgetEstimate) {
  const trips = getSavedTrips();
  const trip = trips.find((item) => item.code === code);
  if (!trip) return getSavedTrips();
  trip.budgetEstimate = budgetEstimate;
  writeJson(KEYS.trips, trips);
  return trips;
}

export function removeSavedTrip(code) {
  const trips = getSavedTrips().filter((trip) => trip.code !== code);
  writeJson(KEYS.trips, trips);
  return trips;
}

export function getChecklist(code, defaultChecklist) {
  const all = readJson(KEYS.checklists, {});
  if (all[code]) return all[code];

  return {
    title: defaultChecklist.title,
    disclaimer: defaultChecklist.disclaimer,
    tasks: defaultChecklist.tasks.map((task) => ({ ...task })),
  };
}

export function saveChecklist(code, checklist) {
  const all = readJson(KEYS.checklists, {});
  all[code] = checklist;
  writeJson(KEYS.checklists, all);
  return checklist;
}

export function getPrefs() {
  return readJson(KEYS.prefs, { baseCurrency: 'USD' });
}

export function setPrefs(prefs) {
  const next = { ...getPrefs(), ...prefs };
  writeJson(KEYS.prefs, next);
  return next;
}
