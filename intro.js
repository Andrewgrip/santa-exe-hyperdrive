// =====================================================
// ΕΙΣΑΓΩΓΗ: ο Βασίλης πάτησε το κουμπί...
//   1. η οθόνη «κρασάρει»
//   2. ένα ξωτικό φωνάζει — πολύ αργά
//   3. warp μέσα στο ψηφιακό τούνελ → αρχίζει το παιχνίδι
// Κλικ / άγγιγμα / πλήκτρο = προσπέραση
// =====================================================
import { play } from "./audio.js";

const TYPE_SPEED = 28; // ms ανά γράμμα

// [ποιος μιλάει, κείμενο, πόσα ms μένει στην οθόνη]
const LINES = [
  ["system", "⚠ SANTA.EXE HAS STOPPED RESPONDING", 900],
  ["elf", "ΒΑΣΙΛΗ!!! ΣΟΥ ΕΙΠΑ ΝΑ ΜΗΝ ΤΟ ΠΑΤΗΣΕΙΣ!", 1300],
  ["system", "ΤΑ ΧΡΙΣΤΟΥΓΕΝΝΑ ΑΝΕΒΑΙΝΟΥΝ ΣΤΟ ΔΙΑΔΙΚΤΥΟ...", 1000],
];
const WARP_TIME = 1400; // ms που επιταχύνει το τούνελ

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// onWarp(0..1): το παιχνίδι επιταχύνει το τούνελ όσο μεγαλώνει ο αριθμός
export async function playIntro({ onWarp }) {
  const box = document.getElementById("intro");
  const speaker = document.getElementById("intro-speaker");
  const text = document.getElementById("intro-text");
  let skipped = false;
  const skip = () => { skipped = true; };
  // λίγο αργότερα, για να μη μετρήσει το ίδιο το κλικ στο κουμπί ως προσπέραση
  setTimeout(() => {
    addEventListener("pointerdown", skip, { once: true });
    addEventListener("keydown", skip, { once: true });
  }, 300);

  box.classList.remove("hidden");
  document.body.classList.add("glitch");
  play("glitch");

  for (const [who, line, hold] of LINES) {
    if (skipped) break;
    box.dataset.who = who;
    speaker.textContent = who === "elf" ? "🧝 ΞΩΤΙΚΟ" : "SYSTEM";
    // γράμμα-γράμμα, με βάση τον πραγματικό χρόνο (οι μικρές αναμονές του browser δεν είναι ακριβείς)
    const typingStart = performance.now();
    let shown = 0;
    while (!skipped && shown < line.length) {
      shown = Math.floor((performance.now() - typingStart) / TYPE_SPEED);
      text.textContent = line.slice(0, shown);
      await sleep(16);
    }
    if (who === "elf") play("hit");
    await sleep(skipped ? 0 : hold);
    document.body.classList.remove("glitch"); // η «κρασαρισμένη» οθόνη μόνο στην αρχή
  }
  box.classList.add("hidden");

  // Warp
  const start = performance.now();
  while (!skipped && performance.now() - start < WARP_TIME) {
    onWarp((performance.now() - start) / WARP_TIME);
    await sleep(16);
  }
  onWarp(0);
  removeEventListener("pointerdown", skip);
  removeEventListener("keydown", skip);
}
