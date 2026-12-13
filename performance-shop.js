import { getEngine } from "./engine-catalog.js";
import { getCar } from "./car-registry.js";

const STORAGE_KEY = "nfsu2-engine-swap-shop:v1";
const STARTING_CREDITS = 50000;

export const UPGRADE_STAGES = [
  { stage: 1, cost: 2500, power: 1.08, torque: 1.04, rpm: 200 },
  { stage: 2, cost: 5000, power: 1.17, torque: 1.09, rpm: 400 },
  { stage: 3, cost: 9000, power: 1.27, torque: 1.15, rpm: 600 }
];

function readShopData() {
  const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
  if (!raw) return { credits: STARTING_CREDITS, upgrades: {} };

  let data;
  try {
    data = JSON.parse(raw);
  } catch (error) {
    throw new Error("Saved performance-shop data is invalid.", { cause: error });
  }

  if (
    !data ||
    !Number.isFinite(data.credits) ||
    data.credits < 0 ||
    typeof data.upgrades !== "object" ||
    data.upgrades === null ||
    Array.isArray(data.upgrades)
  ) {
    throw new Error("Saved performance-shop data is invalid.");
  }

  return data;
}

function writeShopData(data) {
  if (!globalThis.localStorage) {
    throw new Error("Browser storage is required for shop purchases.");
  }
  globalThis.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function getStage(data, carId, engineId) {
  const stage = data.upgrades[carId]?.[engineId] ?? 0;
  if (!Number.isInteger(stage) || stage < 0 || stage > UPGRADE_STAGES.length) {
    throw new Error("Saved upgrade stage is invalid.");
  }
  return stage;
}

export function getShopState() {
  return { credits: readShopData().credits };
}

export function getEnginePerformance(carId, engineId) {
  if (!getCar(carId)) throw new Error(`Unknown car: ${carId}`);
  const engine = getEngine(engineId);
  if (!engine) throw new Error(`Unknown engine: ${engineId}`);

  const data = readShopData();
  const stage = getStage(data, carId, engineId);
  const upgrade = UPGRADE_STAGES[stage - 1];

  return {
    stage,
    horsepower: Math.round(engine.horsepower * (upgrade?.power ?? 1)),
    torqueNm: Math.round(engine.torqueNm * (upgrade?.torque ?? 1)),
    rpmLimit: engine.rpmLimit + (upgrade?.rpm ?? 0),
    nextUpgrade: UPGRADE_STAGES[stage] ?? null,
    credits: data.credits
  };
}

export function purchaseNextUpgrade(carId, engineId) {
  if (!getCar(carId)) throw new Error(`Unknown car: ${carId}`);
  if (!getEngine(engineId)) throw new Error(`Unknown engine: ${engineId}`);

  const data = readShopData();
  const stage = getStage(data, carId, engineId);
  const upgrade = UPGRADE_STAGES[stage];

  if (!upgrade) throw new Error("This engine is fully upgraded.");
  if (data.credits < upgrade.cost) {
    throw new Error("Not enough credits for this upgrade.");
  }

  data.credits -= upgrade.cost;
  data.upgrades[carId] ??= {};
  data.upgrades[carId][engineId] = upgrade.stage;
  writeShopData(data);

  return getEnginePerformance(carId, engineId);
}


// Award campaign credits without exposing the underlying save object.
export function addCredits(amount) {
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("Credit award must be positive.");
  const data = readShopData();
  data.credits += Math.floor(amount);
  writeShopData(data);
  return { credits: data.credits };
}
