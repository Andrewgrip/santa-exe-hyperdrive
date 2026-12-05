// =====================================================
// ΜΟΥΣΙΚΗ ΚΑΙ ΗΧΟΙ — φτιάχνονται από τον κώδικα (Web Audio)
// Κανένα αρχείο mp3: κάθε νότα είναι ένας ταλαντωτής που «παίζει» για λίγο.
// Μουσική: synthwave σε La ελάσσονα, Am → F → C → G
// =====================================================
const STEPS_PER_BAR = 16;               // 16 «κουτάκια» σε κάθε μέτρο
const LOOKAHEAD = 0.12;                 // δευτερόλεπτα που προγραμματίζουμε από πριν
const TEMPO = { menu: 100, game: 118, boss: 136 };
const MUSIC_VOLUME = 0.32;
const SFX_VOLUME = 0.5;

// Συγχορδίες: [μπάσο, νότες για arpeggio] σε MIDI (69 = Λα)
const CHORDS = [
  [45, [69, 72, 76, 81]], // Am
  [41, [65, 69, 72, 77]], // F
  [48, [67, 72, 76, 79]], // C
  [43, [67, 71, 74, 79]], // G
];
// Μελωδία του boss (μία νότα ανά 2 κουτάκια, null = παύση)
const BOSS_LEAD = [81, null, 79, 81, 84, null, 83, 79, 81, null, 76, null, 79, 77, 76, null];

const midiToHz = (note) => 440 * 2 ** ((note - 69) / 12);

let ctx = null;
let master = null;
let musicBus = null;
let sfxBus = null;
let noiseBuffer = null;
let mode = "off";
let musicLevel = 1; // από τις ρυθμίσεις (0 = σιωπή, 1 = κανονικά)
let sfxLevel = 1;
let step = 0;
let nextStepTime = 0;
let muted = localStorage.getItem("muted") === "yes";
let laserVoice = null;

// Ο browser επιτρέπει ήχο μόνο μετά από κλικ/άγγιγμα: γι' αυτό ξεκινάμε εδώ
export function unlockAudio() {
  if (ctx) {
    ctx.resume();
    return;
  }
  ctx = new AudioContext();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 1;
  master.connect(ctx.destination);
  musicBus = gainNode(MUSIC_VOLUME * musicLevel, master);
  sfxBus = gainNode(SFX_VOLUME * sfxLevel, master);
  noiseBuffer = makeNoise();
  setInterval(scheduleMusic, 25);
}

export function setMusic(newMode) {
  if (mode === newMode) return;
  mode = newMode;
  if (ctx) nextStepTime = Math.max(nextStepTime, ctx.currentTime + 0.05);
}

export function toggleMute() {
  muted = !muted;
  localStorage.setItem("muted", muted ? "yes" : "no");
  if (master) master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.05);
  return muted;
}

export const isMuted = () => muted;

// Ένταση μουσικής και εφέ από το μενού ρυθμίσεων
export function setVolumes(music, sfx) {
  musicLevel = music;
  sfxLevel = sfx;
  if (!ctx) return;
  musicBus.gain.setTargetAtTime(MUSIC_VOLUME * music, ctx.currentTime, 0.05);
  sfxBus.gain.setTargetAtTime(SFX_VOLUME * sfx, ctx.currentTime, 0.05);
}

// ---------- Βοηθητικά ----------
function gainNode(value, destination) {
  const gain = ctx.createGain();
  gain.gain.value = value;
  gain.connect(destination);
  return gain;
}

function makeNoise() {
  const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

// Μία νότα: ταλαντωτής → (φίλτρο) → ένταση που σβήνει
function tone({ type = "sine", freq, to, at, length, volume, bus, filter }) {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, at + length);
  const env = ctx.createGain();
  env.gain.setValueAtTime(volume, at);
  env.gain.exponentialRampToValueAtTime(0.0001, at + length);
  let node = osc;
  if (filter) {
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = filter;
    osc.connect(lp);
    node = lp;
  }
  node.connect(env).connect(bus);
  osc.start(at);
  osc.stop(at + length + 0.05);
}

// Θόρυβος (για ντραμς, εκρήξεις, γυαλί)
function noise({ at, length, volume, bus, type = "highpass", freq = 1000 }) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  const env = ctx.createGain();
  env.gain.setValueAtTime(volume, at);
  env.gain.exponentialRampToValueAtTime(0.0001, at + length);
  src.connect(filter).connect(env).connect(bus);
  src.start(at);
  src.stop(at + length + 0.05);
}

// ---------- Μουσική ----------
function scheduleMusic() {
  if (mode === "off" || ctx.state !== "running") return;
  const stepLength = 60 / TEMPO[mode] / 4;
  // αν μείναμε πίσω (π.χ. μετά από παύση), δεν παίζουμε όλες τις χαμένες νότες μαζί
  if (nextStepTime < ctx.currentTime) nextStepTime = ctx.currentTime + 0.05;
  while (nextStepTime < ctx.currentTime + LOOKAHEAD) {
    playStep(step, nextStepTime, stepLength);
    nextStepTime += stepLength;
    step = (step + 1) % (STEPS_PER_BAR * CHORDS.length);
  }
}

function playStep(index, at, stepLength) {
  const beat = index % STEPS_PER_BAR;
  const [bass, arp] = CHORDS[Math.floor(index / STEPS_PER_BAR)];
  const full = mode !== "menu";

  // Αρπίσματα: συνέχεια, σε όλα τα modes
  tone({ type: "square", freq: midiToHz(arp[index % 4] + (beat >= 8 ? 12 : 0)), at, length: stepLength * 0.9, volume: 0.05, bus: musicBus, filter: full ? 3000 : 1400 });

  // Μπάσο: κάθε όγδοο, με «οκτάβα πάνω-κάτω»
  if (beat % 2 === 0) {
    const octave = beat % 4 === 2 ? 12 : 0;
    tone({ type: "sawtooth", freq: midiToHz(bass + octave), at, length: stepLength * 1.8, volume: full ? 0.22 : 0.12, bus: musicBus, filter: 600 });
  }
  if (!full) return;

  // Kick (κάθε χτύπος), snare (2 και 4), hi-hat (όγδοα)
  if (beat % 4 === 0) tone({ freq: 150, to: 40, at, length: 0.25, volume: 0.9, bus: musicBus });
  if (beat === 4 || beat === 12) noise({ at, length: 0.18, volume: 0.35, bus: musicBus, freq: 1800 });
  if (beat % 2 === 0) noise({ at, length: 0.04, volume: 0.12, bus: musicBus, freq: 7000 });

  // Boss: επιθετική μελωδία από πάνω
  if (mode === "boss" && beat % 2 === 0) {
    const note = BOSS_LEAD[beat / 2 + (Math.floor(index / STEPS_PER_BAR) % 2) * 8];
    if (note) tone({ type: "sawtooth", freq: midiToHz(note), at, length: stepLength * 1.9, volume: 0.09, bus: musicBus, filter: 2500 });
  }
}

// ---------- Ήχοι ----------
function now() {
  return ctx && ctx.state === "running" ? ctx.currentTime : null;
}

const SOUNDS = {
  shoot: (t) => tone({ type: "triangle", freq: 1200, to: 500, at: t, length: 0.08, volume: 0.12, bus: sfxBus }),
  smash: (t) => noise({ at: t, length: 0.25, volume: 0.4, bus: sfxBus, type: "bandpass", freq: 1500 }),
  hit: (t) => {
    tone({ type: "sawtooth", freq: 300, to: 60, at: t, length: 0.4, volume: 0.35, bus: sfxBus, filter: 1200 });
    noise({ at: t, length: 0.3, volume: 0.5, bus: sfxBus, type: "lowpass", freq: 900 });
  },
  gift: (t) => [76, 79, 84, 88].forEach((n, i) => tone({ type: "triangle", freq: midiToHz(n), at: t + i * 0.05, length: 0.2, volume: 0.18, bus: sfxBus })),
  shield: (t) => tone({ type: "sine", freq: 200, to: 900, at: t, length: 0.4, volume: 0.3, bus: sfxBus }),
  ghost: (t) => {
    tone({ type: "sine", freq: 600, to: 150, at: t, length: 0.7, volume: 0.25, bus: sfxBus });
    noise({ at: t, length: 0.6, volume: 0.2, bus: sfxBus, type: "bandpass", freq: 600 });
  },
  powerup: (t) => [72, 76, 79, 84, 88, 91].forEach((n, i) => tone({ type: "square", freq: midiToHz(n), at: t + i * 0.04, length: 0.15, volume: 0.08, bus: sfxBus, filter: 4000 })),
  boss: (t) => [40, 41, 46].forEach((n) => tone({ type: "sawtooth", freq: midiToHz(n), to: midiToHz(n - 12), at: t, length: 1.6, volume: 0.25, bus: sfxBus, filter: 800 })),
  explosion: (t) => {
    noise({ at: t, length: 1.2, volume: 0.8, bus: sfxBus, type: "lowpass", freq: 700 });
    tone({ freq: 120, to: 30, at: t, length: 1, volume: 0.8, bus: sfxBus });
  },
  shatter: (t) => {
    noise({ at: t, length: 0.6, volume: 0.6, bus: sfxBus, freq: 4000 });
    [96, 100, 103, 108].forEach((n, i) => tone({ type: "sine", freq: midiToHz(n), at: t + i * 0.03, length: 0.5, volume: 0.1, bus: sfxBus }));
  },
  victory: (t) => [69, 72, 76, 81, 76, 81].forEach((n, i) => tone({ type: "square", freq: midiToHz(n), at: t + i * 0.15, length: i === 5 ? 0.9 : 0.2, volume: 0.12, bus: sfxBus, filter: 3500 })),
  gameover: (t) => [69, 65, 62, 57].forEach((n, i) => tone({ type: "sawtooth", freq: midiToHz(n), at: t + i * 0.25, length: 0.4, volume: 0.15, bus: sfxBus, filter: 1500 })),
  button: (t) => {
    tone({ freq: 90, to: 40, at: t, length: 0.3, volume: 0.8, bus: sfxBus });
    noise({ at: t, length: 0.1, volume: 0.3, bus: sfxBus, freq: 3000 });
  },
  // το ξωτικό φωνάζει: γρήγορες, ψηλές, ανήσυχες νότες
  // συναγερμός: σειρήνα δύο νοτών
  alarm: (t) => {
    for (let i = 0; i < 6; i++) tone({ type: "square", freq: i % 2 ? 660 : 880, at: t + i * 0.3, length: 0.28, volume: 0.12, bus: sfxBus, filter: 2500 });
  },
  glitch: (t) => {
    for (let i = 0; i < 6; i++) tone({ type: "square", freq: 100 + Math.random() * 1500, at: t + i * 0.04, length: 0.04, volume: 0.1, bus: sfxBus });
  },
};

export function play(name) {
  const t = now();
  if (t !== null) SOUNDS[name](t);
}

// Το λέιζερ βουίζει όσο είναι αναμμένο
export function setLaserSound(on) {
  if (!ctx || on === Boolean(laserVoice)) return;
  if (on) {
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.value = 110;
    const wobble = ctx.createOscillator();
    wobble.frequency.value = 30;
    const wobbleDepth = gainNode(25, osc.frequency);
    wobble.connect(wobbleDepth);
    const env = gainNode(0, sfxBus);
    env.gain.setTargetAtTime(0.12, ctx.currentTime, 0.03);
    const lp = ctx.createBiquadFilter();
    lp.frequency.value = 1800;
    osc.connect(lp).connect(env);
    osc.start();
    wobble.start();
    laserVoice = { osc, wobble, env };
  } else {
    const { osc, wobble, env } = laserVoice;
    env.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
    osc.stop(ctx.currentTime + 0.2);
    wobble.stop(ctx.currentTime + 0.2);
    laserVoice = null;
  }
}
