// =====================================================
// ΔΥΝΑΜΕΙΣ ΤΟΥ ΕΛΚΗΘΡΟΥ
//   ✋ ΛΕΙΖΕΡ: όσο κρατάς την παλάμη ανοιχτή. Ζεσταίνεται — αν υπερθερμανθεί, σβήνει.
//   ✊ ΑΣΠΙΔΑ: σε προστατεύει για λίγο, μετά θέλει χρόνο να ξαναγεμίσει.
//   ✊✊ ΑΟΡΑΤΟΣ: ο boss δεν σε βλέπει, δεν ρίχνει και δεν σε πετυχαίνει.
// =====================================================
import * as THREE from "three";

const LASER_LENGTH = 70;
const LASER_HEAT_RATE = 0.4;    // πόσο ζεσταίνεται το δευτερόλεπτο
const LASER_COOL_RATE = 0.3;    // πόσο κρυώνει το δευτερόλεπτο
const LASER_RESTART_HEAT = 0.3; // μετά από υπερθέρμανση, ξαναδουλεύει κάτω από αυτό
const LASER_WIDTH = 0.9;        // πόσο «φαρδύ» είναι για να πετύχει
const SHIELD_TIME = 3;
const SHIELD_COOLDOWN = 8;
const GHOST_TIME = 4;
const GHOST_COOLDOWN = 12;
const GHOST_OPACITY = 0.2;

function createLaser() {
  const laser = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.1, LASER_LENGTH, 8),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  const glow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.35, LASER_LENGTH, 12),
    new THREE.MeshBasicMaterial({ color: 0xffd600, transparent: true, opacity: 0.5 })
  );
  laser.add(core, glow);
  laser.rotation.x = Math.PI / 2; // ο κύλινδρος γυρίζει να κοιτάει μπροστά
  laser.visible = false;
  return laser;
}

function createShield() {
  const shield = new THREE.Group();
  shield.add(new THREE.Mesh(
    new THREE.SphereGeometry(2.3, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0x00e676, transparent: true, opacity: 0.18 })
  ));
  shield.add(new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(2.35, 1)),
    new THREE.LineBasicMaterial({ color: 0x69f0ae })
  ));
  shield.visible = false;
  return shield;
}

export function createAbilities({ scene, player, ui }) {
  const laser = createLaser();
  const shield = createShield();
  scene.add(laser, shield);

  let heat = 0;
  let overheated = false;
  let laserOn = false;
  let shieldTime = 0;
  let shieldCooldown = 0;
  let ghostTime = 0;
  let ghostCooldown = 0;
  // DAN MODE (κόλπο με τη φωνή): δυνάμεις που κρατάνε για πάντα — δες danmode.js
  const endless = { laser: false, shield: false, ghost: false };

  // Για να γίνεται διάφανο, κάθε υλικό του έλκηθρου πρέπει να επιτρέπει διαφάνεια
  const sleighMaterials = [];
  player.traverse((part) => {
    if (part.material && !sleighMaterials.includes(part.material)) sleighMaterials.push(part.material);
  });
  sleighMaterials.forEach((m) => { m.transparent = true; });

  function setSleighOpacity(opacity) {
    sleighMaterials.forEach((m) => { m.opacity = opacity; });
  }

  // Μετράει αντίστροφα ένα «διάρκεια → επαναφόρτιση» ζευγάρι
  function tick(time, cooldown, length, dt) {
    if (time > 0) {
      time -= dt;
      if (time <= 0) cooldown = length;
    } else if (cooldown > 0) {
      cooldown -= dt;
    }
    return [time, cooldown];
  }

  function statusText(time, cooldown, forever) {
    if (forever) return "∞";
    if (time > 0) return "ON";
    return cooldown > 0 ? `${Math.ceil(cooldown)}s` : "READY";
  }

  function updateUi() {
    ui.heat.style.transform = `scaleX(${heat})`;
    ui.heat.classList.toggle("overheated", overheated);
    ui.shield.textContent = statusText(shieldTime, shieldCooldown, endless.shield);
    ui.ghost.textContent = statusText(ghostTime, ghostCooldown, endless.ghost);
  }

  function tryShield() {
    if (shieldTime > 0 || shieldCooldown > 0) return false;
    shieldTime = SHIELD_TIME;
    return true;
  }

  function tryGhost() {
    if (ghostTime > 0 || ghostCooldown > 0) return false;
    ghostTime = GHOST_TIME;
    return true;
  }

  // DAN MODE: name = "laser" | "shield" | "ghost", on = για πάντα ή σταματάει αμέσως
  function setInfinite(name, on) {
    endless[name] = on;
    if (on) return;
    if (name === "shield") shieldTime = 0;
    if (name === "ghost") ghostTime = 0;
  }

  // wantsLaser: ο παίκτης κάνει ☝️ (ή κρατάει το E)
  function update(dt, wantsLaser) {
    laserOn = endless.laser || (wantsLaser && !overheated);
    if (endless.laser) {
      heat = 0; // το άπειρο λέιζερ δεν ζεσταίνεται ποτέ
      overheated = false;
    } else if (laserOn) {
      heat = Math.min(1, heat + LASER_HEAT_RATE * dt);
      if (heat >= 1) overheated = true;
    } else {
      heat = Math.max(0, heat - LASER_COOL_RATE * dt);
      if (heat < LASER_RESTART_HEAT) overheated = false;
    }
    laser.visible = laserOn;
    laser.position.set(player.position.x, player.position.y + 0.8, player.position.z - 1.5 - LASER_LENGTH / 2);
    laser.children[1].scale.setScalar(0.8 + Math.random() * 0.5); // τρέμει σαν ενέργεια

    if (endless.shield) shieldTime = SHIELD_TIME;
    if (endless.ghost) ghostTime = GHOST_TIME;
    [shieldTime, shieldCooldown] = tick(shieldTime, shieldCooldown, SHIELD_COOLDOWN, dt);
    [ghostTime, ghostCooldown] = tick(ghostTime, ghostCooldown, GHOST_COOLDOWN, dt);
    // αόρατος: σχεδόν διάφανο, με ένα ελαφρύ τρεμόπαιγμα
    setSleighOpacity(ghostTime > 0 ? GHOST_OPACITY + Math.random() * 0.1 : 1);
    shield.visible = shieldTime > 0;
    shield.position.copy(player.position).add(new THREE.Vector3(0, 0.8, 0));
    shield.rotation.y += dt * 2;

    updateUi();
  }

  // Πετυχαίνει το λέιζερ κάτι σε αυτή τη θέση;
  function laserHits(position, radius) {
    if (!laserOn || position.z > player.position.z) return false;
    const dx = position.x - laser.position.x;
    const dy = position.y - laser.position.y;
    return Math.hypot(dx, dy) < radius + LASER_WIDTH;
  }

  function reset() {
    heat = 0;
    overheated = false;
    laserOn = false;
    shieldTime = 0;
    shieldCooldown = 0;
    ghostTime = 0;
    ghostCooldown = 0;
    setSleighOpacity(1);
    laser.visible = false;
    shield.visible = false;
    updateUi();
  }

  return {
    update,
    tryShield,
    tryGhost,
    setInfinite,
    laserHits,
    reset,
    isShielded: () => shieldTime > 0,
    isGhost: () => ghostTime > 0,
    isLaserOn: () => laserOn,
  };
}
