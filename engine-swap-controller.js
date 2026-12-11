// ALL CARS ENGINE SWAP — selection and persistence layer

import { getEngine } from "./engine-catalog.js";

import {
  getCar,
  getCompatibleEngines,
  getOriginalEngine
} from "./car-registry.js";

const STORAGE_KEY = "all-cars-engine-swap:v1";

function readSelections() {
  try {
    const value = JSON.parse(
      globalThis.localStorage?.getItem(STORAGE_KEY) ?? "{}"
    );

    return value && typeof value === "object" ? value : {};
  } catch {
    return {};
  }
}

function writeSelections(selections) {
  globalThis.localStorage?.setItem(
    STORAGE_KEY,
    JSON.stringify(selections)
  );
}

export function getSelectedEngineId(carId) {
  return readSelections()[carId] ?? getOriginalEngine(carId);
}

export function getSelectedEngine(carId) {
  const id = getSelectedEngineId(carId);
  return id ? getEngine(id) : null;
}

export function getEngineOptions(carId) {
  return getCompatibleEngines(carId)
    .map(getEngine)
    .filter(Boolean);
}

export function selectEngine(carId, engineId) {
  const car = getCar(carId);

  if (!car) {
    throw new Error(`Unknown car: ${carId}`);
  }

  if (!car.compatibleEngineIds.includes(engineId)) {
    throw new Error(
      `Engine ${engineId} is not registered for ${carId}.`
    );
  }

  const selections = readSelections();
  selections[carId] = engineId;
  writeSelections(selections);

  return getEngine(engineId);
}

export function restoreOriginalEngine(carId) {
  const originalId = getOriginalEngine(carId);

  if (!originalId) {
    throw new Error(`Unknown car: ${carId}`);
  }

  const selections = readSelections();
  selections[carId] = originalId;
  writeSelections(selections);

  return getEngine(originalId);
}

export function getCarSwapState(carId) {
  const car = getCar(carId);

  if (!car) return null;

  return {
    car,
    selectedEngine: getSelectedEngine(carId),
    options: getEngineOptions(carId)
  };
}
