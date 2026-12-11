
import { getEngine } from "./engine-catalog.js";

import {
  getCar,
  getOriginalEngine,
  getCompatibleEngines
} from "./car-registry.js";

import {
  getSelectedEngineId,
  selectEngine
} from "./engine-swap-controller.js";

export function createEngineSwapRuntime(adapter) {
  if (
    !adapter ||
    typeof adapter.getActiveCarId !== "function" ||
    typeof adapter.applyEngineConfiguration !== "function"
  ) {
    throw new Error("Invalid game adapter.");
  }

  async function applyForCar(carId, engineId) {
    const car = getCar(carId);

    if (!car) throw new Error("Unknown car.");

    if (!getCompatibleEngines(carId).includes(engineId)) {
      throw new Error("Incompatible engine.");
    }

    const engine = getEngine(engineId);

    if (!engine) throw new Error("Unknown engine.");

    const result = await adapter.applyEngineConfiguration(
      carId,
      engine
    );

    if (result === false || result?.success === false) {
      throw new Error(
        result?.message || "Game rejected engine."
      );
    }

    selectEngine(carId, engineId);

    return { car, engine, result };
  }

  return Object.freeze({
    async applySelectedEngine() {
      const carId = adapter.getActiveCarId();
      const engineId = getSelectedEngineId(carId);

      if (!engineId) {
        throw new Error("No engine selected.");
      }

      return applyForCar(carId, engineId);
    },

    async swapActiveCarTo(engineId) {
      return applyForCar(
        adapter.getActiveCarId(),
        engineId
      );
    },

    async restoreActiveCar() {
      const carId = adapter.getActiveCarId();
      const originalId = getOriginalEngine(carId);

      if (!originalId) {
        throw new Error("Original engine not found.");
      }

      return applyForCar(carId, originalId);
    }
  });
}
