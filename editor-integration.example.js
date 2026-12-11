
import { createGameAdapter } from "./game-adapter.js";

import {
  createEngineSwapRuntime
} from "./engine-swap-runtime.js";

export function startEngineSwapEditor(gameBridge) {
  const adapter = createGameAdapter(gameBridge);

  const engineSwap = createEngineSwapRuntime(adapter);

  return {
    engineSwap,

    async onCarLoaded() {
      return engineSwap.applySelectedEngine();
    }
  };
}
