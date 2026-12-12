import { getAllCars } from "./car-registry.js";
import {
  getCarSwapState,
  selectEngine,
  restoreOriginalEngine
} from "./engine-swap-controller.js";
import { createEngineAudioPreview } from "./engine-audio.js";
import {
  getEnginePerformance,
  getShopState,
  purchaseNextUpgrade
} from "./performance-shop.js";

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

export function mountEngineSwapMenu(
  container,
  initialCarId,
  onSelectionChanged = () => {}
) {
  if (!container) throw new Error("A menu container element is required.");
  if (!getCarSwapState(initialCarId)) {
    throw new Error(`Car not registered: ${initialCarId}`);
  }

  let carId = initialCarId;
  let soundPreview = null;

  async function stopSoundPreview() {
    if (!soundPreview) return;
    const preview = soundPreview;
    soundPreview = null;
    await preview.stop();
  }

  function render(message = "") {
    const state = getCarSwapState(carId);
    const selectedEngine = state.selectedEngine;
    const performance = getEnginePerformance(carId, selectedEngine.id);
    const shop = getShopState();
    const carOptions = getAllCars().map(car => `
      <option value="${escapeHTML(car.id)}"${car.id === carId ? " selected" : ""}>
        ${escapeHTML(car.name)}
      </option>
    `).join("");
    const engineOptions = state.options.map(engine => `
      <option value="${escapeHTML(engine.id)}"${engine.id === selectedEngine.id ? " selected" : ""}>
        ${escapeHTML(engine.name)}
      </option>
    `).join("");
    const nextUpgrade = performance.nextUpgrade;
    const maxRpm = performance.rpmLimit;

    container.innerHTML = `
      <section class="acs-panel">
        <h2>Engine swap garage</h2>
        <label for="acs-car-select">Choose car</label>
        <select id="acs-car-select">${carOptions}</select>

        <label for="acs-engine-select">Choose engine</label>
        <select id="acs-engine-select">${engineOptions}</select>

        <div class="acs-stats" aria-live="polite">
          <span>Power: <strong>${performance.horsepower} HP</strong></span>
          <span>Torque: <strong>${performance.torqueNm} Nm</strong></span>
          <span>Redline: <strong>${maxRpm} RPM</strong></span>
        </div>

        <div class="acs-actions">
          <button type="button" id="acs-restore">Restore stock engine</button>
        </div>

        <section class="acs-section" aria-labelledby="acs-sound-title">
          <h3 id="acs-sound-title">Engine sound preview</h3>
          <p class="acs-muted">Synthesized approximation based on the engine layout, not a real recording.</p>
          <label class="acs-range-label" for="acs-rpm">
            Throttle <output id="acs-rpm-output">${Math.min(900, maxRpm)} RPM</output>
          </label>
          <input id="acs-rpm" type="range" min="700" max="${maxRpm}" value="${Math.min(900, maxRpm)}">
          <button type="button" id="acs-sound">Start sound preview</button>
        </section>

        <section class="acs-section" aria-labelledby="acs-shop-title">
          <h3 id="acs-shop-title">Performance shop</h3>
          <p>Engine upgrade stage: <strong>${performance.stage}</strong> / 3</p>
          <p>Available demo credits: <strong>${shop.credits.toLocaleString()}</strong></p>
          <button type="button" id="acs-upgrade"${nextUpgrade ? "" : " disabled"}>
            ${nextUpgrade
              ? `Install Stage ${nextUpgrade.stage} engine package — ${nextUpgrade.cost.toLocaleString()} credits`
              : "Engine fully upgraded"}
          </button>
        </section>

        <p class="acs-message" role="status">${escapeHTML(message)}</p>
        <p class="acs-note">
          Browser prototype only: swaps, performance upgrades, and synthesized sound are not yet connected to NFSU2.
          Vehicle engine specifications are estimates pending verification against game files.
        </p>
      </section>
    `;

    container.querySelector("#acs-car-select").addEventListener("change", async event => {
      try {
        await stopSoundPreview();
        carId = event.target.value;
        render("Car selected.");
      } catch (error) {
        render(error.message);
      }
    });

    container.querySelector("#acs-engine-select").addEventListener("change", async event => {
      try {
        await stopSoundPreview();
        selectEngine(carId, event.target.value);
        render("Engine swap selected.");
        onSelectionChanged(getCarSwapState(carId).selectedEngine);
      } catch (error) {
        render(error.message);
      }
    });

    container.querySelector("#acs-restore").addEventListener("click", async () => {
      try {
        await stopSoundPreview();
        restoreOriginalEngine(carId);
        render("Stock engine restored.");
        onSelectionChanged(getCarSwapState(carId).selectedEngine);
      } catch (error) {
        render(error.message);
      }
    });

    const rpmSlider = container.querySelector("#acs-rpm");
    const rpmOutput = container.querySelector("#acs-rpm-output");
    rpmSlider.addEventListener("input", () => {
      const rpm = Number(rpmSlider.value);
      rpmOutput.value = `${rpm} RPM`;
      rpmOutput.textContent = `${rpm} RPM`;
      soundPreview?.setRpm(rpm);
    });

    container.querySelector("#acs-sound").addEventListener("click", async event => {
      const button = event.currentTarget;
      try {
        if (soundPreview) {
          await stopSoundPreview();
          button.textContent = "Start sound preview";
          container.querySelector(".acs-message").textContent = "Sound preview stopped.";
          return;
        }

        soundPreview = createEngineAudioPreview(selectedEngine);
        await soundPreview.start();
        soundPreview.setRpm(Number(rpmSlider.value));
        button.textContent = "Stop sound preview";
        container.querySelector(".acs-message").textContent = "Sound preview playing.";
      } catch (error) {
        await stopSoundPreview();
        container.querySelector(".acs-message").textContent = error.message;
      }
    });

    container.querySelector("#acs-upgrade").addEventListener("click", async () => {
      try {
        await stopSoundPreview();
        purchaseNextUpgrade(carId, selectedEngine.id);
        render("Engine package installed.");
      } catch (error) {
        render(error.message);
      }
    });
  }

  render();

  return () => {
    void stopSoundPreview();
    container.replaceChildren();
  };
}
