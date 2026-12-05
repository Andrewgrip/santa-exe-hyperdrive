// =====================================================
// ΧΕΙΡΙΣΤΗΡΙΑ ΑΦΗΣ (για κινητά και tablet)
//   Αριστερή μεριά: joystick — εμφανίζεται όπου ακουμπήσεις
//   Δεξιά: κουμπιά LASER (όσο το κρατάς), SHIELD, GHOST
// =====================================================
const JOYSTICK_RADIUS = 60; // px: πόσο σέρνεις το δάχτυλο για «τέρμα»

// Οθόνη αφής χωρίς ακριβές ποντίκι = κινητό / tablet
export const isTouchDevice = matchMedia("(pointer: coarse)").matches;

// x, y από -1 ως 1 (πού σπρώχνει το joystick), laser: κρατάς το κουμπί
export const touch = { x: 0, y: 0, laser: false };

export function setupTouchControls({ onShield, onGhost }) {
  if (!isTouchDevice) return;
  document.getElementById("touch-controls").classList.remove("hidden");
  setupJoystick();
  setupButtons(onShield, onGhost);
}

function setupJoystick() {
  const pad = document.getElementById("touch-pad");
  const base = document.getElementById("joystick");
  const knob = document.getElementById("joystick-knob");
  let fingerId = null;
  let startX = 0;
  let startY = 0;

  pad.addEventListener("pointerdown", (e) => {
    fingerId = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    base.style.left = `${startX}px`;
    base.style.top = `${startY}px`;
    base.classList.remove("hidden");
    pad.setPointerCapture(e.pointerId);
  });

  pad.addEventListener("pointermove", (e) => {
    if (e.pointerId !== fingerId) return;
    let dx = e.clientX - startX;
    let dy = e.clientY - startY;
    const length = Math.hypot(dx, dy);
    if (length > JOYSTICK_RADIUS) {
      dx *= JOYSTICK_RADIUS / length;
      dy *= JOYSTICK_RADIUS / length;
    }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    touch.x = dx / JOYSTICK_RADIUS;
    touch.y = -dy / JOYSTICK_RADIUS; // στην οθόνη το «πάνω» είναι αρνητικό y
  });

  const release = (e) => {
    if (e.pointerId !== fingerId) return;
    fingerId = null;
    touch.x = 0;
    touch.y = 0;
    knob.style.transform = "";
    base.classList.add("hidden");
  };
  pad.addEventListener("pointerup", release);
  pad.addEventListener("pointercancel", release);
}

function setupButtons(onShield, onGhost) {
  const laser = document.getElementById("touch-laser");
  laser.addEventListener("pointerdown", () => { touch.laser = true; });
  ["pointerup", "pointercancel", "pointerleave"].forEach((type) =>
    laser.addEventListener(type, () => { touch.laser = false; })
  );
  document.getElementById("touch-shield").addEventListener("pointerdown", onShield);
  document.getElementById("touch-ghost").addEventListener("pointerdown", onGhost);
}

// Τα κουμπιά δείχνουν τα ίδια με τον πίνακα δυνάμεων (READY / ON / 5s, ζέστη λέιζερ)
export function syncTouchButtons() {
  if (!isTouchDevice) return;
  document.getElementById("touch-shield-status").textContent = document.getElementById("shield-status").textContent;
  document.getElementById("touch-ghost-status").textContent = document.getElementById("ghost-status").textContent;
  document.getElementById("touch-heat").style.transform = document.getElementById("laser-heat").style.transform;
}
