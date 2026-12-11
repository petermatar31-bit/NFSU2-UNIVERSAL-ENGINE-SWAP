
const REQUIRED_METHODS = [
  "getActiveCarId",
  "applyEngineConfiguration"
];

export function createGameAdapter(bridge) {
  if (!bridge || typeof bridge !== "object") {
    throw new TypeError("Game bridge required.");
  }

  for (const method of REQUIRED_METHODS) {
    if (typeof bridge[method] !== "function") {
      throw new Error(`Missing game method: ${method}`);
    }
  }

  return Object.freeze({
    getActiveCarId() {
      const id = bridge.getActiveCarId();
      if (typeof id !== "string" || !id.trim()) {
        throw new Error("Invalid active car ID.");
      }
      return id;
    },

    applyEngineConfiguration(carId, engine) {
      if (!engine?.id) {
        throw new Error("Invalid engine.");
      }

      return bridge.applyEngineConfiguration(carId, {
        id: engine.id,
        name: engine.name,
        horsepower: engine.horsepower,
        torqueNm: engine.torqueNm,
        rpmLimit: engine.rpmLimit
      });
    }
  });
}
