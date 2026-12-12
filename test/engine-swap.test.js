import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { getAllEngines } from "../engine-catalog.js";
import { getAllCars, getCompatibleEngines } from "../car-registry.js";
import {
  getSelectedEngineId,
  selectEngine
} from "../engine-swap-controller.js";
import {
  getEnginePerformance,
  getShopState,
  purchaseNextUpgrade
} from "../performance-shop.js";

const storageDescriptor = Object.getOwnPropertyDescriptor(globalThis, "localStorage");

beforeEach(() => {
  const data = new Map();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: key => data.get(key) ?? null,
      setItem: (key, value) => data.set(key, String(value)),
      removeItem: key => data.delete(key)
    }
  });
});

afterEach(() => {
  if (!storageDescriptor) {
    delete globalThis.localStorage;
  } else {
    Object.defineProperty(globalThis, "localStorage", storageDescriptor);
  }
});

test("the roster exposes every catalogue engine for each car", () => {
  const engines = getAllEngines().map(engine => engine.id);
  const cars = getAllCars();

  assert.equal(cars.length, 29);
  for (const car of cars) {
    assert.deepEqual(
      [...getCompatibleEngines(car.id)].sort(),
      [...engines].sort()
    );
  }
});

test("engine selections persist and shop upgrades change engine output", () => {
  const carId = "NISSAN_350Z";
  selectEngine(carId, "LS1");
  assert.equal(getSelectedEngineId(carId), "LS1");

  const stock = getEnginePerformance(carId, "LS1");
  assert.equal(stock.stage, 0);
  assert.equal(stock.horsepower, 345);
  assert.equal(getShopState().credits, 50000);

  const upgraded = purchaseNextUpgrade(carId, "LS1");
  assert.equal(upgraded.stage, 1);
  assert.equal(upgraded.horsepower, 373);
  assert.equal(upgraded.credits, 47500);
});

test("the performance shop rejects purchases beyond stage three", () => {
  const carId = "NISSAN_350Z";
  purchaseNextUpgrade(carId, "RB26");
  purchaseNextUpgrade(carId, "RB26");
  purchaseNextUpgrade(carId, "RB26");

  assert.throws(
    () => purchaseNextUpgrade(carId, "RB26"),
    /fully upgraded/
  );
});
