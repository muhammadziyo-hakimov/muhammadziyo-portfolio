/**
 * The ambient loop is synthesised in the browser, so there is no audio file to license.
 * A slow pad chord, a bed of filtered "water" noise and an occasional soft bell.
 * Nothing is created until `setEnabled(true)` is called from a user gesture.
 */

type Graph = {
  context: AudioContext;
  master: GainNode;
  bellBus: GainNode;
};

const LEVEL = 0.5;
const PAD_NOTES = [146.83, 220, 293.66, 329.63, 369.99]; // D3 A3 D4 E4 F#4
const BELL_NOTES = [587.33, 659.25, 739.99, 880, 987.77];

let graph: Graph | null = null;
let enabled = false;
let bellTimer = 0;
let suspendTimer = 0;

function waterNoise(context: AudioContext): AudioBuffer {
  const seconds = 6;
  const buffer = context.createBuffer(1, context.sampleRate * seconds, context.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    data[i] = last * 3.2;
  }
  // Cross-fade the tail into the head so the loop has no click.
  const fade = context.sampleRate / 2;
  for (let i = 0; i < fade; i++) {
    const mix = i / fade;
    data[i] = data[i]! * mix + data[data.length - fade + i]! * (1 - mix);
  }
  return buffer;
}

function lfo(context: AudioContext, frequency: number, depth: number, target: AudioParam) {
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.frequency.value = frequency;
  gain.gain.value = depth;
  osc.connect(gain).connect(target);
  osc.start();
}

function build(): Graph {
  const context = new AudioContext();
  const master = context.createGain();
  master.gain.value = 0;
  master.connect(context.destination);

  const tone = context.createBiquadFilter();
  tone.type = 'lowpass';
  tone.frequency.value = 900;
  tone.Q.value = 0.4;
  tone.connect(master);
  lfo(context, 0.031, 260, tone.frequency);

  PAD_NOTES.forEach((note, index) => {
    const voice = context.createGain();
    voice.gain.value = 0.045 - index * 0.004;
    voice.connect(tone);
    lfo(context, 0.047 + index * 0.019, voice.gain.value * 0.7, voice.gain);
    for (const [type, cents] of [
      ['sine', -4],
      ['triangle', 5],
    ] as const) {
      const osc = context.createOscillator();
      osc.type = type;
      osc.frequency.value = note;
      osc.detune.value = cents;
      osc.connect(voice);
      osc.start();
    }
  });

  const noise = context.createBufferSource();
  noise.buffer = waterNoise(context);
  noise.loop = true;
  const band = context.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 520;
  band.Q.value = 0.7;
  const water = context.createGain();
  water.gain.value = 0.11;
  noise.connect(band).connect(water).connect(master);
  lfo(context, 0.11, 0.05, water.gain);
  lfo(context, 0.073, 180, band.frequency);
  noise.start();

  const bellBus = context.createGain();
  bellBus.gain.value = 0.5;
  const delay = context.createDelay(2);
  delay.delayTime.value = 0.61;
  const feedback = context.createGain();
  feedback.gain.value = 0.42;
  bellBus.connect(master);
  bellBus.connect(delay);
  delay.connect(feedback).connect(delay);
  delay.connect(master);

  return { context, master, bellBus };
}

function ring() {
  if (!graph || !enabled) return;
  const { context, bellBus } = graph;
  if (context.state === 'running') {
    const now = context.currentTime;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.frequency.value = BELL_NOTES[Math.floor(Math.random() * BELL_NOTES.length)]!;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.05, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 4.5);
    osc.connect(gain).connect(bellBus);
    osc.start(now);
    osc.stop(now + 4.6);
  }
  bellTimer = window.setTimeout(ring, 5000 + Math.random() * 7000);
}

function apply() {
  if (!graph) return;
  const { context, master } = graph;
  window.clearTimeout(suspendTimer);
  window.clearTimeout(bellTimer);
  const audible = enabled && !document.hidden;
  const now = context.currentTime;
  master.gain.cancelScheduledValues(now);
  master.gain.setValueAtTime(master.gain.value, now);
  master.gain.linearRampToValueAtTime(audible ? LEVEL : 0, now + (audible ? 1.6 : 0.25));
  if (audible) {
    void context.resume();
    bellTimer = window.setTimeout(ring, 2600);
  } else {
    suspendTimer = window.setTimeout(() => void context.suspend(), 320);
  }
}

export const ambient = {
  setEnabled(next: boolean) {
    enabled = next;
    if (next && !graph) {
      if (typeof AudioContext === 'undefined') return;
      try {
        graph = build();
      } catch {
        return;
      }
      document.addEventListener('visibilitychange', apply);
    }
    apply();
  },
  /** Used by the browser checks. */
  inspect() {
    return { created: graph !== null, enabled, state: graph?.context.state ?? 'none' };
  },
};

declare global {
  interface Window {
    __ambient?: typeof ambient;
  }
}
window.__ambient = ambient;
