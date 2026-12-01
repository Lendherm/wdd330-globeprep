import { getSavedTrips, removeSavedTrip } from './modules/storage.mjs';
import { renderSavedTrips } from './modules/ui.mjs';

function refresh() {
  renderSavedTrips(getSavedTrips());
}

function init() {
  refresh();

  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-action="remove-trip"]');
    if (!button) return;
    removeSavedTrip(button.dataset.code);
    refresh();
  });
}

init();
