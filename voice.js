// =====================================================
// ΦΩΝΗΤΙΚΕΣ ΕΝΤΟΛΕΣ (μικρόφωνο), στα αγγλικά — κουμπί 🎤 VOICE ή ρυθμίσεις: VOICE CONTROL
//   "LASER" / "FIRE" → λέιζερ για λίγο
//   "SHIELD"         → ασπίδα
//   "GHOST"          → αόρατος
// Χρησιμοποιεί την αναγνώριση ομιλίας του browser (Chrome / Edge).
// =====================================================
import { createDanMode, DAN_PHRASES } from "./danmode.js";

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const LANG = "en-US";
const LASER_TIME = 1500; // χιλιοστά του δευτερολέπτου που κρατάει το λέιζερ με μία εντολή
const MIC_BOOST = 3;     // πόσο δυναμώνει τη φωνή σου πριν την ακούσει (για να μη χρειάζεται να φωνάζεις)
const ALTERNATIVES = 5;  // ο browser δίνει 5 «μαντεψιές» για το τι είπες — κοιτάμε όλες
// Και λέξεις που μοιάζουν, γιατί έτσι τις «ακούει» καμιά φορά ο browser
const COMMANDS = [
  { action: "laser", label: "LASER", words: ["laser", "lasers", "lazer", "lazers", "fire", "fired", "fires", "shoot"] },
  { action: "shield", label: "SHIELD", words: ["shield", "shields", "sheild", "shielded", "she'll"] },
  { action: "ghost", label: "GHOST", words: ["ghost", "ghosts", "ghosted", "host", "coast"] },
];

const status = document.getElementById("voice-status");
let recognition = null;
let mic = null; // { context, stream, track }: το μικρόφωνο περνάει από «ενισχυτή» (Web Audio)
let enabled = false;
let laserUntil = 0;
let handlers = { onShield: () => {}, onGhost: () => {}, onInfinite: () => {} };
// πόσες φορές έχει ήδη εκτελεστεί κάθε εντολή σε κάθε φράση (για να μη γίνει δύο φορές
// όσο ο browser «διορθώνει» αυτό που άκουσε — αλλά «shield… shield» = δύο φορές)
let fired = new Map();

// true όσο κρατάει το λέιζερ που ζήτησες με τη φωνή
export const voiceLaser = () => performance.now() < laserUntil;

// Τι κάνουν SHIELD και GHOST (ίδια με τα κουμπιά αφής)
export function setupVoice(newHandlers) {
  handlers = newHandlers;
}

function showStatus(text, heard = false) {
  status.textContent = text;
  status.classList.remove("hidden");
  status.classList.toggle("heard", heard);
}

const readyText = () => `🎤 VOICE: ON${recognition?.processLocally ? " (FAST)" : ""}${danMode.isActive() ? " · ⚡ DAN MODE" : ""}`;

// Μήνυμα για λίγο και μετά πάλι «VOICE: ON»
function flashStatus(text) {
  showStatus(text, true);
  setTimeout(() => { if (enabled) showStatus(readyText()); }, 1200);
}

// ⚡ DAN MODE: μυστικά κόλπα (danmode.js)
const danMode = createDanMode({
  commands: COMMANDS,
  onInfinite: (action, on) => handlers.onInfinite(action, on),
  say: flashStatus,
});

function run(command) {
  if (command.action === "laser") laserUntil = performance.now() + LASER_TIME;
  if (command.action === "shield") handlers.onShield();
  if (command.action === "ghost") handlers.onGhost();
  flashStatus(`🎤 ${command.label}!`);
}

// Πόσες φορές υπάρχει η εντολή μέσα σε αυτό που άκουσε
function countIn(text, command) {
  return text.toLowerCase().split(/[^a-z']+/).filter((word) => command.words.includes(word)).length;
}

function onResult(event) {
  for (let i = event.resultIndex; i < event.results.length; i++) {
    const guesses = Array.from(event.results[i], (guess) => guess.transcript);
    const isCheat = guesses.some((text) => danMode.handle(text)); // "infinity laser" ≠ σκέτο "laser"
    COMMANDS.forEach((command) => {
      const key = `${i}:${command.action}`;
      const count = Math.max(...guesses.map((text) => countIn(text, command)));
      if (count <= (fired.get(key) ?? 0)) return;
      fired.set(key, count);
      if (!isCheat) run(command); // με το που ακούει τη λέξη — δεν περιμένει να τελειώσεις τη φράση
    });
  }
}

function createRecognition() {
  const r = new Recognition();
  r.lang = LANG;
  r.continuous = true;
  r.interimResults = true; // αποτελέσματα ΠΡΙΝ τελειώσεις → πιο γρήγορη αντίδραση
  r.maxAlternatives = ALTERNATIVES;
  // Νέοι browsers: «περίμενε αυτές τις λέξεις» → τις πιάνει πιο σίγουρα
  if (window.SpeechRecognitionPhrase) {
    try {
      const words = [...COMMANDS.map((command) => command.label.toLowerCase()), ...DAN_PHRASES];
      r.phrases = words.map((phrase) => new window.SpeechRecognitionPhrase(phrase, 10));
    } catch {
      // δεν υποστηρίζεται — δουλεύει και χωρίς
    }
  }
  r.onresult = onResult;
  r.onerror = (event) => {
    if (event.error === "phrases-not-supported") r.phrases = [];
    if (event.error === "not-allowed" || event.error === "service-not-allowed") {
      enabled = false;
      document.body.classList.remove("voice-on");
      showStatus("🎤 ΔΕΝ ΕΠΙΤΡΑΠΗΚΕ ΤΟ ΜΙΚΡΟΦΩΝΟ");
    }
  };
  // ο browser σταματάει να ακούει μετά από λίγη ησυχία → ξαναξεκινάμε ΑΜΕΣΩΣ (χωρίς κενό που χάνει λέξεις)
  r.onend = () => {
    fired = new Map();
    if (enabled) listen();
  };
  return r;
}

// Αν ο browser μπορεί να ακούει ΜΕΣΑ στον υπολογιστή (χωρίς internet), είναι πολύ πιο γρήγορο
async function preferOnDevice(r) {
  try {
    if (!Recognition.available) return;
    const options = { langs: [LANG], processLocally: true };
    let state = await Recognition.available(options);
    if (state === "downloadable") state = (await Recognition.install(options)) ? "available" : state;
    if (state === "available") r.processLocally = true;
  } catch {
    // δεν το έχει αυτός ο browser — ακούμε μέσω internet
  }
}

// Μικρόφωνο → ενισχυτής ×3 → αναγνώριση. Με καθάρισμα θορύβου και ηχούς (η μουσική του παιχνιδιού).
async function openBoostedMic() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
    const context = new AudioContext();
    const boost = context.createGain();
    boost.gain.value = MIC_BOOST;
    const output = context.createMediaStreamDestination();
    context.createMediaStreamSource(stream).connect(boost).connect(output);
    return { context, stream, track: output.stream.getAudioTracks()[0] };
  } catch {
    return null; // χωρίς ενίσχυση — ο browser ακούει μόνος του το μικρόφωνο
  }
}

function closeMic() {
  if (!mic) return;
  mic.stream.getTracks().forEach((track) => track.stop());
  mic.context.close();
  mic = null;
}

// ο ήχος του browser ξεκινάει μόνο μετά από κλικ / πλήκτρο
const wakeMic = () => mic?.context.resume();
addEventListener("pointerdown", wakeMic);
addEventListener("keydown", wakeMic);

function listen() {
  try {
    // Νέοι Chrome: ακούει το ενισχυμένο μικρόφωνο. Παλιοί: αγνοούν το track και ακούνε κανονικά.
    if (mic?.context.state === "running") recognition.start(mic.track);
    else recognition.start();
  } catch (error) {
    if (error.name === "InvalidStateError") return; // ήδη ακούει — εντάξει
    try {
      recognition.start(); // δεν δέχτηκε το ενισχυμένο μικρόφωνο → κανονικά
    } catch {
      // ήδη ακούει
    }
  }
}

export async function setVoiceEnabled(on) {
  if (on === enabled) return;
  enabled = on;
  document.body.classList.toggle("voice-on", on);
  if (!on) {
    status.classList.add("hidden");
    if (recognition) recognition.abort();
    closeMic(); // κλείνει το μικρόφωνο εντελώς
    return;
  }
  if (!Recognition) {
    enabled = false;
    showStatus("🎤 VOICE: ΔΕΝ ΥΠΑΡΧΕΙ ΣΕ ΑΥΤΟΝ ΤΟΝ BROWSER (ΔΟΚΙΜΑΣΕ CHROME)");
    return;
  }
  showStatus("🎤 VOICE: ...");
  if (!recognition) {
    recognition = createRecognition();
    await preferOnDevice(recognition);
  }
  mic = mic ?? (await openBoostedMic());
  if (!enabled) {
    closeMic();
    return;
  }
  fired = new Map();
  listen();
  showStatus(readyText());
}
