// =====================================================
// ΦΩΝΗΤΙΚΕΣ ΕΝΤΟΛΕΣ (μικρόφωνο) — ενεργοποιείται από τις ρυθμίσεις: VOICE CONTROL
//   «ΛΕΪΖΕΡ» / «ΦΩΤΙΑ» / «ΡΙΞΕ» → λέιζερ για λίγο
//   «ΑΣΠΙΔΑ»                  → ασπίδα
//   «ΑΟΡΑΤΟΣ» / «ΦΑΝΤΑΣΜΑ»    → αόρατος
// Χρησιμοποιεί την αναγνώριση ομιλίας του browser (Chrome / Edge).
// =====================================================
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const LASER_TIME = 1500; // χιλιοστά του δευτερολέπτου που κρατάει το λέιζερ με μία εντολή
const RESTART_DELAY = 300;
const COMMANDS = [
  { action: "laser", label: "LASER", words: ["λειζερ", "φωτια", "ριξε", "laser", "fire"] },
  { action: "shield", label: "SHIELD", words: ["ασπιδα", "shield"] },
  { action: "ghost", label: "GHOST", words: ["αορατ", "φαντασμα", "ghost", "invisible"] },
];

const status = document.getElementById("voice-status");
let recognition = null;
let enabled = false;
let laserUntil = 0;
let handlers = { onShield: () => {}, onGhost: () => {} };
let fired = new Map(); // ποιες εντολές εκτελέστηκαν ήδη σε κάθε φράση (για να μη γίνουν δύο φορές)

// true όσο κρατάει το λέιζερ που ζήτησες με τη φωνή
export const voiceLaser = () => performance.now() < laserUntil;

// Ποιο κουμπί κάνει τι (ίδια με τα κουμπιά αφής: SHIELD και GHOST)
export function setupVoice(newHandlers) {
  handlers = newHandlers;
}

function showStatus(text, heard = false) {
  status.textContent = text;
  status.classList.remove("hidden");
  status.classList.toggle("heard", heard);
}

// «Λέιζερ!» → «λειζερ»: χωρίς τόνους και κεφαλαία, για να ταιριάζει πιο εύκολα
function simplify(text) {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

function run(command) {
  if (command.action === "laser") laserUntil = performance.now() + LASER_TIME;
  if (command.action === "shield") handlers.onShield();
  if (command.action === "ghost") handlers.onGhost();
  showStatus(`🎤 ${command.label}!`, true);
  setTimeout(() => { if (enabled) showStatus("🎤 VOICE: ON"); }, 900);
}

function onResult(event) {
  for (let i = event.resultIndex; i < event.results.length; i++) {
    const heard = simplify(event.results[i][0].transcript);
    const done = fired.get(i) ?? new Set();
    COMMANDS.forEach((command) => {
      if (done.has(command.action) || !command.words.some((word) => heard.includes(word))) return;
      done.add(command.action);
      run(command);
    });
    fired.set(i, done);
  }
}

function createRecognition() {
  const r = new Recognition();
  r.lang = "el-GR";
  r.continuous = true;
  r.interimResults = true; // ακούει πριν τελειώσεις τη λέξη → πιο γρήγορη αντίδραση
  r.onresult = onResult;
  r.onerror = (event) => {
    if (event.error === "not-allowed" || event.error === "service-not-allowed") {
      enabled = false;
      showStatus("🎤 ΔΕΝ ΕΠΙΤΡΑΠΗΚΕ ΤΟ ΜΙΚΡΟΦΩΝΟ");
    }
  };
  // ο browser σταματάει να ακούει μετά από λίγη ησυχία → ξαναξεκινάμε
  r.onend = () => {
    fired = new Map();
    if (enabled) setTimeout(() => { if (enabled) listen(); }, RESTART_DELAY);
  };
  return r;
}

function listen() {
  try {
    recognition.start();
  } catch {
    // ήδη ακούει — εντάξει
  }
}

export function setVoiceEnabled(on) {
  if (on === enabled) return;
  enabled = on;
  if (!on) {
    status.classList.add("hidden");
    if (recognition) recognition.stop();
    return;
  }
  if (!Recognition) {
    enabled = false;
    showStatus("🎤 VOICE: ΔΕΝ ΥΠΑΡΧΕΙ ΣΕ ΑΥΤΟΝ ΤΟΝ BROWSER (ΔΟΚΙΜΑΣΕ CHROME)");
    return;
  }
  recognition = recognition ?? createRecognition();
  fired = new Map();
  listen();
  showStatus("🎤 VOICE: ON");
}
