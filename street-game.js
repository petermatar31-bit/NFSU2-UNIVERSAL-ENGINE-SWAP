import { getAllEngines, getEngine } from "./engine-catalog.js";
import { getAllCars, getCar } from "./car-registry.js";
import {
  getSelectedEngine,
  selectEngine,
  restoreOriginalEngine
} from "./engine-swap-controller.js";
import {
  getEnginePerformance,
  getShopState,
  purchaseNextUpgrade
} from "./performance-shop.js";
import { createEngineAudioPreview } from "./engine-audio.js";
import { createStreetRenderer } from "./street-game-3d.js";

const DEFAULT_CAR_ID = "NISSAN_350Z";
const GRID = 420;
const ROAD_WIDTH = 154;
const WORLD_WIDTH = 4200;
const WORLD_HEIGHT = 3360;
const PAINTS = [
  { name: "Midnight blue", color: "#1778cb" },
  { name: "Signal red", color: "#e13d44" },
  { name: "Pearl white", color: "#e8e8df" },
  { name: "Violet", color: "#9b5de5" },
  { name: "Lime", color: "#a9cf38" }
];
const QUALITY = ["Performance", "Balanced", "Cinematic"];
const SOUND = {
  2: "Rotary",
  4: "Inline-4",
  6: "V6 / Inline-6",
  8: "V8"
};
const SETTINGS_KEY = "midnight-beirut-settings:v1";

const canvas = document.querySelector("#city");
const speedElement = document.querySelector("#speed");
const carNameElement = document.querySelector("#car-name");
const powerMeter = document.querySelector("#power-meter");
const engineLabel = document.querySelector("#engine-label");
const creditsElement = document.querySelector("#credits");
const shopPanel = document.querySelector("#shop-panel");
const panelContent = document.querySelector("#panel-content");
const panelTitle = document.querySelector("#panel-title");
const panelEyebrow = document.querySelector("#panel-eyebrow");
const panelStatus = document.querySelector("#panel-status");
const toast = document.querySelector("#toast");
const loadingScreen = document.querySelector("#loading-screen");

let selectedCarId = DEFAULT_CAR_ID;
let settings = readSettings();
let activePanel = "";
let cameraMode = "chase";
let currentGear = 1;
let lastSkidSound = 0;
let lastBrakeSound = 0;
let soundPreview = null;
let lastFrame = 0;
let simulationAccumulator = 0;
let toastTimer;
const held = new Set();
const player = { x: 2130, y: 1680, angle: -Math.PI / 2, speed: 0 };
const traffic = createTraffic();
const streetRenderer = createStreetRenderer(canvas, traffic);

function readSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}");
    selectedCarId = getCar(saved.carId) ? saved.carId : DEFAULT_CAR_ID;
    return {
      night: saved.night === true,
      traffic: saved.traffic !== false,
      paint: PAINTS.some(({ color }) => color === saved.paint)
        ? saved.paint
        : PAINTS[0].color,
      quality: QUALITY.includes(saved.quality) ? saved.quality : "Balanced"
    };
  } catch {
    return { night: false, traffic: true, paint: PAINTS[0].color, quality: "Balanced" };
  }
}

function saveSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...settings, carId: selectedCarId }));
  } catch {
    showToast("Settings could not be saved in this browser.");
  }
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 2300);
}

function currentEngine() {
  return getSelectedEngine(selectedCarId) || getEngine(getCar(selectedCarId).originalEngineId);
}

function engineType(engine) {
  return SOUND[engine.sound.cylinders] || "Engine";
}

function updateHud() {
  const engine = currentEngine();
  const performance = getEnginePerformance(selectedCarId, engine.id);
  speedElement.textContent = String(Math.round(Math.abs(player.speed) * 0.52)).padStart(3, "0");
  carNameElement.textContent = getCar(selectedCarId).name;
  engineLabel.textContent = `${engineType(engine)} · ${performance.rpmLimit.toLocaleString()} RPM`;
  powerMeter.style.width = `${Math.min(100, 24 + performance.horsepower / 8)}%`;
  creditsElement.textContent = getShopState().credits.toLocaleString();
}

function createTraffic() {
  return Array.from({ length: 14 }, (_, index) => {
    const horizontal = index % 2 === 0;
    const roadIndex = 1 + ((index * 3) % 7);
    const laneOffset = index % 4 < 2 ? -28 : 28;
    return {
      x: horizontal ? 260 + ((index * 293) % (WORLD_WIDTH - 520)) : roadIndex * GRID + laneOffset,
      y: horizontal ? roadIndex * GRID + laneOffset : 260 + ((index * 293) % (WORLD_HEIGHT - 520)),
      angle: horizontal ? (index % 4 < 2 ? 0 : Math.PI) : (index % 4 < 2 ? Math.PI / 2 : -Math.PI / 2),
      horizontal,
      speed: 72 + (index * 17) % 74,
      color: ["#e6e1d3", "#50b6ad", "#d05e50", "#d6ad4d", "#8d9ab4"][index % 5]
    };
  });
}

function resizeCanvas() {
  streetRenderer.resize(canvas.clientWidth, canvas.clientHeight, settings.quality);
}

function onRoad(x, y) {
  const dx = Math.abs(x - Math.round(x / GRID) * GRID);
  const dy = Math.abs(y - Math.round(y / GRID) * GRID);
  return Math.min(dx, dy) < ROAD_WIDTH * 0.52;
}

function update(delta) {
  const dt = Math.min(delta, 0.04);
  const engine = currentEngine();
  const output = getEnginePerformance(selectedCarId, engine.id);
  const maxSpeed = 145 + output.horsepower * 0.31;
  const previousSpeed = Math.abs(player.speed);
  const accelerating = held.has("accelerate");
  const braking = held.has("brake");
  const steering = Number(held.has("right")) - Number(held.has("left"));

  if (accelerating) player.speed += (maxSpeed / 3.4) * dt;
  if (braking) player.speed -= (maxSpeed / 2.2) * dt;
  if (!accelerating && !braking) player.speed *= Math.pow(0.984, dt * 60);
  player.speed = Math.max(-65, Math.min(maxSpeed, player.speed));
  const ratio = Math.abs(player.speed) / Math.max(1, maxSpeed);
  const nextGear = player.speed < -2 ? -1 : Math.min(6, Math.max(1, Math.floor(ratio * 6) + 1));
  if (nextGear !== currentGear) { if (soundPreview && nextGear > 0 && currentGear > 0) soundPreview.playEffect("shift", 0.9); currentGear = nextGear; }
  if (soundPreview && braking && previousSpeed > 35 && Math.abs(player.speed) < previousSpeed - 1.5 && performance.now() - lastBrakeSound > 550) { soundPreview.playEffect("brake", 0.45); lastBrakeSound = performance.now(); }
  player.angle += steering * (0.8 + Math.min(Math.abs(player.speed) / 100, 1.15)) * dt * Math.sign(player.speed || 1);
  const nextX = player.x + Math.cos(player.angle) * player.speed * dt;
  const nextY = player.y + Math.sin(player.angle) * player.speed * dt;
  if (onRoad(nextX, nextY)) {
    player.x = Math.max(34, Math.min(WORLD_WIDTH - 34, nextX));
    player.y = Math.max(34, Math.min(WORLD_HEIGHT - 34, nextY));
  } else {
    player.speed *= 0.91;
  }

  if (settings.traffic) {
    for (const car of traffic) {
      if (car.horizontal) {
        car.x += Math.cos(car.angle) * car.speed * dt;
        if (car.x > WORLD_WIDTH + 40) car.x = -40;
        if (car.x < -40) car.x = WORLD_WIDTH + 40;
      } else {
        car.y += Math.sin(car.angle) * car.speed * dt;
        if (car.y > WORLD_HEIGHT + 40) car.y = -40;
        if (car.y < -40) car.y = WORLD_HEIGHT + 40;
      }
    }
  }
}

function frame(time) {
  if (lastFrame) {
    simulationAccumulator += Math.min((time - lastFrame) / 1000, 0.25);
    while (simulationAccumulator >= 1 / 60) {
      update(1 / 60);
      simulationAccumulator -= 1 / 60;
    }
  }
  lastFrame = time;
  streetRenderer.render({
    player,
    night: settings.night,
    paint: settings.paint,
    trafficEnabled: settings.traffic
  });
  updateHud();
  if (soundPreview) {
    const engine = currentEngine();
    const rpm = 850 + Math.min(Math.abs(player.speed) * (currentGear < 0 ? 19 : 24 / Math.max(1, currentGear)), engine.rpmLimit - 850);
    soundPreview.setRpm(rpm, held.has("accelerate") ? 1 : 0.18);
    const now = performance.now();
    if ((held.has("left") || held.has("right")) && Math.abs(player.speed) > 85 && now - lastSkidSound > 850) { soundPreview.playEffect("skid", Math.min(1, Math.abs(player.speed) / 180)); lastSkidSound = now; }
  }
  requestAnimationFrame(frame);
}

function openPanel(type) {
  activePanel = type;
  shopPanel.hidden = false;
  panelStatus.textContent = "";
  panelEyebrow.textContent = type === "performance" ? "TUNE YOUR BUILD" : "PERSONALIZE";
  panelTitle.textContent = type === "performance" ? "Performance shop" : type === "graphics" ? "Graphics shop" : "Body shop";
  renderPanel();
}

function renderPanel() {
  if (activePanel === "performance") renderPerformancePanel();
  if (activePanel === "graphics") renderGraphicsPanel();
  if (activePanel === "body") renderBodyPanel();
}

function renderPerformancePanel() {
  const engine = currentEngine();
  const stats = getEnginePerformance(selectedCarId, engine.id);
  const cars = getAllCars().map(car => `
    <option value="${car.id}"${car.id === selectedCarId ? " selected" : ""}>${car.name}</option>`).join("");
  const engines = getAllEngines().map(item => `
    <option value="${item.id}"${item.id === engine.id ? " selected" : ""}>
      ${engineType(item)} · ${item.horsepower} HP
    </option>`).join("");
  panelContent.innerHTML = `
    <label class="field-label" for="car-select">YOUR CAR · ${getAllCars().length} AVAILABLE</label>
    <select class="game-select" id="car-select">${cars}</select>
    <label class="field-label" for="engine-select">ENGINE SWAP</label>
    <select class="game-select" id="engine-select">${engines}</select>
    <div class="stat-grid">
      <div><small>POWER</small><strong>${stats.horsepower}<em> HP</em></strong></div>
      <div><small>TORQUE</small><strong>${stats.torqueNm}<em> Nm</em></strong></div>
      <div><small>REDLINE</small><strong>${stats.rpmLimit.toLocaleString()}<em> RPM</em></strong></div>
    </div>
    <div class="upgrade-card">
      <div><small>ENGINE PACKAGE · STAGE ${stats.stage}/3</small><p>${stats.nextUpgrade ? `Stage ${stats.nextUpgrade.stage} ECU & intake tune` : "Engine fully upgraded"}</p></div>
      <button class="accent-button" id="upgrade-engine"${stats.nextUpgrade ? "" : " disabled"}>${stats.nextUpgrade ? `INSTALL · ${stats.nextUpgrade.cost.toLocaleString()} CR` : "MAXED"}</button>
    </div>
    <button class="quiet-button" id="restore-engine">RESTORE ORIGINAL ENGINE</button>
    <p class="fine-print">This prototype pairs the existing roster and engine data with original procedural 3D car meshes, not game models or textures. Swaps and upgrades are saved per car in this browser.</p>
  `;
  panelContent.querySelector("#car-select").addEventListener("change", event => {
    selectedCarId = event.target.value;
    saveSettings();
    panelStatus.textContent = `${getCar(selectedCarId).name} selected.`;
    renderPerformancePanel();
    updateHud();
  });
  panelContent.querySelector("#engine-select").addEventListener("change", event => {
    try {
      selectEngine(selectedCarId, event.target.value);
      panelStatus.textContent = "Engine swap installed.";
      renderPerformancePanel();
      updateHud();
    } catch (error) {
      panelStatus.textContent = error.message;
    }
  });
  panelContent.querySelector("#upgrade-engine").addEventListener("click", () => {
    try {
      purchaseNextUpgrade(selectedCarId, currentEngine().id);
      panelStatus.textContent = "Performance package installed.";
      renderPerformancePanel();
      updateHud();
    } catch (error) {
      panelStatus.textContent = error.message;
    }
  });
  panelContent.querySelector("#restore-engine").addEventListener("click", () => {
    try {
      restoreOriginalEngine(selectedCarId);
      panelStatus.textContent = "Original engine restored.";
      renderPerformancePanel();
      updateHud();
    } catch (error) {
      panelStatus.textContent = error.message;
    }
  });
}

function renderGraphicsPanel() {
  panelContent.innerHTML = `
    <p class="panel-intro">Choose the visual quality for your device. Every setting is free; Cinematic uses a sharper canvas.</p>
    <div class="choice-list">${QUALITY.map((quality, index) => `
      <button class="choice-button${settings.quality === quality ? " selected" : ""}" type="button" data-quality="${quality}">
        <span><strong>${quality}</strong><small>${["Lower resolution for smoother play", "Recommended for most devices", "Sharper canvas rendering"][index]}</small></span>
        <b>${settings.quality === quality ? "✓" : "›"}</b>
      </button>`).join("")}</div>
    <p class="fine-print">The city and car use original procedural 3D artwork, so no paid graphics pack is required.</p>
  `;
  panelContent.querySelectorAll("[data-quality]").forEach(button => button.addEventListener("click", () => {
    settings.quality = button.dataset.quality;
    saveSettings();
    resizeCanvas();
    renderGraphicsPanel();
    panelStatus.textContent = `${settings.quality} graphics selected.`;
  }));
}

function renderBodyPanel() {
  panelContent.innerHTML = `
    <p class="panel-intro">Choose a finish for your Street Coupé.</p>
    <div class="paint-grid">${PAINTS.map(paint => `
      <button class="paint-swatch${settings.paint === paint.color ? " selected" : ""}" type="button" data-paint="${paint.color}" aria-label="${paint.name}" title="${paint.name}" style="--paint:${paint.color}"></button>`).join("")}</div>
    <p class="paint-name">${PAINTS.find(paint => paint.color === settings.paint)?.name || "Custom finish"}</p>
    <div class="upgrade-card body-card"><div><small>BODY STYLE</small><p>${getCar(selectedCarId).name} · Original street kit</p></div><span class="installed-tag">INSTALLED</span></div>
    <p class="fine-print">Custom body kits, decals, and additional cars can be added as original assets when the game grows.</p>
  `;
  panelContent.querySelectorAll("[data-paint]").forEach(button => button.addEventListener("click", () => {
    settings.paint = button.dataset.paint;
    saveSettings();
    renderBodyPanel();
  }));
}

function setNight(value) {
  settings.night = value;
  document.querySelector("#time-toggle").textContent = value ? "☾ NIGHT" : "☀ DAY";
  saveSettings();
}

function setTraffic(value) {
  settings.traffic = value;
  document.querySelector("#traffic-toggle").textContent = value ? "TRAFFIC ON" : "TRAFFIC OFF";
  saveSettings();
}

document.querySelector("#time-toggle").addEventListener("click", () => setNight(!settings.night));
document.querySelector("#traffic-toggle").addEventListener("click", () => setTraffic(!settings.traffic));
document.querySelector("#map-toggle").addEventListener("click", () => {
  const map = document.querySelector("#regional-map");
  map.hidden = !map.hidden;
});
document.querySelector("#camera-toggle").addEventListener("click", () => {
  cameraMode = cameraMode === "chase" ? "hood" : "chase";
  streetRenderer.setCameraMode(cameraMode);
  document.querySelector("#camera-toggle").textContent = cameraMode === "chase" ? "CHASE CAM" : "HOOD CAM";
  showToast(cameraMode === "chase" ? "Chase camera" : "Hood camera");
});
document.querySelectorAll("[data-panel]").forEach(button => button.addEventListener("click", () => openPanel(button.dataset.panel)));
document.querySelector("#close-panel").addEventListener("click", () => {
  shopPanel.hidden = true;
  activePanel = "";
});
document.querySelector("#sound-toggle").addEventListener("click", async event => {
  try {
    if (soundPreview) {
      await soundPreview.stop();
      soundPreview = null;
      event.currentTarget.textContent = "♫";
      event.currentTarget.setAttribute("aria-label", "Start engine sound");
      return;
    }
    soundPreview = createEngineAudioPreview(currentEngine());
    await soundPreview.start();
    event.currentTarget.textContent = "■";
    event.currentTarget.setAttribute("aria-label", "Stop engine sound");
    showToast("Engine, gear shifts and driving effects on.");
  } catch (error) {
    soundPreview = null;
    showToast(error.message);
  }
});

const keyMap = {
  ArrowUp: "accelerate", KeyW: "accelerate",
  ArrowDown: "brake", KeyS: "brake", Space: "brake",
  ArrowLeft: "left", KeyA: "left",
  ArrowRight: "right", KeyD: "right"
};
window.addEventListener("keydown", event => {
  if (event.code === "KeyC") {
    cameraMode = cameraMode === "chase" ? "hood" : "chase";
    streetRenderer.setCameraMode(cameraMode);
    document.querySelector("#camera-toggle").textContent = cameraMode === "chase" ? "CHASE CAM" : "HOOD CAM";
  }
  const action = keyMap[event.code];
  if (action) {
    event.preventDefault();
    held.add(action);
  }
  if (event.code === "Escape" && !shopPanel.hidden) {
    shopPanel.hidden = true;
    activePanel = "";
  }
});
window.addEventListener("keyup", event => {
  const action = keyMap[event.code];
  if (action) held.delete(action);
});
window.addEventListener("blur", () => held.clear());
document.querySelectorAll("[data-control]").forEach(button => {
  const action = button.dataset.control;
  const release = event => {
    event.preventDefault();
    held.delete(action);
  };
  button.addEventListener("pointerdown", event => {
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    held.add(action);
  });
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", release);
});

setNight(settings.night);
setTraffic(settings.traffic);
window.addEventListener("resize", resizeCanvas);
resizeCanvas();
updateHud();
requestAnimationFrame(frame);
window.setTimeout(() => {
  loadingScreen.classList.add("is-done");
  loadingScreen.setAttribute("aria-hidden", "true");
}, 1800);
