// ALL CARS ENGINE SWAP — browser menu

import {
  getCarSwapState,
  selectEngine,
  restoreOriginalEngine
} from "./engine-swap-controller.js";

export function mountEngineSwapMenu(
  container,
  carId,
  onSelectionChanged = () => {}
) {
  if (!container) {
    throw new Error("A menu container element is required.");
  }

  function render(message = "") {
    const state = getCarSwapState(carId);

    if (!state) {
      container.textContent = `Car not registered: ${carId}`;
      return;
    }

    const options = state.options.map(engine => {
      const selected =
        engine.id === state.selectedEngine?.id ? " selected" : "";

      return `
        <option value="${engine.id}"${selected}>
          ${engine.name} — ${engine.horsepower} HP / ${engine.torqueNm} Nm
        </option>
      `;
    }).join("");

    container.innerHTML = `
      <section class="acs-panel">
        <h2>ALL CARS ENGINE SWAP</h2>

        <p class="acs-car">${state.car.name}</p>

        <label for="acs-engine-select">Choose engine</label>

        <select id="acs-engine-select">
          ${options}
        </select>

        <div class="acs-stats" aria-live="polite">
          <span>
            Power:
            <strong>${state.selectedEngine?.horsepower ?? "—"} HP</strong>
          </span>

          <span>
            Torque:
            <strong>${state.selectedEngine?.torqueNm ?? "—"} Nm</strong>
          </span>
        </div>

        <button type="button" id="acs-restore">
          Restore original engine
        </button>

        <p class="acs-message" role="status">${message}</p>

        <p class="acs-note">
          Prototype menu. Game performance is not changed until
          a game adapter is connected.
        </p>
      </section>
    `;

    container
      .querySelector("#acs-engine-select")
      .addEventListener("change", event => {
        try {
          selectEngine(carId, event.target.value);
          render("Engine selection saved.");

          onSelectionChanged(
            getCarSwapState(carId).selectedEngine
          );
        } catch (error) {
          render(error.message);
        }
      });

    container
      .querySelector("#acs-restore")
      .addEventListener("click", () => {
        try {
          restoreOriginalEngine(carId);
          render("Original engine restored.");

          onSelectionChanged(
            getCarSwapState(carId).selectedEngine
          );
        } catch (error) {
          render(error.message);
        }
      });
  }

  render();

  return () => {
    container.replaceChildren();
  };
}
