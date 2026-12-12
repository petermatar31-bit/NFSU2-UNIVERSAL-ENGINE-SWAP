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
const context = canvas.getContext("2d");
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
let soundPreview = null;
let lastFrame = 0;
let toastTimer;
const held = new Set();
const player = { x: 2180, y: 1700, angle: -Math.PI / 2, speed: 0 };
const traffic = createTraffic();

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
  const ratio = window.devicePixelRatio || 1;
  const quality = settings.quality === "Performance" ? 0.72 : settings.quality === "Cinematic" ? 1.4 : 1;
  const scale = Math.min(2, ratio * quality);
  canvas.width = Math.round(canvas.clientWidth * scale);
  canvas.height = Math.round(canvas.clientHeight * scale);
  context.setTransform(scale, 0, 0, scale, 0, 0);
}

function roundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
}

function visibleRange(center, span, step, padding = 2) {
  return [
    Math.max(0, Math.floor((center - span / 2) / step) - padding),
    Math.min(Math.ceil((WORLD_WIDTH + WORLD_HEIGHT) / step), Math.ceil((center + span / 2) / step) + padding)
  ];
}

function drawCity(viewWidth, viewHeight) {
  const night = settings.night;
  const land = night ? "#242b2a" : "#c8b99a";
  context.fillStyle = land;
  context.fillRect(-player.x, -player.y, WORLD_WIDTH, WORLD_HEIGHT);

  context.fillStyle = night ? "#101c27" : "#618b9a";
  context.fillRect(-player.x, -player.y, 315, WORLD_HEIGHT);
  context.fillStyle = night ? "#273746" : "#85a7a5";
  for (let y = -player.y; y < WORLD_HEIGHT - player.y; y += 84) {
    context.globalAlpha = 0.23;
    context.fillRect(-player.x, y + Math.sin(y / 54) * 12, 300, 2);
  }
  context.globalAlpha = 1;

  const [firstX, lastX] = visibleRange(player.x, viewWidth, GRID);
  const [firstY, lastY] = visibleRange(player.y, viewHeight, GRID);
  const buildingColors = night
    ? ["#343b3c", "#41413b", "#343b45", "#45403a"]
    : ["#b5a589", "#c5b69a", "#aa9d85", "#c1ad8e"];

  for (let gx = Math.max(0, firstX); gx < Math.min(10, lastX); gx++) {
    for (let gy = Math.max(0, firstY); gy < Math.min(9, lastY); gy++) {
      const x = gx * GRID + ROAD_WIDTH / 2 + 20;
      const y = gy * GRID + ROAD_WIDTH / 2 + 20;
      const width = GRID - ROAD_WIDTH - 40;
      const height = GRID - ROAD_WIDTH - 40;
      context.fillStyle = night ? "#756d58" : "#91846d";
      context.fillRect(x - player.x, y - player.y, width, height);
      context.fillStyle = buildingColors[(gx * 3 + gy * 5) % buildingColors.length];
      roundedRect(context, x + 12 - player.x, y + 10 - player.y, width - 24, height - 24, 5);
      context.fill();
      context.fillStyle = night ? "#ba9b57" : "#d4c6a9";
      const bx = x + 34 + ((gx * 29 + gy * 13) % 60);
      const by = y + 26 + ((gx * 7 + gy * 31) % 52);
      context.fillRect(bx - player.x, by - player.y, width * 0.42, height * 0.38);
      if (night) {
        context.fillStyle = "rgba(255,196,93,.7)";
        for (let wx = 0; wx < 3; wx++) {
          for (let wy = 0; wy < 2; wy++) {
            context.fillRect(bx + 8 + wx * 21 - player.x, by + 7 + wy * 20 - player.y, 5, 5);
          }
        }
      }
    }
  }

  context.fillStyle = night ? "#272d30" : "#686866";
  for (let gx = Math.max(0, firstX); gx <= Math.min(10, lastX); gx++) {
    const x = gx * GRID;
    context.fillRect(x - ROAD_WIDTH / 2 - player.x, -player.y, ROAD_WIDTH, WORLD_HEIGHT);
  }
  for (let gy = Math.max(0, firstY); gy <= Math.min(9, lastY); gy++) {
    const y = gy * GRID;
    context.fillRect(-player.x, y - ROAD_WIDTH / 2 - player.y, WORLD_WIDTH, ROAD_WIDTH);
  }

  context.fillStyle = night ? "rgba(208,190,126,.38)" : "rgba(244,224,174,.7)";
  const lineStartX = Math.max(0, firstX) * GRID;
  const lineEndX = Math.min(10, lastX) * GRID;
  for (let gy = Math.max(0, firstY); gy <= Math.min(9, lastY); gy++) {
    const y = gy * GRID;
    for (let x = lineStartX; x < lineEndX; x += 68) {
      context.fillRect(x - player.x, y - player.y - 2, 34, 3);
    }
  }
  const lineStartY = Math.max(0, firstY) * GRID;
  const lineEndY = Math.min(9, lastY) * GRID;
  for (let gx = Math.max(0, firstX); gx <= Math.min(10, lastX); gx++) {
    const x = gx * GRID;
    for (let y = lineStartY; y < lineEndY; y += 68) {
      context.fillRect(x - player.x - 2, y - player.y, 3, 34);
    }
  }

  context.fillStyle = night ? "#f2bd66" : "#f2e4c4";
  context.font = "700 13px system-ui, sans-serif";
  for (const [label, x, y] of [["BEIRUT COAST", 660, 342], ["HAMRA", 1700, 810], ["OLD PORT", 850, 2100]]) {
    context.fillText(label, x - player.x, y - player.y);
  }
  context.fillStyle = night ? "#8b9b9d" : "#efe3ce";
  context.font = "11px system-ui, sans-serif";
  context.fillText("CORNICHE ROAD", 400 - player.x, 1700 - player.y);
  context.fillText("PERFORMANCE · GRAPHICS · BODY", 2140 - player.x, 840 - player.y);

  for (const shop of [[2180, 840, "#e29c48"], [2350, 840, "#7caeff"], [2520, 840, "#e77882"]]) {
    context.fillStyle = shop[2];
    context.beginPath();
    context.arc(shop[0] - player.x, shop[1] - player.y, 8, 0, Math.PI * 2);
    context.fill();
  }
  if (settings.traffic) traffic.forEach(drawTrafficCar);
  drawPlayerCar();
}

function drawCar(x, y, angle, color, isPlayer = false) {
  context.save();
  context.translate(x - player.x, y - player.y);
  context.rotate(angle);
  if (isPlayer && settings.night) {
    const light = context.createRadialGradient(28, 0, 2, 110, 0, 130);
    light.addColorStop(0, "rgba(255,239,178,.26)");
    light.addColorStop(1, "rgba(255,239,178,0)");
    context.fillStyle = light;
    context.beginPath();
    context.moveTo(12, -14);
    context.lineTo(140, -76);
    context.lineTo(140, 76);
    context.lineTo(12, 14);
    context.fill();
  }
  context.fillStyle = "rgba(0,0,0,.4)";
  roundedRect(context, -21, -11, 48, 25, 7);
  context.fill();
  context.fillStyle = "#15191d";
  for (const wheelX of [-13, 14]) {
    context.fillRect(wheelX - 4, -15, 9, 4);
    context.fillRect(wheelX - 4, 12, 9, 4);
  }
  context.fillStyle = color;
  roundedRect(context, -24, -10, 48, 20, 7);
  context.fill();
  context.fillStyle = isPlayer ? "rgba(7,20,30,.82)" : "rgba(15,26,34,.76)";
  roundedRect(context, -10, -7, 18, 14, 4);
  context.fill();
  context.fillStyle = "#d6e8ed";
  context.fillRect(15, -7, 4, 4);
  context.fillRect(15, 3, 4, 4);
  context.fillStyle = "#f14d4d";
  context.fillRect(-21, -7, 3, 4);
  context.fillRect(-21, 3, 3, 4);
  if (isPlayer) {
    context.fillStyle = "#d9efff";
    context.fillRect(22, -4, 2, 8);
  }
  context.restore();
}

function drawTrafficCar(car) {
  drawCar(car.x, car.y, car.angle, car.color);
}

function drawPlayerCar() {
  drawCar(player.x, player.y, player.angle, settings.paint, true);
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
  const accelerating = held.has("accelerate");
  const braking = held.has("brake");
  const steering = Number(held.has("right")) - Number(held.has("left"));

  if (accelerating) player.speed += (maxSpeed / 3.4) * dt;
  if (braking) player.speed -= (maxSpeed / 2.2) * dt;
  if (!accelerating && !braking) player.speed *= Math.pow(0.984, dt * 60);
  player.speed = Math.max(-65, Math.min(maxSpeed, player.speed));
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
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const scale = canvas.width / width || 1;
  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.clearRect(0, 0, width, height);
  context.save();
  context.translate(width / 2, height / 2);
  drawCity(width, height);
  context.restore();
  if (lastFrame) update((time - lastFrame) / 1000);
  lastFrame = time;
  updateHud();
  if (soundPreview) soundPreview.setRpm(900 + Math.min(Math.abs(player.speed) * 16, 5800));
  requestAnimationFrame(frame);
  window.setTimeout(() => {
    loadingScreen.classList.add("is-done");
    loadingScreen.setAttribute("aria-hidden", "true");
  }, 1800);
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
    <p class="fine-print">This prototype uses the existing roster and engine data with original generic car artwork, not game models or textures. Swaps and upgrades are saved per car in this browser.</p>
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
    <p class="panel-intro">Choose the visual quality for your device. Higher quality uses more graphics power.</p>
    <div class="choice-list">${QUALITY.map((quality, index) => `
      <button class="choice-button${settings.quality === quality ? " selected" : ""}" type="button" data-quality="${quality}">
        <span><strong>${quality}</strong><small>${["Longer battery life", "Recommended for most devices", "Sharper canvas rendering"][index]}</small></span>
        <b>${settings.quality === quality ? "✓" : "›"}</b>
      </button>`).join("")}</div>
    <p class="fine-print">This lightweight 2D prototype scales to your screen; a 3D game engine and art assets would be needed for production-grade realistic 3D graphics.</p>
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
    showToast("Synthetic engine audio on.");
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
