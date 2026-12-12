// Web Audio approximation driven by an engine's cylinder and firing profile.
// It is synthesized audio, not a recording of a real car.
export function createEngineAudioPreview(engine) {
  const AudioContext = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!AudioContext) throw new Error("Web Audio is not supported in this browser.");
  if (!engine?.sound || !engine.rpmLimit) {
    throw new Error("Engine sound profile is missing.");
  }

  const context = new AudioContext();
  const output = context.createGain();
  const filter = context.createBiquadFilter();
  const compressor = context.createDynamicsCompressor();
  const oscillators = [];
  const profile = engine.sound;
  const baseFrequency = (rpm, multiplier = 1) =>
    Math.max(20, (rpm / 60) * profile.firingRate * multiplier);

  filter.type = "lowpass";
  filter.Q.value = 0.8;
  output.gain.value = 0.0001;
  compressor.threshold.value = -24;
  compressor.ratio.value = 4;
  filter.connect(compressor);
  compressor.connect(output);
  output.connect(context.destination);

  const layers = [
    { type: "sawtooth", multiplier: 1, gain: 0.08 + profile.rasp * 0.05 },
    { type: "triangle", multiplier: 0.5, gain: 0.07 + profile.lowEnd * 0.1 },
    { type: "square", multiplier: 2, gain: 0.012 + profile.rasp * 0.018 }
  ];

  for (const layer of layers) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = layer.type;
    oscillator.frequency.value = baseFrequency(900, layer.multiplier);
    gain.gain.value = layer.gain;
    oscillator.connect(gain);
    gain.connect(filter);
    oscillator.start();
    oscillators.push({ oscillator, layer });
  }

  let stopped = false;

  return Object.freeze({
    async start() {
      if (stopped) throw new Error("This sound preview has already stopped.");
      await context.resume();
      output.gain.setTargetAtTime(0.7, context.currentTime, 0.08);
    },

    setRpm(rpm) {
      if (stopped) return;
      const boundedRpm = Math.max(700, Math.min(engine.rpmLimit, rpm));
      for (const { oscillator, layer } of oscillators) {
        oscillator.frequency.setTargetAtTime(
          baseFrequency(boundedRpm, layer.multiplier),
          context.currentTime,
          0.05
        );
      }
      filter.frequency.setTargetAtTime(
        500 + boundedRpm * (1.1 + profile.rasp),
        context.currentTime,
        0.08
      );
    },

    async stop() {
      if (stopped) return;
      stopped = true;
      output.gain.setTargetAtTime(0.0001, context.currentTime, 0.04);
      await new Promise(resolve => setTimeout(resolve, 160));
      for (const { oscillator } of oscillators) oscillator.stop();
      await context.close();
    }
  });
}
