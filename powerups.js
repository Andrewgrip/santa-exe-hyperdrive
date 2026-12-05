// =====================================================
// POWER-UPS ΚΑΙ COMBO
//   ⭐ χρυσό αστέρι → μια δύναμη για λίγα δευτερόλεπτα
//   COMBO: σπας/μαζεύεις συνέχεια → οι πόντοι πολλαπλασιάζονται
// =====================================================
import * as THREE from "three";

const POWERUP_TIME = 8;    // δευτερόλεπτα που κρατάει μια δύναμη
const COMBO_WINDOW = 3;    // δευτερόλεπτα για το επόμενο χτύπημα, αλλιώς το combo χάνεται
const COMBO_STEP = 5;      // κάθε 5 χτυπήματα ο πολλαπλασιαστής ανεβαίνει
const MAX_MULTIPLIER = 5;

export const POWERUP_NAMES = {
  triple: "TRIPLE SHOT",
  rapid: "RAPID FIRE",
  magnet: "MAGNET",
  life: "+1 ΖΩΗ",
};

// Το χρυσό αστέρι που μαζεύεις
export function createPowerupStar() {
  const star = new THREE.Group();
  const geometry = new THREE.IcosahedronGeometry(0.8, 0);
  star.add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: 0xffd600 })));
  star.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry), new THREE.LineBasicMaterial({ color: 0xffffff })));
  star.add(new THREE.Mesh(
    new THREE.SphereGeometry(1.3, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xffab00, transparent: true, opacity: 0.25 })
  ));
  return star;
}

// ui: { name, bar } — δείχνει ποια δύναμη έχεις και πόσος χρόνος μένει
export function createPowerups(ui) {
  let active = null;
  let timeLeft = 0;

  function render() {
    ui.box.classList.toggle("hidden", !active);
    if (!active) return;
    ui.name.textContent = POWERUP_NAMES[active];
    ui.bar.style.transform = `scaleX(${timeLeft / POWERUP_TIME})`;
  }

  // Διαλέγει τυχαία δύναμη. Το «life» το χειρίζεται το παιχνίδι (δεν έχει διάρκεια).
  function activate() {
    const kinds = Object.keys(POWERUP_NAMES);
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    if (kind !== "life") {
      active = kind;
      timeLeft = POWERUP_TIME;
    }
    render();
    return kind;
  }

  function update(dt) {
    if (!active) return;
    timeLeft -= dt;
    if (timeLeft <= 0) active = null;
    render();
  }

  function reset() {
    active = null;
    render();
  }

  return { activate, update, reset, has: (kind) => active === kind };
}

// el: το στοιχείο που δείχνει «x3 COMBO 12»
export function createCombo(el) {
  let count = 0;
  let timer = 0;

  const multiplier = () => Math.min(1 + Math.floor(count / COMBO_STEP), MAX_MULTIPLIER);

  function render() {
    el.classList.toggle("hidden", count < 2);
    el.textContent = `x${multiplier()} COMBO ${count}`;
    el.classList.remove("pop");
    void el.offsetWidth; // ξαναξεκινά το «σκάσιμο»
    el.classList.add("pop");
  }

  // Ένα ακόμα χτύπημα. Επιστρέφει τον πολλαπλασιαστή για τους πόντους του.
  function hit() {
    count += 1;
    timer = COMBO_WINDOW;
    render();
    return multiplier();
  }

  function update(dt) {
    if (count === 0) return;
    timer -= dt;
    if (timer <= 0) reset();
  }

  function reset() {
    count = 0;
    el.classList.add("hidden");
  }

  return { hit, update, reset };
}
