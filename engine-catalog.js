// ALL CARS ENGINE SWAP — engine catalogue
// These are reference values, not verified in-game physics data.

export const ENGINE_CATALOG = {
  S54: {
    id: "S54",
    name: "BMW S54",
    manufacturer: "BMW",
    horsepower: 333,
    torqueNm: 365,
    rpmLimit: 8000,
    notes: "Original BMW M3 E46 engine"
  },
  RB26: {
    id: "RB26",
    name: "Nissan RB26DETT",
    manufacturer: "Nissan",
    horsepower: 280,
    torqueNm: 392,
    rpmLimit: 8000
  },
  "2JZ": {
    id: "2JZ",
    name: "Toyota 2JZ-GTE",
    manufacturer: "Toyota",
    horsepower: 320,
    torqueNm: 427,
    rpmLimit: 7000
  },
  LS1: {
    id: "LS1",
    name: "Chevrolet LS1",
    manufacturer: "Chevrolet",
    horsepower: 345,
    torqueNm: 475,
    rpmLimit: 6000
  },
  "4G63": {
    id: "4G63",
    name: "Mitsubishi 4G63T",
    manufacturer: "Mitsubishi",
    horsepower: 280,
    torqueNm: 407,
    rpmLimit: 7500
  }
};

export function getEngine(engineId) {
  return ENGINE_CATALOG[engineId] ?? null;
}

export function getAllEngines() {
  return Object.values(ENGINE_CATALOG);
}
