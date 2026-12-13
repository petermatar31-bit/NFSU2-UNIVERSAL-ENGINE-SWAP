// Prototype roster based on the NFSU2 vehicle list. Stock engine mappings and
// specifications are estimates, not extracted from the game files.
import { getAllEngines } from "./engine-catalog.js";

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
        ...(car.compatibleEngineIds ?? getAllEngines().map(({ id }) => id))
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

registerCars([
  { id: "ACURA_RSX", name: "Acura RSX Type-S", originalEngineId: "K20" },
  { id: "AUDI_A3", name: "Audi A3", originalEngineId: "EA113" },
  { id: "AUDI_TT", name: "Audi TT 3.2 quattro", originalEngineId: "VR6" },
  { id: "CADILLAC_ESCALADE", name: "Cadillac Escalade", originalEngineId: "V8_53" },
  { id: "FORD_FOCUS", name: "Ford Focus ZX3", originalEngineId: "ZETEC" },
  { id: "FORD_MUSTANG", name: "Ford Mustang GT", originalEngineId: "MOD46" },
  { id: "HUMMER_H2", name: "Hummer H2", originalEngineId: "V8_60" },
  { id: "HYUNDAI_TIBURON", name: "Hyundai Tiburon GT", originalEngineId: "G6BA" },
  { id: "INFINITI_G35", name: "Infiniti G35", originalEngineId: "VQ35" },
  { id: "LEXUS_IS300", name: "Lexus IS300", originalEngineId: "2JZ-GE" },
  { id: "LINCOLN_NAVIGATOR", name: "Lincoln Navigator", originalEngineId: "V8_54" },
  { id: "MAZDA_MIATA", name: "Mazda Miata MX-5", originalEngineId: "BP" },
  { id: "MAZDA_RX8", name: "Mazda RX-8", originalEngineId: "RENESIS" },
  { id: "MITSUBISHI_ECLIPSE", name: "Mitsubishi Eclipse GT", originalEngineId: "4G63" },
  { id: "MITSUBISHI_LANCER", name: "Mitsubishi Lancer Evolution VIII", originalEngineId: "4G63" },
  { id: "NISSAN_240SX", name: "Nissan 240SX", originalEngineId: "SR20" },
  { id: "NISSAN_350Z", name: "Nissan 350Z", originalEngineId: "VQ35" },
  { id: "NISSAN_SENTRA", name: "Nissan Sentra SE-R Spec V", originalEngineId: "QR25" },
  { id: "NISSAN_SKYLINE", name: "Nissan Skyline GT-R R34", originalEngineId: "RB26" },
  { id: "PEUGEOT_106", name: "Peugeot 106", originalEngineId: "TU5" },
  { id: "PEUGEOT_206", name: "Peugeot 206", originalEngineId: "EW10" },
  { id: "PONTIAC_GTO", name: "Pontiac GTO", originalEngineId: "LS1" },
  { id: "SUBARU_IMPREZA", name: "Subaru Impreza WRX STi", originalEngineId: "EJ257" },
  { id: "TOYOTA_CELICA", name: "Toyota Celica GT-S", originalEngineId: "2ZZ-GE" },
  { id: "TOYOTA_COROLLA", name: "Toyota Corolla GT-S", originalEngineId: "1ZZ-FE" },
  { id: "TOYOTA_SUPRA", name: "Toyota Supra", originalEngineId: "2JZ" },
  { id: "VOLKSWAGEN_GOLF_GTI", name: "Volkswagen Golf GTI", originalEngineId: "EA113" },
  { id: "VOLKSWAGEN_GOLF_R32", name: "Volkswagen Golf R32", originalEngineId: "VR6" },
  { id: "BMW_M3_E30", name: "BMW M3 E30", originalEngineId: "S14B23" },
  { id: "BMW_M3_GTR", name: "BMW M3 GTR", originalEngineId: "V8_P60" }
]);
