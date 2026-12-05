// =====================================================
// ΜΙΚΡΑ BOSS πριν από τον KRAMPUS.EXE
//   BUG.EXE   — στο τέλος του CYBER GRID: ένα ψηφιακό ζουζούνι, ρίχνει μία βολή
//   FROST.EXE — στο τέλος του ICE CAVE: ένας παγοκρύσταλλος, ρίχνει τρεις βολές
// Πιο μικρά και πιο εύκολα από τον μεγάλο boss: χωρίς ασπίδα και χωρίς φάσεις.
// =====================================================
import * as THREE from "three";

const MINI_Z = -26;
const MINI_ENTRY_Z = -150;
const MINI_RADIUS = 2.6;
const SNOWBALL_DAMAGE = 1;
const LASER_DPS = 8;
const HIT_POINTS = 60;
const SHOT_SPEED = 24;       // πιο αργές βολές από του μεγάλου boss
const DYING_TIME = 0.9;
export const MINI_BOSS_SPAWN = 3;     // όσο παλεύεις μικρό boss, τα εμπόδια έρχονται 3 φορές πιο αραιά
export const MINI_BOSS_POINTS = 1500; // πόντοι όταν το νικάς

function bugMesh() {
  const bug = new THREE.Group();
  const geometry = new THREE.BoxGeometry(1.8, 1.2, 1.8);
  const body = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: 0x00c853 }));
  body.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry), new THREE.LineBasicMaterial({ color: 0x00e5ff })));
  bug.add(body);
  const legMaterial = new THREE.MeshBasicMaterial({ color: 0x00e5ff });
  [-0.6, 0, 0.6].forEach((z) => [-1, 1].forEach((side) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.12, 0.12), legMaterial);
    leg.position.set(side * 1.3, -0.4, z);
    leg.rotation.z = side * -0.6;
    bug.add(leg);
  }));
  [-0.45, 0.45].forEach((x) => {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.25, 0.1), new THREE.MeshBasicMaterial({ color: 0xff1744 }));
    eye.position.set(x, 0.2, 0.95);
    bug.add(eye);
  });
  return { mesh: bug, body };
}

function frostMesh() {
  const frost = new THREE.Group();
  const geometry = new THREE.OctahedronGeometry(1.6, 0);
  const body = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: 0x4fc3f7 }));
  body.scale.set(1, 1.5, 1);
  body.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry), new THREE.LineBasicMaterial({ color: 0xffffff })));
  frost.add(body);
  const spikeMaterial = new THREE.MeshBasicMaterial({ color: 0xe1f5fe });
  for (let i = 0; i < 6; i++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.25, 1.2, 6), spikeMaterial);
    const angle = (i / 6) * Math.PI * 2;
    spike.position.set(Math.cos(angle) * 1.8, Math.sin(angle) * 1.8, 0);
    spike.rotation.z = angle - Math.PI / 2;
    frost.add(spike);
  }
  return { mesh: frost, body };
}

// Τα μικρά boss με τη σειρά που εμφανίζονται
const MINI_BOSSES = [
  { name: "BUG.EXE", hp: 14, color: 0x00c853, shots: 1, every: 1.6, speed: 1.1, make: bugMesh },
  { name: "FROST.EXE", hp: 20, color: 0x4fc3f7, shots: 3, every: 1.9, speed: 1.4, make: frostMesh },
];
export const MINI_BOSS_COUNT = MINI_BOSSES.length;

// ui: { hud, name, bar, stage, say } — η ίδια μπάρα ζωής με τον μεγάλο boss
export function createMiniBoss({ scene, explode, shootAt, onDefeat, ui }) {
  let kind = null;
  let parts = null;
  let phase = "off"; // off | enter | fight | dying
  let hp = 0;
  let maxHp = 1;
  let time = 0;
  let shotTimer = 0;
  let flashTimer = 0;
  let dyingTimer = 0;

  function updateBar() {
    ui.bar.style.transform = `scaleX(${Math.max(hp, 0) / maxHp})`;
  }

  function start(index, hpScale = 1) {
    kind = MINI_BOSSES[index];
    if (parts) scene.remove(parts.mesh);
    parts = kind.make();
    parts.mesh.position.set(0, 0, MINI_ENTRY_Z);
    scene.add(parts.mesh);
    phase = "enter";
    maxHp = kind.hp * hpScale;
    hp = maxHp;
    shotTimer = 1.5;
    ui.name.textContent = kind.name;
    ui.stage.textContent = "MINI BOSS";
    ui.hud.classList.remove("hidden");
    updateBar();
    ui.say(`⚠ ${kind.name} DETECTED ⚠`);
  }

  function damage(amount) {
    hp -= amount;
    flashTimer = 0.06;
    updateBar();
    if (hp > 0) return;
    phase = "dying";
    dyingTimer = DYING_TIME;
    ui.hud.classList.add("hidden");
    ui.say(`${kind.name} DELETED`);
    onDefeat();
  }

  // Ρίχνει βολές προς τον παίκτη (1 ή βεντάλια από 3)
  function attack(playerPos) {
    for (let i = 0; i < kind.shots; i++) {
      const offset = (i - (kind.shots - 1) / 2) * 2.2;
      shootAt(parts.mesh.position, new THREE.Vector3(playerPos.x + offset, playerPos.y, playerPos.z), SHOT_SPEED);
    }
  }

  function animate(dt) {
    parts.mesh.rotation.y += dt * 1.2;
    parts.body.material.color.set(flashTimer > 0 ? 0xffffff : kind.color);
    flashTimer -= dt;
  }

  // canSee: false όταν είσαι αόρατος → δεν σου ρίχνει
  function update(dt, playerPos, canSee = true) {
    if (phase === "off") return;
    time += dt;
    if (phase === "enter") {
      animate(dt);
      parts.mesh.position.z += (MINI_Z - parts.mesh.position.z) * dt * 2;
      if (Math.abs(parts.mesh.position.z - MINI_Z) < 1) phase = "fight";
    } else if (phase === "fight") {
      animate(dt);
      const target = new THREE.Vector3(Math.sin(time * kind.speed) * 3.5, 1.5 + Math.cos(time * kind.speed * 1.3) * 1.5, MINI_Z); // λίγο ψηλά, να μην κρύβεται πίσω από το έλκηθρο
      parts.mesh.position.lerp(target, 0.1);
      shotTimer -= dt;
      if (shotTimer <= 0 && canSee) {
        attack(playerPos);
        shotTimer = kind.every;
      }
    } else if (phase === "dying") {
      dyingTimer -= dt;
      parts.mesh.rotation.z += dt * 6;
      explode(parts.mesh.position, [kind.color, 0xffffff, 0xffd600][Math.floor(Math.random() * 3)], 6);
      if (dyingTimer <= 0) {
        explode(parts.mesh.position, 0xffffff, 60);
        scene.remove(parts.mesh);
        phase = "off";
        ui.name.textContent = "KRAMPUS.EXE";
      }
    }
  }

  // Χιονόμπαλα: πόντοι αν το πέτυχε, αλλιώς 0
  function hitTest(position) {
    if (phase !== "fight" || position.distanceTo(parts.mesh.position) > MINI_RADIUS) return 0;
    explode(position, 0xffffff, 8);
    damage(SNOWBALL_DAMAGE);
    return HIT_POINTS;
  }

  function applyLaser(dt, laserHits) {
    if (phase !== "fight" || !laserHits(parts.mesh.position, MINI_RADIUS)) return 0;
    damage(LASER_DPS * dt);
    return HIT_POINTS * dt * 3;
  }

  function reset() {
    if (parts) scene.remove(parts.mesh);
    phase = "off";
    ui.name.textContent = "KRAMPUS.EXE";
  }

  return { start, update, hitTest, applyLaser, reset, isBusy: () => phase !== "off" };
}
