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

  const sea = context.createLinearGradient(-player.x, 0, 315 - player.x, 0);
  sea.addColorStop(0, night ? "#081a2b" : "#376e83");
  sea.addColorStop(1, night ? "#15364a" : "#83a9a7");
  context.fillStyle = sea;
  context.fillRect(-player.x, -player.y, 315, WORLD_HEIGHT);
  context.fillStyle = night ? "rgba(98,185,203,.22)" : "rgba(210,235,219,.28)";
  for (let y = -player.y; y < WORLD_HEIGHT - player.y; y += 84) {
    context.fillRect(-player.x, y + Math.sin(y / 54) * 12, 300, 2);
  }

  const [firstX, lastX] = visibleRange(player.x, viewWidth, GRID);
  const [firstY, lastY] = visibleRange(player.y, viewHeight, GRID);
  const buildingColors = night
    ? ["#29343c", "#35363a", "#2c3742", "#3b3634"]
    : ["#b5a589", "#c5b69a", "#aa9d85", "#c1ad8e"];

  for (let gx = Math.max(0, firstX); gx < Math.min(10, lastX); gx++) {
    for (let gy = Math.max(0, firstY); gy < Math.min(9, lastY); gy++) {
      const x = gx * GRID + ROAD_WIDTH / 2 + 20;
      const y = gy * GRID + ROAD_WIDTH / 2 + 20;
      const width = GRID - ROAD_WIDTH - 40;
      const height = GRID - ROAD_WIDTH - 40;
      const screenX = x - player.x;
      const screenY = y - player.y;
      context.fillStyle = night ? "#131b20" : "#776e60";
      roundedRect(context, screenX - 3, screenY + 5, width + 6, height + 6, 8);
      context.fill();
      context.fillStyle = night ? "#3d4241" : "#91846d";
      roundedRect(context, screenX, screenY, width, height, 7);
      context.fill();
      context.fillStyle = buildingColors[(gx * 3 + gy * 5) % buildingColors.length];
      roundedRect(context, screenX + 10, screenY + 9, width - 20, height - 21, 5);
      context.fill();
      context.fillStyle = night ? "rgba(12,21,26,.42)" : "rgba(79,70,58,.12)";
      context.fillRect(screenX + 16, screenY + 15, width - 32, 2);
      const roofX = screenX + 28 + ((gx * 29 + gy * 13) % 45);
      const roofY = screenY + 25 + ((gx * 7 + gy * 31) % 38);
      context.fillStyle = night ? "#59605d" : "#d4c6a9";
      context.fillRect(roofX, roofY, width * 0.36, height * 0.3);
      context.fillStyle = night ? "#303b3e" : "#9c927d";
      context.fillRect(roofX + 7, roofY + 6, width * 0.36 - 14, height * 0.3 - 12);
      if (night) {
        context.fillStyle = "rgba(255,190,103,.82)";
        for (let wx = 0; wx < 4; wx++) {
          for (let wy = 0; wy < 3; wy++) {
            if ((gx * 7 + gy * 11 + wx * 3 + wy) % 4 !== 0) continue;
            context.fillRect(screenX + 23 + wx * 42, screenY + 26 + wy * 42, 8, 10);
          }
        }
      }
      if ((gx + gy) % 3 === 0) {
        const planterX = screenX + width - 32;
        const planterY = screenY + height - 28;
        context.fillStyle = night ? "#263a36" : "#5c7051";
        context.beginPath();
        context.arc(planterX, planterY, 12, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = night ? "#45634d" : "#82915e";
        context.beginPath();
        context.arc(planterX - 3, planterY - 3, 7, 0, Math.PI * 2);
        context.fill();
      }
    }
  }

  context.fillStyle = night ? "#191f24" : "#686866";
  for (let gx = Math.max(0, firstX); gx <= Math.min(10, lastX); gx++) {
    const x = gx * GRID;
    context.fillRect(x - ROAD_WIDTH / 2 - player.x, -player.y, ROAD_WIDTH, WORLD_HEIGHT);
  }
  for (let gy = Math.max(0, firstY); gy <= Math.min(9, lastY); gy++) {
    const y = gy * GRID;
    context.fillRect(-player.x, y - ROAD_WIDTH / 2 - player.y, WORLD_WIDTH, ROAD_WIDTH);
  }

  context.fillStyle = night ? "rgba(240,170,93,.72)" : "rgba(244,224,174,.75)";
  const lineStartX = Math.max(0, firstX) * GRID;
  const lineEndX = Math.min(10, lastX) * GRID;
  for (let gy = Math.max(0, firstY); gy <= Math.min(9, lastY); gy++) {
    const y = gy * GRID;
    for (let x = lineStartX; x < lineEndX; x += 68) {
      context.fillRect(x - player.x, y - player.y - 1, 28, 2);
    }
  }
  const lineStartY = Math.max(0, firstY) * GRID;
  const lineEndY = Math.min(9, lastY) * GRID;
  for (let gx = Math.max(0, firstX); gx <= Math.min(10, lastX); gx++) {
    const x = gx * GRID;
    for (let y = lineStartY; y < lineEndY; y += 68) {
      context.fillRect(x - player.x - 1, y - player.y, 2, 28);
    }
  }

  context.strokeStyle = night ? "rgba(107,191,213,.55)" : "rgba(232,226,204,.68)";
  context.lineWidth = 2;
  for (let gx = Math.max(0, firstX); gx <= Math.min(10, lastX); gx++) {
    const x = gx * GRID - player.x;
    context.beginPath();
    context.moveTo(x - ROAD_WIDTH / 2 + 5, -player.y);
    context.lineTo(x - ROAD_WIDTH / 2 + 5, WORLD_HEIGHT - player.y);
    context.moveTo(x + ROAD_WIDTH / 2 - 5, -player.y);
    context.lineTo(x + ROAD_WIDTH / 2 - 5, WORLD_HEIGHT - player.y);
    context.stroke();
  }
  for (let gy = Math.max(0, firstY); gy <= Math.min(9, lastY); gy++) {
    const y = gy * GRID - player.y;
    context.beginPath();
    context.moveTo(-player.x, y - ROAD_WIDTH / 2 + 5);
    context.lineTo(WORLD_WIDTH - player.x, y - ROAD_WIDTH / 2 + 5);
    context.moveTo(-player.x, y + ROAD_WIDTH / 2 - 5);
    context.lineTo(WORLD_WIDTH - player.x, y + ROAD_WIDTH / 2 - 5);
    context.stroke();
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
  if (isPlayer) {
    context.shadowColor = settings.night ? "rgba(40,190,255,.8)" : "rgba(0,0,0,.4)";
    context.shadowBlur = settings.night ? 18 : 8;
    context.fillStyle = settings.night ? "rgba(40,190,255,.22)" : "rgba(0,0,0,.25)";
    context.beginPath();
    context.ellipse(0, 2, 34, 19, 0, 0, Math.PI * 2);
    context.fill();
    context.shadowBlur = 0;
  }
  if (isPlayer && settings.night) {
    const light = context.createLinearGradient(22, 0, 168, 0);
    light.addColorStop(0, "rgba(255,233,172,.2)");
    light.addColorStop(1, "rgba(255,233,172,0)");
    context.fillStyle = light;
    context.beginPath();
    context.moveTo(18, -8);
    context.lineTo(170, -66);
    context.lineTo(170, 66);
    context.lineTo(18, 8);
    context.closePath();
    context.fill();
  }
  context.fillStyle = "rgba(0,0,0,.4)";
  roundedRect(context, -25, -13, 54, 29, 9);
  context.fill();
  context.fillStyle = "#11171b";
  for (const wheelX of [-13, 14]) {
    roundedRect(context, wheelX - 5, -16, 11, 5, 2);
    context.fill();
    roundedRect(context, wheelX - 5, 11, 11, 5, 2);
    context.fill();
  }
  context.fillStyle = "rgba(255,255,255,.16)";
  context.beginPath();
  context.moveTo(22, -7);
  context.lineTo(27, -4);
  context.lineTo(27, 4);
  context.lineTo(22, 7);
  context.fill();
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(-25, -7);
  context.quadraticCurveTo(-23, -12, -15, -12);
  context.lineTo(13, -11);
  context.quadraticCurveTo(23, -10, 27, -5);
  context.lineTo(29, 0);
  context.lineTo(27, 5);
  context.quadraticCurveTo(23, 10, 13, 11);
  context.lineTo(-15, 12);
  context.quadraticCurveTo(-23, 12, -25, 7);
  context.closePath();
  context.fill();
  context.strokeStyle = "rgba(255,255,255,.48)";
  context.lineWidth = 1;
  context.stroke();
  context.fillStyle = isPlayer ? "rgba(8,24,36,.94)" : "rgba(15,26,34,.82)";
  context.beginPath();
  context.moveTo(-12, -8);
  context.lineTo(7, -8);
  context.lineTo(16, -5);
  context.lineTo(17, 5);
  context.lineTo(7, 8);
  context.lineTo(-12, 8);
  context.lineTo(-15, 4);
  context.lineTo(-15, -4);
  context.closePath();
  context.fill();
  context.fillStyle = "rgba(210,238,245,.5)";
  context.fillRect(-10, -6, 14, 1);
  context.fillRect(-10, 5, 14, 1);
  context.fillStyle = color;
  context.fillRect(-2, -10, 2, 20);
  if (isPlayer) {
    context.fillStyle = "#15191d";
    context.fillRect(-21, -12, 3, 24);
  }
  context.fillStyle = "#d6e8ed";
  context.shadowColor = "#b5efff";
  context.shadowBlur = settings.night ? 10 : 2;
  roundedRect(context, 23, -7, 4, 4, 2);
  context.fill();
  roundedRect(context, 23, 3, 4, 4, 2);
  context.fill();
  context.shadowBlur = 0;
  context.fillStyle = "#ff504f";
  context.shadowColor = "#ff3b48";
  context.shadowBlur = settings.night ? 9 : 0;
  context.fillRect(-24, -7, 3, 4);
  context.fillRect(-24, 3, 3, 4);
  context.shadowBlur = 0;
  context.restore();
}

function drawTrafficCar(car) {
  drawCar(car.x, car.y, car.angle, car.color);
}

function drawPlayerCar() {
  drawCar(player.x, player.y, player.angle, settings.paint, true);
}

function drawAtmosphere(width, height) {
  const gradient = context.createRadialGradient(
    width / 2,
    height / 2,
    Math.min(width, height) * 0.18,
    width / 2,
    height / 2,
    Math.max(width, height) * 0.72
  );
  gradient.addColorStop(0, "rgba(4,8,15,0)");
  gradient.addColorStop(1, settings.night ? "rgba(4,8,15,.5)" : "rgba(36,31,24,.2)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);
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
  drawAtmosphere(width, height);
  if (lastFrame) update((time - lastFrame) / 1000);
  lastFrame = time;
  updateHud();
  if (soundPreview) soundPreview.setRpm(900 + Math.min(Math.abs(player.speed) * 16, 5800));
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
    <p class="panel-intro">Choose the visual quality for your device. Every setting is free; Cinematic uses a sharper canvas.</p>
    <div class="choice-list">${QUALITY.map((quality, index) => `
      <button class="choice-button${settings.quality === quality ? " selected" : ""}" type="button" data-quality="${quality}">
        <span><strong>${quality}</strong><small>${["Lower resolution for smoother play", "Recommended for most devices", "Sharper canvas rendering"][index]}</small></span>
        <b>${settings.quality === quality ? "✓" : "›"}</b>
      </button>`).join("")}</div>
    <p class="fine-print">The city and car are drawn with original canvas artwork, so no paid graphics pack is required. This is a stylized 2D game, not a 3D simulator.</p>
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
window.setTimeout(() => {
  loadingScreen.classList.add("is-done");
  loadingScreen.setAttribute("aria-hidden", "true");
}, 1800);
