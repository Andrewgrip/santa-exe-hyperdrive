// =====================================================
// BOSS: KRAMPUS.EXE — 3 φάσεις
//   ΦΑΣΗ 1: βεντάλιες από βολές + ακτίνα που σαρώνει
//   ΦΑΣΗ 2: + ασπίδα (σπάει μόνο με λέιζερ ☝️) + σπιράλ
//   ΦΑΣΗ 3: ΟΡΓΗ — σου ορμάει, όλα πιο γρήγορα, το τούνελ κοκκινίζει
// =====================================================
import * as THREE from "three";

const BOSS_HP = 100;
const BOSS_Z = -28;
const BOSS_ENTRY_Z = -170;
const BOSS_RADIUS = 4.2;
const BOSS_SIZE = 1.3;
const SNOWBALL_DAMAGE = 1;         // μικρό, γιατί οι χιονόμπαλες φεύγουν αυτόματα
const LASER_DPS = 10;              // ζημιά το δευτερόλεπτο από το λέιζερ
const BOSS_SHIELD_HP = 1.2;        // δευτερόλεπτα λέιζερ για να σπάσει η ασπίδα του
const BOSS_SHIELD_TIME = 6;
const HIT_POINTS = 100;
const SWEEP_WARN_TIME = 1.0;       // πόση ώρα σε προειδοποιεί πριν χτυπήσει η ακτίνα
const SWEEP_FIRE_TIME = 0.5;
const SWEEP_HALF_WIDTH = 1.2;      // πόσο κοντά στην ακτίνα = χτύπημα
const RAM_TIME = 2.2;
const DYING_TIME = 1.6;

// Επιθέσεις ανά φάση και πόση ανάσα αφήνει ανάμεσά τους
const ATTACKS = {
  1: { list: ["fan", "fan", "sweep"], pause: 1.6 },
  2: { list: ["fan", "sweep", "shield", "spiral"], pause: 1.2 },
  3: { list: ["spiral", "ram", "sweep", "fan"], pause: 0.8 },
};

function createBossMesh() {
  const boss = new THREE.Group();
  const coreMaterial = new THREE.MeshBasicMaterial({ color: 0x8b0000 });
  const coreGeometry = new THREE.IcosahedronGeometry(2.6, 1);
  const core = new THREE.Mesh(coreGeometry, coreMaterial);
  const edgeMaterial = new THREE.LineBasicMaterial({ color: 0xff00aa });
  core.add(new THREE.LineSegments(new THREE.EdgesGeometry(coreGeometry), edgeMaterial));
  boss.add(core);

  [-1, 1].forEach((side) => {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2.2, 8), new THREE.MeshBasicMaterial({ color: 0xff1744 }));
    horn.position.set(side * 1.6, 2.6, 0);
    horn.rotation.z = -side * 0.5;
    boss.add(horn);
  });

  const eyeMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
  [-0.8, 0.8].forEach((x) => {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.25, 0.2), eyeMaterial);
    eye.position.set(x, 0.5, 2.5);
    boss.add(eye);
  });

  const rings = [0, 1].map((i) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(4 + i * 0.8, 0.08, 8, 64),
      new THREE.MeshBasicMaterial({ color: i === 0 ? 0xff00aa : 0x7c4dff })
    );
    boss.add(ring);
    return ring;
  });

  const shield = new THREE.Mesh(
    new THREE.SphereGeometry(4.6, 32, 32),
    new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.25 })
  );
  shield.visible = false;
  boss.add(shield);

  return { boss, core, coreMaterial, edgeMaterial, eyeMaterial, rings, shield };
}

// Η ακτίνα που σαρώνει: μια λωρίδα σε όλο το πλάτος του τούνελ
function createSweepBeam() {
  const beam = new THREE.Mesh(
    new THREE.BoxGeometry(18, 1, 1),
    new THREE.MeshBasicMaterial({ color: 0xff1744, transparent: true, opacity: 0.3 })
  );
  beam.visible = false;
  return beam;
}

export function createBossFight({ scene, explode, shootAt, hurtPlayer, setTunnelStage, onDefeat, ui }) {
  const parts = createBossMesh();
  const { boss, coreMaterial, rings, shield } = parts;
  boss.visible = false;
  scene.add(boss);
  const beam = createSweepBeam();
  scene.add(beam);

  let phase = "off";   // off | enter | fight | dying | dead
  let stage = 1;
  let maxHp = BOSS_HP; // μεγαλύτερο στα δύσκολα levels
  let hp = BOSS_HP;
  let time = 0;
  let flashTimer = 0;
  let attackIndex = 0;
  let pauseTimer = 0;
  let action = null;   // η επίθεση που τρέχει τώρα
  let shieldHp = 0;
  let shieldTimer = 0;
  let dyingTimer = 0;
  const home = new THREE.Vector3(0, 0, BOSS_Z);

  function updateBar() {
    ui.bar.style.transform = `scaleX(${Math.max(hp, 0) / maxHp})`;
    ui.stage.textContent = stage === 3 ? "RAGE MODE" : `PHASE ${stage}`;
  }

  function start(hpScale = 1) {
    phase = "enter";
    stage = 1;
    maxHp = BOSS_HP * hpScale;
    hp = maxHp;
    action = null;
    pauseTimer = 1;
    boss.position.set(0, 0, BOSS_ENTRY_Z);
    boss.visible = true;
    shield.visible = false;
    coreMaterial.color.set(0x8b0000);
    ui.hud.classList.remove("hidden");
    updateBar();
    ui.say("⚠ KRAMPUS.EXE DETECTED ⚠");
  }

  // ---------- Επιθέσεις ----------
  function startAttack(name, playerPos) {
    if (name === "fan") {
      const count = stage === 1 ? 5 : 7;
      for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) / 2) * 1.6;
        shootAt(boss.position, new THREE.Vector3(playerPos.x + offset, playerPos.y, playerPos.z));
      }
      action = { name, timer: 0.3 };
    }
    if (name === "spiral") {
      action = { name, timer: stage === 3 ? 2.2 : 1.6, tick: 0, angle: 0 };
    }
    if (name === "sweep") {
      const horizontal = Math.random() < 0.5;
      const lane = (Math.random() * 2 - 1) * 3.5;
      beam.rotation.z = horizontal ? 0 : Math.PI / 2;
      beam.position.set(horizontal ? 0 : lane, horizontal ? lane : 0, playerPos.z);
      beam.scale.set(1, 0.15, 1);
      beam.material.opacity = 0.3;
      beam.visible = true;
      action = { name, timer: SWEEP_WARN_TIME + SWEEP_FIRE_TIME, horizontal, lane, fired: false };
    }
    if (name === "shield") {
      shieldHp = BOSS_SHIELD_HP;
      shieldTimer = BOSS_SHIELD_TIME;
      shield.visible = true;
      ui.say("⚠ SHIELD UP ⚠");
      action = { name, timer: 0.5 };
    }
    if (name === "ram") {
      ui.say("⚠ INCOMING ⚠");
      action = { name, timer: RAM_TIME, target: playerPos.clone(), hit: false };
    }
  }

  function updateAction(dt, playerPos) {
    action.timer -= dt;

    if (action.name === "spiral") {
      action.tick -= dt;
      if (action.tick <= 0) {
        action.tick = stage === 3 ? 0.06 : 0.09;
        action.angle += 0.7;
        const target = new THREE.Vector3(
          playerPos.x + Math.cos(action.angle) * 3,
          playerPos.y + Math.sin(action.angle) * 3,
          playerPos.z
        );
        shootAt(boss.position, target, 28);
      }
    }

    if (action.name === "sweep") {
      const firing = action.timer < SWEEP_FIRE_TIME;
      if (!firing) {
        beam.material.opacity = Math.sin(time * 30) > 0 ? 0.5 : 0.15; // αναβοσβήνει = προειδοποίηση
      } else {
        beam.scale.set(1, 1.8, 1);
        beam.material.opacity = 0.9;
        if (!action.fired) {
          action.fired = true;
          const playerLane = action.horizontal ? playerPos.y + 0.8 : playerPos.x;
          if (Math.abs(playerLane - action.lane) < SWEEP_HALF_WIDTH) { hurtPlayer(); if (!action) return; } // η τελευταία ζωή μηδενίζει τον boss
        }
      }
      if (action.timer <= 0) beam.visible = false;
    }

    if (action.name === "ram") {
      // πάει προς το έλκηθρο και γυρίζει πίσω
      const progress = 1 - action.timer / RAM_TIME;
      const charge = Math.sin(progress * Math.PI);
      boss.position.lerpVectors(home, new THREE.Vector3(action.target.x, action.target.y, -2), charge);
      if (!action.hit && boss.position.distanceTo(playerPos) < BOSS_RADIUS) {
        action.hit = true;
        hurtPlayer();
        if (!action) return;
      }
    }

    if (action.timer <= 0) {
      action = null;
      pauseTimer = ATTACKS[stage].pause;
    }
  }

  // ---------- Ζημιά ----------
  function setStage(newStage) {
    if (newStage === stage) return;
    stage = newStage;
    setTunnelStage(stage);
    explode(boss.position, 0xffffff, 60);
    if (stage === 2) {
      ui.say("PHASE 2");
      parts.edgeMaterial.color.set(0x00e5ff);
    }
    if (stage === 3) {
      ui.say("⚠ RAGE MODE ⚠");
      parts.eyeMaterial.color.set(0xff1744);
      rings.forEach((r) => r.material.color.set(0xff1744));
    }
  }

  function damage(amount) {
    hp -= amount;
    flashTimer = 0.06;
    updateBar();
    if (hp <= maxHp * 0.33) setStage(3);
    else if (hp <= maxHp * 0.66) setStage(2);
    if (hp <= 0) die();
  }

  function die() {
    phase = "dying";
    dyingTimer = DYING_TIME;
    beam.visible = false;
    shield.visible = false;
    action = null;
    ui.hud.classList.add("hidden");
    ui.say("KRAMPUS.EXE DELETED");
    onDefeat();
  }

  // Χιονόμπαλα: επιστρέφει πόντους, -1 αν τη σταμάτησε η ασπίδα, 0 αν αστόχησε
  function hitTest(position) {
    if (phase !== "fight" || position.distanceTo(boss.position) > BOSS_RADIUS) return 0;
    if (shield.visible) {
      explode(position, 0x00e5ff, 6);
      return -1;
    }
    explode(position, 0xffffff, 10);
    damage(SNOWBALL_DAMAGE);
    return HIT_POINTS;
  }

  // Λέιζερ: σπάει την ασπίδα ή καίει τον boss
  function applyLaser(dt, laserHits) {
    if (phase !== "fight" || !laserHits(boss.position, BOSS_RADIUS)) return 0;
    if (Math.random() < 0.3) explode(boss.position.clone().add(new THREE.Vector3(0, 0, 3)), 0xffd600, 3);
    if (shield.visible) {
      shieldHp -= dt;
      if (shieldHp <= 0) {
        shield.visible = false;
        explode(boss.position, 0x00e5ff, 50);
        ui.say("SHIELD BROKEN!");
      }
      return 0;
    }
    damage(LASER_DPS * dt);
    return HIT_POINTS * dt * 3;
  }

  // ---------- Κάθε frame ----------
  function animate(dt) {
    const spin = stage === 3 ? 2.5 : 1;
    parts.core.rotation.x += dt * 0.7 * spin;
    parts.core.rotation.y += dt * spin;
    rings[0].rotation.x += dt * 2 * spin;
    rings[1].rotation.y += dt * 1.5 * spin;
    const glitch = Math.random() < (stage === 3 ? 0.15 : 0.05) ? 0.85 + Math.random() * 0.4 : 1;
    boss.scale.setScalar(BOSS_SIZE * glitch);
    flashTimer -= dt;
    coreMaterial.color.set(flashTimer > 0 ? 0xffffff : 0x8b0000);
    shield.material.opacity = 0.2 + Math.sin(time * 8) * 0.08;
  }

  function move() {
    const s = stage === 1 ? 0.8 : stage === 2 ? 1.2 : 1.8;
    home.set(Math.sin(time * s) * 3.2, Math.sin(time * s * 2) * 2, BOSS_Z);
    if (stage === 3 && Math.random() < 0.02) home.x += (Math.random() - 0.5) * 6; // «τηλεμεταφορά»
    if (!action || action.name !== "ram") boss.position.lerp(home, 0.15);
  }

  // canSee: false όταν ο παίκτης είναι αόρατος → ο boss δεν ξεκινάει νέες επιθέσεις
  function update(dt, playerPos, canSee = true) {
    time += dt;

    if (phase === "enter") {
      animate(dt);
      boss.position.z += (BOSS_Z - boss.position.z) * dt * 1.5;
      if (Math.abs(boss.position.z - BOSS_Z) < 1) phase = "fight";
      return;
    }

    if (phase === "fight") {
      animate(dt);
      move();
      if (shield.visible) {
        shieldTimer -= dt;
        if (shieldTimer <= 0) shield.visible = false;
      }
      if (action) {
        updateAction(dt, playerPos);
      } else if (canSee) {
        pauseTimer -= dt;
        if (pauseTimer <= 0) {
          const list = ATTACKS[stage].list;
          startAttack(list[attackIndex % list.length], playerPos);
          attackIndex += 1;
        }
      }
      return;
    }

    if (phase === "dying") {
      // σειρά από εκρήξεις
      dyingTimer -= dt;
      boss.rotation.z += dt * 4;
      const spot = boss.position.clone().add(new THREE.Vector3(
        (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 3
      ));
      explode(spot, [0xff1744, 0xff00aa, 0xffffff, 0xffd600][Math.floor(Math.random() * 4)], 8);
      if (dyingTimer <= 0) {
        explode(boss.position, 0xffffff, 120);
        boss.visible = false;
        phase = "dead";
      }
    }
  }

  function reset() {
    phase = "off";
    stage = 1;
    action = null;
    boss.visible = false;
    beam.visible = false;
    boss.rotation.z = 0;
    parts.edgeMaterial.color.set(0xff00aa);
    parts.eyeMaterial.color.set(0xffffff);
    rings[0].material.color.set(0xff00aa);
    rings[1].material.color.set(0x7c4dff);
    ui.hud.classList.add("hidden");
  }

  // Ο παίκτης έγινε αόρατος
  function lostPlayer() {
    if (phase === "fight") ui.say("⚠ TARGET LOST ⚠");
  }

  return {
    start,
    update,
    lostPlayer,
    hitTest,
    applyLaser,
    reset,
    isBusy: () => phase === "enter" || phase === "fight",
    hasStarted: () => phase !== "off",
  };
}
