// ALL CARS ENGINE SWAP — universal car registry

const cars = new Map();

export function registerCar(car) {
  if (!car?.id || !car?.name || !car?.originalEngineId) {
    throw new Error("A car needs id, name, and originalEngineId.");
  }

  cars.set(car.id, {
    id: car.id,
    name: car.name,
    originalEngineId: car.originalEngineId,
    compatibleEngineIds: [
      ...new Set([
        car.originalEngineId,
        ...(car.compatibleEngineIds ?? [])
      ])
    ]
  });

  return cars.get(car.id);
}

export function registerCars(list) {
  return list.map(registerCar);
}

export function getCar(carId) {
  return cars.get(carId) ?? null;
}

export function getAllCars() {
  return [...cars.values()];
}

export function getOriginalEngine(carId) {
  return getCar(carId)?.originalEngineId ?? null;
}

export function getCompatibleEngines(carId) {
  return getCar(carId)?.compatibleEngineIds ?? [];
}

// First test vehicle: BMW M3 E46
registerCar({
  id: "BMW_M3_E46",
  name: "BMW M3 E46",
  originalEngineId: "S54",
  compatibleEngineIds: ["RB26", "2JZ", "LS1", "4G63"]
});
