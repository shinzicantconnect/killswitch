// Sega Genesis / Mega Drive YM2612-inspired 16-bit FM Chiptune Synthesizer
// Zero external audio files — 100% Web Audio API.

let ctx: AudioContext | null = null;
let bgmTimer: number | null = null;
let bgmStep = 0;
let noiseBuffer: AudioBuffer | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
  }
  if (ctx.state === "suspended") {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function getNoiseBuffer(audioCtx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === audioCtx.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.floor(audioCtx.sampleRate * 0.15);
  const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return buffer;
}

interface FmNoteOptions {
  freq: number;
  endFreq?: number;
  duration: number;
  delay?: number;
  modRatio?: number;
  modIndex?: number;
  volume?: number;
  carrierType?: OscillatorType;
}

function playFmNote({
  freq,
  endFreq,
  duration,
  delay = 0,
  modRatio = 2,
  modIndex = 120,
  volume = 0.06,
  carrierType = "sine",
}: FmNoteOptions): void {
  const audioCtx = getCtx();
  if (!audioCtx) return;

  const start = audioCtx.currentTime + delay;
  const carrier = audioCtx.createOscillator();
  const modulator = audioCtx.createOscillator();
  const modGain = audioCtx.createGain();
  const outGain = audioCtx.createGain();

  carrier.type = carrierType;
  carrier.frequency.setValueAtTime(freq, start);
  if (endFreq !== undefined) {
    carrier.frequency.exponentialRampToValueAtTime(
      Math.max(20, endFreq),
      start + duration
    );
  }

  modulator.type = "sine";
  modulator.frequency.setValueAtTime(freq * modRatio, start);
  modGain.gain.setValueAtTime(modIndex, start);
  modGain.gain.exponentialRampToValueAtTime(1, start + duration);

  outGain.gain.setValueAtTime(0.0001, start);
  outGain.gain.linearRampToValueAtTime(volume, start + 0.008);
  outGain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  modulator.connect(modGain);
  modGain.connect(carrier.frequency);
  carrier.connect(outGain);
  outGain.connect(audioCtx.destination);

  modulator.start(start);
  carrier.start(start);
  modulator.stop(start + duration + 0.02);
  carrier.stop(start + duration + 0.02);
}

function playNoisePercussion(
  type: "snare" | "hat",
  volume: number,
  delay = 0
): void {
  const audioCtx = getCtx();
  if (!audioCtx) return;

  const start = audioCtx.currentTime + delay;
  const source = audioCtx.createBufferSource();
  source.buffer = getNoiseBuffer(audioCtx);

  const filter = audioCtx.createBiquadFilter();
  filter.type = type === "hat" ? "highpass" : "bandpass";
  filter.frequency.setValueAtTime(type === "hat" ? 6500 : 1800, start);

  const gain = audioCtx.createGain();
  const dur = type === "hat" ? 0.04 : 0.11;
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);

  source.start(start);
  source.stop(start + dur + 0.01);
}

/**
 * Short, punchy 16-bit FM blip (C6 -> G6 fast pitch envelope) on button hover.
 */
export function playHoverBlip(enabled: boolean): void {
  if (!enabled) return;
  try {
    playFmNote({
      freq: 1046.5, // C6
      endFreq: 1567.98, // G6
      duration: 0.055,
      modRatio: 3,
      modIndex: 220,
      volume: 0.035,
    });
  } catch {
    // Ignore autoplay restrictions
  }
}

/**
 * Crisp retro menu tick for modal opens and switch toggles.
 */
export function playMenuTick(enabled: boolean): void {
  if (!enabled) return;
  try {
    playFmNote({
      freq: 880,
      endFreq: 660,
      duration: 0.045,
      modRatio: 1.5,
      modIndex: 140,
      volume: 0.04,
      carrierType: "triangle",
    });
  } catch {
    // Ignore autoplay restrictions
  }
}

/**
 * Iconic arcade "SEGA-style" multi-voice chord chime + rising power-up arpeggio.
 */
export function playPressStartChime(enabled: boolean): void {
  if (!enabled) return;
  try {
    // Multi-voice FM chord (C4 - E4 - G4 - C5)
    const chord = [261.63, 329.63, 392.0, 523.25];
    chord.forEach((freq) => {
      playFmNote({
        freq,
        duration: 0.42,
        delay: 0,
        modRatio: 2,
        modIndex: 180,
        volume: 0.04,
      });
    });

    // Rising 16-bit power-up arpeggio
    const arp = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    arp.forEach((freq, idx) => {
      playFmNote({
        freq,
        duration: 0.14,
        delay: 0.14 + idx * 0.06,
        modRatio: 2.5,
        modIndex: 260,
        volume: 0.045,
      });
    });
  } catch {
    // Ignore autoplay restrictions
  }
}

// 16-step dark cyberpunk chiptune pattern (C minor, ~128 BPM)
const BASS_PATTERN = [
  65.41, 0, 65.41, 65.41, // C2
  77.78, 0, 77.78, 98.0, // Eb2, G2
  58.27, 0, 58.27, 58.27, // Bb1
  49.0, 0, 58.27, 65.41, // G1, Bb1, C2
];

const ARP_PATTERN = [
  261.63, 311.13, 392.0, 466.16, // C4, Eb4, G4, Bb4
  523.25, 466.16, 392.0, 311.13, // C5, Bb4, G4, Eb4
  233.08, 293.66, 349.23, 466.16, // Bb3, D4, F4, Bb4
  392.0, 311.13, 293.66, 261.63, // G4, Eb4, D4, C4
];

function tickBgmStep(): void {
  const audioCtx = getCtx();
  if (!audioCtx || audioCtx.state !== "running") return;

  const step = bgmStep % 16;
  bgmStep += 1;

  // FM Sawtooth/Square Bass
  const bassFreq = BASS_PATTERN[step];
  if (bassFreq > 0) {
    playFmNote({
      freq: bassFreq,
      duration: 0.11,
      modRatio: 1,
      modIndex: 95,
      volume: 0.042,
      carrierType: "sawtooth",
    });
  }

  // FM Cyberpunk Arpeggio
  const arpFreq = ARP_PATTERN[step];
  if (arpFreq > 0) {
    playFmNote({
      freq: arpFreq,
      duration: 0.095,
      modRatio: 3,
      modIndex: 130,
      volume: 0.024,
      carrierType: "square",
    });
  }

  // Crisp 16-bit Percussion
  if (step === 4 || step === 12) {
    playNoisePercussion("snare", 0.032);
  } else if (step % 2 === 1) {
    playNoisePercussion("hat", 0.015);
  }
}

export function startBgmLoop(): void {
  if (typeof window === "undefined") return;
  if (bgmTimer !== null) return;
  getCtx();
  bgmStep = 0;
  bgmTimer = window.setInterval(tickBgmStep, 118);
}

export function stopBgmLoop(): void {
  if (typeof window === "undefined") return;
  if (bgmTimer !== null) {
    window.clearInterval(bgmTimer);
    bgmTimer = null;
  }
}

export function isBgmPlaying(): boolean {
  return bgmTimer !== null;
}
