// Reference specifications; verify against the exact engine variant before
// using these values in an in-game physics or sound patch.
export const ENGINE_CATALOG = {
  S14B23: {
    id: "S14B23",
    name: "BMW S14B23 2.3L naturally aspirated I4",
    manufacturer: "BMW",
    horsepower: 195,
    torqueNm: 230,
    rpmLimit: 7000,
    sound: { cylinders: 4, firingRate: 2, lowEnd: 0.35, rasp: 0.72 }
  },
  S54: {
    id: "S54",
    name: "BMW S54 3.2L I6",
    manufacturer: "BMW",
    horsepower: 333,
    torqueNm: 365,
    rpmLimit: 8000,
    sound: { cylinders: 6, firingRate: 3, lowEnd: 0.3, rasp: 0.7 }
  },
  RB26: {
    id: "RB26",
    name: "Nissan RB26DETT 2.6L I6",
    manufacturer: "Nissan",
    horsepower: 276,
    torqueNm: 392,
    rpmLimit: 8000,
    sound: { cylinders: 6, firingRate: 3, lowEnd: 0.45, rasp: 0.55 }
  },
  "2JZ": {
    id: "2JZ",
    name: "Toyota 2JZ-GTE 3.0L I6",
    manufacturer: "Toyota",
    horsepower: 320,
    torqueNm: 427,
    rpmLimit: 7000,
    sound: { cylinders: 6, firingRate: 3, lowEnd: 0.55, rasp: 0.4 }
  },
  LS1: {
    id: "LS1",
    name: "Chevrolet LS1 5.7L V8",
    manufacturer: "Chevrolet",
    horsepower: 345,
    torqueNm: 475,
    rpmLimit: 6000,
    sound: { cylinders: 8, firingRate: 4, lowEnd: 0.9, rasp: 0.25 }
  },
  "4G63": {
    id: "4G63",
    name: "Mitsubishi 4G63T 2.0L I4",
    manufacturer: "Mitsubishi",
    horsepower: 280,
    torqueNm: 407,
    rpmLimit: 7500,
    sound: { cylinders: 4, firingRate: 2, lowEnd: 0.25, rasp: 0.7 }
  },
  SR20: {
    id: "SR20",
    name: "Nissan SR20DET 2.0L I4",
    manufacturer: "Nissan",
    horsepower: 250,
    torqueNm: 274,
    rpmLimit: 7200,
    sound: { cylinders: 4, firingRate: 2, lowEnd: 0.25, rasp: 0.8 }
  },
  K20: {
    id: "K20",
    name: "Honda K20A 2.0L I4",
    manufacturer: "Honda",
    horsepower: 220,
    torqueNm: 206,
    rpmLimit: 8000,
    sound: { cylinders: 4, firingRate: 2, lowEnd: 0.2, rasp: 0.75 }
  },
  VQ35: {
    id: "VQ35",
    name: "Nissan VQ35DE 3.5L V6",
    manufacturer: "Nissan",
    horsepower: 287,
    torqueNm: 363,
    rpmLimit: 6500,
    sound: { cylinders: 6, firingRate: 3, lowEnd: 0.5, rasp: 0.5 }
  },
  EJ257: {
    id: "EJ257",
    name: "Subaru EJ257 2.5L flat-4",
    manufacturer: "Subaru",
    horsepower: 300,
    torqueNm: 407,
    rpmLimit: 6700,
    sound: { cylinders: 4, firingRate: 2, lowEnd: 0.35, rasp: 0.8 }
  },
  RENESIS: {
    id: "RENESIS",
    name: "Mazda 13B-MSP Renesis 1.3L rotary",
    manufacturer: "Mazda",
    horsepower: 238,
    torqueNm: 216,
    rpmLimit: 9000,
    sound: { cylinders: 2, firingRate: 3, lowEnd: 0.15, rasp: 0.95 }
  },
  EA113: {
    id: "EA113",
    name: "Volkswagen 1.8T EA113 1.8L I4",
    manufacturer: "Volkswagen",
    horsepower: 180,
    torqueNm: 235,
    rpmLimit: 6500,
    sound: { cylinders: 4, firingRate: 2, lowEnd: 0.25, rasp: 0.55 }
  },
  ZETEC: {
    id: "ZETEC",
    name: "Ford Zetec 2.0L I4",
    manufacturer: "Ford",
    horsepower: 130,
    torqueNm: 180,
    rpmLimit: 6500,
    sound: { cylinders: 4, firingRate: 2, lowEnd: 0.25, rasp: 0.55 }
  },
  VR6: {
    id: "VR6",
    name: "Volkswagen VR6 3.2L",
    manufacturer: "Volkswagen",
    horsepower: 240,
    torqueNm: 320,
    rpmLimit: 6500,
    sound: { cylinders: 6, firingRate: 3, lowEnd: 0.6, rasp: 0.45 }
  },
  MOD46: {
    id: "MOD46",
    name: "Ford Modular 4.6L V8",
    manufacturer: "Ford",
    horsepower: 300,
    torqueNm: 434,
    rpmLimit: 6000,
    sound: { cylinders: 8, firingRate: 4, lowEnd: 0.85, rasp: 0.3 }
  },
  V8_53: {
    id: "V8_53",
    name: "GM Vortec 5.3L V8",
    manufacturer: "General Motors",
    horsepower: 295,
    torqueNm: 454,
    rpmLimit: 5600,
    sound: { cylinders: 8, firingRate: 4, lowEnd: 0.9, rasp: 0.2 }
  },
  V8_54: {
    id: "V8_54",
    name: "Ford Triton 5.4L V8",
    manufacturer: "Ford",
    horsepower: 300,
    torqueNm: 481,
    rpmLimit: 5500,
    sound: { cylinders: 8, firingRate: 4, lowEnd: 0.95, rasp: 0.2 }
  },
  V8_60: {
    id: "V8_60",
    name: "GM Vortec 6.0L V8",
    manufacturer: "General Motors",
    horsepower: 325,
    torqueNm: 515,
    rpmLimit: 5600,
    sound: { cylinders: 8, firingRate: 4, lowEnd: 1, rasp: 0.2 }
  },
  V8_P60: {
    id: "V8_P60",
    name: "BMW P60 4.0L V8",
    manufacturer: "BMW",
    horsepower: 444,
    torqueNm: 480,
    rpmLimit: 8000,
    sound: { cylinders: 8, firingRate: 4, lowEnd: 0.65, rasp: 0.75 }
  },
  G6BA: {
    id: "G6BA",
    name: "Hyundai Delta 2.7L V6",
    manufacturer: "Hyundai",
    horsepower: 172,
    torqueNm: 245,
    rpmLimit: 6000,
    sound: { cylinders: 6, firingRate: 3, lowEnd: 0.5, rasp: 0.45 }
  },
  QR25: {
    id: "QR25",
    name: "Nissan QR25DE 2.5L I4",
    manufacturer: "Nissan",
    horsepower: 175,
    torqueNm: 245,
    rpmLimit: 6000,
    sound: { cylinders: 4, firingRate: 2, lowEnd: 0.4, rasp: 0.45 }
  },
  TU5: {
    id: "TU5",
    name: "Peugeot TU5 1.6L I4",
    manufacturer: "Peugeot",
    horsepower: 120,
    torqueNm: 145,
    rpmLimit: 7000,
    sound: { cylinders: 4, firingRate: 2, lowEnd: 0.15, rasp: 0.6 }
  },
  EW10: {
    id: "EW10",
    name: "Peugeot EW10 2.0L I4",
    manufacturer: "Peugeot",
    horsepower: 138,
    torqueNm: 190,
    rpmLimit: 6500,
    sound: { cylinders: 4, firingRate: 2, lowEnd: 0.25, rasp: 0.55 }
  },
  BP: {
    id: "BP",
    name: "Mazda BP 1.8L I4",
    manufacturer: "Mazda",
    horsepower: 142,
    torqueNm: 168,
    rpmLimit: 7000,
    sound: { cylinders: 4, firingRate: 2, lowEnd: 0.2, rasp: 0.65 }
  },
  "2JZ-GE": {
    id: "2JZ-GE",
    name: "Toyota 2JZ-GE 3.0L I6",
    manufacturer: "Toyota",
    horsepower: 215,
    torqueNm: 298,
    rpmLimit: 6000,
    sound: { cylinders: 6, firingRate: 3, lowEnd: 0.55, rasp: 0.35 }
  },
  "2ZZ-GE": {
    id: "2ZZ-GE",
    name: "Toyota 2ZZ-GE 1.8L I4",
    manufacturer: "Toyota",
    horsepower: 180,
    torqueNm: 180,
    rpmLimit: 7800,
    sound: { cylinders: 4, firingRate: 2, lowEnd: 0.15, rasp: 0.75 }
  },
  "1ZZ-FE": {
    id: "1ZZ-FE",
    name: "Toyota 1ZZ-FE 1.8L I4",
    manufacturer: "Toyota",
    horsepower: 130,
    torqueNm: 171,
    rpmLimit: 6400,
    sound: { cylinders: 4, firingRate: 2, lowEnd: 0.2, rasp: 0.5 }
  }
};

export function getEngine(engineId) {
  return ENGINE_CATALOG[engineId] ?? null;
}

export function getAllEngines() {
  return Object.values(ENGINE_CATALOG);
}
