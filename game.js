import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { hand } from "./hand.js";
import { head } from "./head.js";
import { startTracking, isHandModeOn } from "./handmode.js";
import { createPause } from "./pause.js";
import { LEVELS, chooseLevel, unlockLevel, tuning } from "./levels.js";
import { setting } from "./settings.js";
import { touch, isTouchDevice, setupTouchControls, syncTouchButtons } from "./touch.js";
import { createBossFight } from "./boss.js";
import { createMiniBoss, MINI_BOSS_COUNT, MINI_BOSS_SPAWN, MINI_BOSS_POINTS } from "./miniboss.js";
import { updateTracking } from "./tracking.js";
import { createAbilities } from "./abilities.js";
import { shatterScreen } from "./shatter.js";
import { createSleigh, createGift } from "./models.js";
import { createSky, createStreaks, createTrail } from "./scenery.js";
import { createEffects } from "./effects.js";
import { createPowerupStar, createPowerups, createCombo, POWERUP_NAMES } from "./powerups.js";
import { createCutscene } from "./cutscene.js";
import { WORLDS, applyWorld, worldIndexAt, glitchCube } from "./worlds.js";
import { unlockAudio, setMusic, play, setLaserSound } from "./audio.js";
import { setupVoice, voiceLaser } from "./voice.js";

// =====================================================
// ΡΥΘΜΙΣΕΙΣ — άλλαξέ τες για να αλλάξεις το παιχνίδι
// =====================================================
const TUNNEL_RADIUS = 7;     // πόσο φαρδύ είναι το τούνελ
const RING_COUNT = 40;       // πόσα φωτεινά δαχτυλίδια
const RING_SPACING = 5;      // απόσταση ανάμεσα στα δαχτυλίδια
const PLAYER_LIMIT = 4.5;    // πόσο μακριά από το κέντρο πάει το έλκηθρο
const SPAWN_Z = -170;        // πόσο μακριά εμφανίζονται τα εμπόδια
const MENU_SPEED = 15;       // ταχύτητα στην αρχική οθόνη
const START_SPEED = 35;
const MAX_SPEED = 110;
const SPEED_GAIN = 1.5;      // πόσο ανεβαίνει η ταχύτητα κάθε δευτερόλεπτο
const START_LIVES = 3;
const HIT_DISTANCE = 1.4;    // πόσο κοντά = σύγκρουση
const GIFT_CHANCE = 0.3;     // 30% των αντικειμένων είναι δώρα
const GIFT_POINTS = 500;
const POWERUP_CHANCE = 0.06; // 6% των αντικειμένων είναι χρυσά αστέρια
const MAX_LIVES = 5;
const RAPID_FIRE_SCALE = 0.35; // RAPID FIRE: βολή κάθε 0.3 × 0.35 ≈ 0.1 δευτερόλεπτα
const TRIPLE_SPREAD = 9;       // TRIPLE SHOT: πόσο ανοίγουν στα πλάγια οι χιονόμπαλες
const MAGNET_PULL = 4;         // MAGNET: πόσο γρήγορα έρχονται τα δώρα σε σένα
const STAR_COUNT = 600;
const TRAIL_SPARKS = 140;
const TRAIL_SPARKS_PHONE = 60;
const SNOWBALL_SPEED = 140;  // πόσο γρήγορα φεύγουν οι χιονόμπαλες
const HEAD_LOOK_X = 18;      // πόσο πλάγια κοιτάει η κάμερα με το κεφάλι
const HEAD_LOOK_Y = 10;
const TOUCH_STEER_SPEED = 12; // πόσο γρήγορα κινεί το έλκηθρο το joystick στο κινητό
const FIRE_COOLDOWN = 0.3;   // δευτερόλεπτα ανάμεσα σε δύο (αυτόματες) βολές
const GLITCH_POINTS = 200;   // πόντοι όταν καταστρέφεις glitch
const PLAYER_RESPONSE = 16;  // πόσο κοφτά ακολουθεί το έλκηθρο (μεγαλύτερο = πιο γρήγορα)
const BOSS_AT_SECONDS = location.search.includes("boss") ? 3 : 45; // ?boss στο link = κατευθείαν boss
// μικρά boss στο τέλος του 1ου και του 2ου κόσμου (όχι με ?boss)
const MINI_BOSS_AT = BOSS_AT_SECONDS > 10 ? [BOSS_AT_SECONDS * 0.3, BOSS_AT_SECONDS * 0.63] : [];
const SPAWN_GAP = 23;        // μεγαλύτερο = λιγότερα εμπόδια
const BOSS_SHOT_SPEED = 35;  // ταχύτητα από τις βολές του boss
const WIN_BONUS = 5000;
const SLOWMO_SCALE = 0.25;   // πόσο αργά πάει ο χρόνος όταν πεθαίνει ο boss
const SLOWMO_TIME = 1.8;     // πόσα (πραγματικά) δευτερόλεπτα κρατάει η αργή κίνηση
const LASER_POINTS = 150;
// χρώματα του τούνελ σε κάθε φάση του boss
const TUNNEL_COLORS = { 1: [0x00e5ff, 0xff00aa], 2: [0xff00aa, 0x7c4dff], 3: [0xff1744, 0xff6d00] };

// =====================================================
// ΣΚΗΝΗ, ΚΑΜΕΡΑ, RENDERER
// =====================================================
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x020008);
scene.fog = new THREE.Fog(0x020008, 20, 150); // τα μακρινά αντικείμενα σβήνουν στο σκοτάδι

const BASE_FOV = 70;
const NARROWEST_VIEW = 0.7; // σε όρθιο κινητό, η κάμερα «ανοίγει» σαν να ήταν τουλάχιστον τόσο φαρδιά
const MAX_FOV = 115;

// Όρθιο κινητό = στενή οθόνη → μεγαλύτερη γωνία, για να φαίνονται τα πλάγια του τούνελ
function baseFov() {
  const aspect = innerWidth / innerHeight;
  if (aspect >= NARROWEST_VIEW) return BASE_FOV;
  const halfAngle = THREE.MathUtils.degToRad(BASE_FOV / 2);
  return THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(halfAngle) * NARROWEST_VIEW / aspect));
}
const camera = new THREE.PerspectiveCamera(BASE_FOV, innerWidth / innerHeight, 0.1, 400);
camera.position.set(0, 2, 9);

// Bloom = το «γκλόου» που κάνει τα νέον να λάμπουν
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.7, 0.3, 0.35);
composer.addPass(bloom);
composer.addPass(new OutputPass());

scene.add(new THREE.AmbientLight(0xffffff, 0.8));
const frontLight = new THREE.PointLight(0x00e5ff, 60, 30);
scene.add(frontLight);

// =====================================================
// ΤΟ ΤΟΥΝΕΛ
// =====================================================
const rings = [];
const ringGeometry = new THREE.TorusGeometry(TUNNEL_RADIUS, 0.03, 8, 80);
for (let i = 0; i < RING_COUNT; i++) {
  const color = i % 2 === 0 ? 0x00e5ff : 0xff00aa;
  const ring = new THREE.Mesh(ringGeometry, new THREE.MeshBasicMaterial({ color }));
  ring.position.z = -i * RING_SPACING;
  scene.add(ring);
  rings.push(ring);
}

// Γραμμές κατά μήκος του τούνελ
const TUNNEL_LENGTH = RING_COUNT * RING_SPACING;
const LINE_COUNT = 16;
const lines = [];
for (let i = 0; i < LINE_COUNT; i++) {
  const angle = (i / LINE_COUNT) * Math.PI * 2;
  const line = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 0.05, TUNNEL_LENGTH),
    new THREE.MeshBasicMaterial({ color: 0x4a2bff })
  );
  line.position.set(Math.cos(angle) * TUNNEL_RADIUS, Math.sin(angle) * TUNNEL_RADIUS, -TUNNEL_LENGTH / 2 + 10);
  scene.add(line);
  lines.push(line);
}

// Γραμμές ταχύτητας, ουρανός-νεφέλωμα και σπίθες πίσω από το έλκηθρο (scenery.js)
const stars = createStreaks(STAR_COUNT, TUNNEL_LENGTH, TUNNEL_RADIUS);
const sky = createSky();
const trail = createTrail(isTouchDevice ? TRAIL_SPARKS_PHONE : TRAIL_SPARKS);
scene.add(stars.object, sky.object, trail.object);
const worldParts = { scene, rings, lines, stars: stars.object, sky, trail };
const ENGINE_OFFSET = new THREE.Vector3(0, 0.4, 1.5);
const enginePosition = new THREE.Vector3();

// =====================================================
// ΤΟ ΕΛΚΗΘΡΟ ΤΟΥ ΒΑΣΙΛΗ
// =====================================================
const player = createSleigh();
scene.add(player);
const target = new THREE.Vector2(0, 0); // πού θέλει να πάει το έλκηθρο

// =====================================================
// ΕΜΠΟΔΙΑ ΚΑΙ ΔΩΡΑ (τα εμπόδια αλλάζουν ανά κόσμο — δες worlds.js)
// =====================================================

let objects = []; // { mesh, isGift }

function spawnObject() {
  const roll = Math.random();
  const isPowerup = roll < POWERUP_CHANCE;
  const isGift = isPowerup || roll < POWERUP_CHANCE + GIFT_CHANCE; // δώρα και αστέρια δεν σε χτυπάνε
  const mesh = isPowerup ? createPowerupStar() : isGift ? createGift() : WORLDS[worldIndex].obstacle();
  const angle = Math.random() * Math.PI * 2;
  const r = Math.random() * PLAYER_LIMIT;
  mesh.position.set(Math.cos(angle) * r, Math.sin(angle) * r, SPAWN_Z);
  scene.add(mesh);
  objects.push({ mesh, isGift, isPowerup });
}

function removeObject(obj) {
  scene.remove(obj.mesh);
  objects = objects.filter((o) => o !== obj);
}

// Εκρήξεις (σωματίδια) — δες effects.js
const { explode, updateParticles } = createEffects(scene);

// =====================================================
// BOSS
// =====================================================
// Ο boss ρίχνει ένα glitch προς ένα σημείο
function shootAt(from, to, shotSpeed = BOSS_SHOT_SPEED) {
  const mesh = glitchCube();
  mesh.position.copy(from);
  const velocity = to.clone().sub(from).normalize().multiplyScalar(shotSpeed);
  scene.add(mesh);
  objects.push({ mesh, isGift: false, velocity });
}

function setTunnelStage(stage) {
  const [a, b] = TUNNEL_COLORS[stage];
  rings.forEach((ring, i) => ring.material.color.set(i % 2 === 0 ? a : b));
  shake = 1;
  flashScreen("hit");
}

const bossMessage = document.getElementById("boss-message");
let messageTimer = null;

const abilities = createAbilities({
  scene,
  player,
  ui: {
    heat: document.getElementById("laser-heat"),
    shield: document.getElementById("shield-status"),
    ghost: document.getElementById("ghost-status"),
  },
});

const bossUi = {
  hud: document.getElementById("boss-hud"),
  bar: document.getElementById("boss-bar"),
  stage: document.getElementById("boss-stage"),
  say: (text) => {
    bossMessage.textContent = text;
    bossMessage.classList.remove("hidden");
    clearTimeout(messageTimer);
    messageTimer = setTimeout(() => bossMessage.classList.add("hidden"), 2500);
  },
};

const bossFight = createBossFight({
  scene,
  explode,
  shootAt,
  hurtPlayer: () => hurtPlayer(),
  setTunnelStage,
  onDefeat: () => startFinale(),
  ui: bossUi,
});

const miniBoss = createMiniBoss({
  scene,
  explode,
  shootAt,
  onDefeat: () => {
    score += MINI_BOSS_POINTS;
    play("explosion");
    flashScreen("boot");
    setMusic("game");
  },
  ui: { ...bossUi, name: document.getElementById("boss-name") },
});
let miniBossIndex = 0; // ποιο μικρό boss έρχεται μετά

// =====================================================
// ΧΙΟΝΟΜΠΑΛΕΣ (γροθιά ή SPACE)
// =====================================================
const snowballGeometry = new THREE.SphereGeometry(0.3, 12, 12);
const snowballMaterial = new THREE.MeshBasicMaterial({ color: 0xe0f7ff });
let snowballs = [];
let fireTimer = 0;
let lastAction = "none";

function fire() {
  if (fireTimer > 0) return;
  fireTimer = FIRE_COOLDOWN * (powerups.has("rapid") ? RAPID_FIRE_SCALE : 1);
  const spreads = powerups.has("triple") ? [-TRIPLE_SPREAD, 0, TRIPLE_SPREAD] : [0];
  spreads.forEach((sideways) => {
    const ball = new THREE.Mesh(snowballGeometry, snowballMaterial);
    ball.position.set(player.position.x, player.position.y + 0.8, player.position.z - 1.5);
    ball.userData.sideways = sideways;
    scene.add(ball);
    snowballs.push(ball);
  });
  play("shoot");
}

function updateSnowballs(dt) {
  fireTimer -= dt;
  snowballs.forEach((ball) => {
    ball.position.z -= SNOWBALL_SPEED * dt;
    ball.position.x += ball.userData.sideways * dt;
  });

  snowballs.forEach((ball) => {
    const bossPoints = bossFight.hitTest(ball.position) || miniBoss.hitTest(ball.position);
    if (bossPoints !== 0) {
      score += Math.max(0, bossPoints); // -1 = τη σταμάτησε η ασπίδα του
      ball.userData.used = true;
      return;
    }
    const hit = objects.find((o) => !o.isGift && o.mesh.position.distanceTo(ball.position) < 1.6);
    if (!hit) return;
    score += GLITCH_POINTS * combo.hit();
    explode(hit.mesh.position, 0x00e5ff, 35);
    play("smash");
    removeObject(hit);
    ball.userData.used = true;
  });

  snowballs.filter((b) => b.userData.used || b.position.z < SPAWN_Z).forEach((b) => scene.remove(b));
  snowballs = snowballs.filter((b) => !b.userData.used && b.position.z >= SPAWN_Z);
}

// Λέιζερ: καίει ό,τι glitch βρει μπροστά του και τον boss
function updateLaser(dt, wantsLaser) {
  abilities.update(dt, wantsLaser);
  setLaserSound(abilities.isLaserOn());
  if (!abilities.isLaserOn()) return;
  score += bossFight.applyLaser(dt, abilities.laserHits) + miniBoss.applyLaser(dt, abilities.laserHits);
  objects
    .filter((o) => !o.isGift && abilities.laserHits(o.mesh.position, 0.6))
    .forEach((o) => {
      score += LASER_POINTS * combo.hit();
      explode(o.mesh.position, 0xffd600, 20);
      play("smash");
      removeObject(o);
    });
}

// =====================================================
// ΧΕΙΡΙΣΜΟΣ: χέρι (κάμερα), ποντίκι ή βελάκια/WASD
// =====================================================
const keys = {};
addEventListener("keydown", (e) => {
  keys[e.key.toLowerCase()] = true;
  if (state !== "playing") return;
  if (e.key.toLowerCase() === "q") goShield();
  if (e.key.toLowerCase() === "r") goGhost();
});
addEventListener("keyup", (e) => { keys[e.key.toLowerCase()] = false; });
addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse") return; // στο κινητό ένα άγγιγμα ΔΕΝ πρέπει να «τηλεμεταφέρει» το έλκηθρο
  target.x = ((e.clientX / innerWidth) * 2 - 1) * PLAYER_LIMIT;
  target.y = -((e.clientY / innerHeight) * 2 - 1) * PLAYER_LIMIT;
});

function readKeyboard(dt) {
  const move = 9 * dt;
  if (keys["arrowleft"] || keys["a"]) target.x -= move;
  if (keys["arrowright"] || keys["d"]) target.x += move;
  if (keys["arrowup"] || keys["w"]) target.y += move;
  if (keys["arrowdown"] || keys["s"]) target.y -= move;
  // να μη βγει έξω από το τούνελ
  if (target.length() > PLAYER_LIMIT) target.setLength(PLAYER_LIMIT);
}

// Joystick στο κινητό: σπρώχνει το έλκηθρο προς τα εκεί που δείχνει
function readTouch(dt) {
  target.x += touch.x * TOUCH_STEER_SPEED * dt;
  target.y += touch.y * TOUCH_STEER_SPEED * dt;
  if (target.length() > PLAYER_LIMIT) target.setLength(PLAYER_LIMIT);
}

// =====================================================
// ΚΑΤΑΣΤΑΣΗ ΠΑΙΧΝΙΔΙΟΥ
// =====================================================
let state = "menu"; // "menu" | "playing" | "paused" | "over" | ...
let speed = MENU_SPEED;
let score = 0;
let lives = START_LIVES;
let infiniteLives = false; // ⚡ DAN MODE: "infinity lives"
let spawnTimer = 0;
let shake = 0;
let playTime = 0; // δευτερόλεπτα από την αρχή του γύρου
const powerups = createPowerups({
  box: document.getElementById("powerup"),
  name: document.getElementById("powerup-name"),
  bar: document.getElementById("powerup-bar"),
});
const combo = createCombo(document.getElementById("combo"));
let worldIndex = 0;

// Μεγάλος τίτλος στη μέση (π.χ. «WORLD 2 — ICE CAVE»)
const banner = document.getElementById("banner");
let bannerTimer = null;
function showBanner(text) {
  banner.textContent = text;
  banner.classList.remove("hidden");
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => banner.classList.add("hidden"), 2200);
}

function enterWorld(index) {
  worldIndex = index;
  applyWorld(WORLDS[index], worldParts);
  showBanner(`WORLD ${index + 1} — ${WORLDS[index].name}`);
}

const hud = document.getElementById("hud");
const menu = document.getElementById("menu");
const gameOver = document.getElementById("game-over");
const flash = document.getElementById("flash");
const victory = document.getElementById("victory");

function flashScreen(type) {
  flash.className = "";
  void flash.offsetWidth; // ξαναξεκινά το animation
  flash.className = type;
}

function updateHud() {
  document.getElementById("score").textContent = Math.floor(score);
  document.getElementById("speed").textContent = Math.floor(speed * 10);
  document.getElementById("lives").textContent = infiniteLives ? "♥ ∞" : "♥ ".repeat(lives);
}

// ---------- Παύση, ρυθμίσεις και HAND MODE μέσα στο παιχνίδι (pause.js) ----------
const pause = createPause({ getState: () => state, setState: (newState) => { state = newState; },
  inBossFight: () => bossFight.hasStarted() || miniBoss.isBusy(), onRestart: () => launch(false), onMainMenu: toMainMenu });
// κουμπιά αφής και φωνή (voice.js): ✊ ασπίδα και 👻 αόρατος, μόνο όσο παίζεις
const abilityActions = { onShield: () => state === "playing" && goShield(), onGhost: () => state === "playing" && goGhost(),
  onInfinite: (name, on) => { if (name === "lives") infiniteLives = on; else abilities.setInfinite(name, on); } }; // ⚡ DAN MODE (danmode.js)
[setupTouchControls, setupVoice].forEach((setup) => setup(abilityActions));

// Ο browser αφήνει ήχο μόνο μετά το πρώτο κλικ / άγγιγμα / πλήκτρο
function firstGesture() {
  unlockAudio();
  if (state === "menu") setMusic("menu");
}
addEventListener("pointerdown", firstGesture, { once: true });
addEventListener("keydown", firstGesture, { once: true });

// Πρώτα ετοιμάζεται η κάμερα, ΜΕΤΑ ξεκινάει το παιχνίδι — για να μη χάσεις ζωές όσο φορτώνει
const loading = document.getElementById("loading");
let launching = false;

const cutscene = createCutscene(renderer);

let level = 0; // ποιο level παίζεις (levels.js)
let tune = tuning(0); // ταχύτητα / εμπόδια / ζωή boss για αυτό το level
// withIntro: μόνο από το κόκκινο κουμπί (όχι στο REBOOT / PLAY AGAIN)
async function launch(withIntro, nextLevel = level) {
  if (launching) return;
  launching = true;
  unlockAudio();
  play("button");
  const cameraReady = startTracking(); // η κάμερα φορτώνει ΟΣΟ παίζει η εισαγωγή
  if (withIntro) {
    menu.classList.add("hidden");
    document.body.classList.add("cutscene");
    await cutscene.play(); // η ταινιούλα της αρχής (cutscene.js)
    document.body.classList.remove("cutscene");
    nextLevel = await chooseLevel(); // μετά το κουμπί και την εισαγωγή: διαλέγεις level
  }
  level = nextLevel;
  if (isHandModeOn()) {
    loading.classList.remove("hidden");
    await cameraReady;
    loading.classList.add("hidden");
  }
  launching = false;
  startGame();
}

// Καθαρίζει εμπόδια, χιονόμπαλες και boss
function clearField() {
  objects.forEach((o) => scene.remove(o.mesh));
  objects = [];
  snowballs.forEach((b) => scene.remove(b));
  snowballs = [];
  bossFight.reset();
  miniBoss.reset();
  abilities.reset();
  setLaserSound(false);
}

function startGame() {
  clearField();
  miniBossIndex = 0;
  tune = tuning(level);
  document.getElementById("level").textContent = level + 1;
  enterWorld(0);
  showBanner(`LEVEL ${level + 1} — ${LEVELS[level].name}`);
  powerups.reset();
  combo.reset();
  setTunnelStage(1);
  player.visible = true;
  playTime = 0;
  timeScale = 1;
  victory.classList.add("hidden");
  speed = START_SPEED * tune.speed;
  score = 0;
  lives = START_LIVES;
  target.set(0, 0);
  state = "playing";
  pause.hide();
  menu.classList.add("hidden");
  gameOver.classList.add("hidden");
  hud.classList.remove("hidden");
  flashScreen("boot");
  shake = 0.6;
  setMusic("game");
}

function winGame() {
  state = "won";
  abilities.reset();
  setMusic("menu");
  play("victory");
  score += WIN_BONUS;
  unlockLevel(level + 1);
  document.getElementById("next-level-button").classList.toggle("hidden", level + 1 >= LEVELS.length);
  document.getElementById("victory-score").textContent = Math.floor(score);
  hud.classList.add("hidden");
  victory.classList.remove("hidden");
  flashScreen("boot");
}

// Από την παύση πίσω στην αρχική οθόνη
function toMainMenu() {
  clearField();
  state = "menu";
  speed = MENU_SPEED;
  pause.hide();
  hud.classList.add("hidden");
  menu.classList.remove("hidden");
  setMusic("menu");
}

function endGame() {
  state = "over";
  bossFight.reset();
  miniBoss.reset();
  setLaserSound(false);
  setMusic("menu");
  play("explosion");
  play("gameover");
  explode(player.position, 0xff1744, 80);
  player.visible = false;
  document.getElementById("final-score").textContent = Math.floor(score);
  hud.classList.add("hidden");
  gameOver.classList.remove("hidden");
}

document.getElementById("start-button").addEventListener("click", () => launch(true));
document.getElementById("restart-button").addEventListener("click", () => launch(false));
document.getElementById("victory-button").addEventListener("click", () => launch(false));
document.getElementById("next-level-button").addEventListener("click", () => launch(false, level + 1));

// =====================================================
// ΣΥΓΚΡΟΥΣΕΙΣ
// =====================================================
function goGhost() {
  if (!abilities.tryGhost()) return;
  bossFight.lostPlayer();
  play("ghost");
}

function goShield() {
  if (abilities.tryShield()) play("shield");
}

// Χτύπημα στο έλκηθρο. Αν έχει ασπίδα, δεν παθαίνει τίποτα. Αν είναι αόρατο, περνάει από μέσα του.
function hurtPlayer() {
  if (state !== "playing" || abilities.isGhost()) return;
  if (abilities.isShielded()) {
    explode(player.position, 0x00e676, 25);
    play("smash");
    return;
  }
  if (!infiniteLives) lives -= 1;
  combo.reset();
  play("hit");
  shake = 0.5;
  flashScreen("hit");
  explode(player.position, 0xff1744, 40);
  if (lives <= 0) endGame();
}

function collectPowerup(position) {
  const kind = powerups.activate();
  if (kind === "life") lives = Math.min(lives + 1, MAX_LIVES);
  showBanner(`⭐ ${POWERUP_NAMES[kind]} ⭐`);
  explode(position, 0xffd600, 60);
  play("powerup");
}

function checkCollisions() {
  objects.forEach((obj) => {
    const distance = obj.mesh.position.distanceTo(player.position);
    if (distance > HIT_DISTANCE) return;

    if (obj.isPowerup) {
      collectPowerup(obj.mesh.position);
    } else if (obj.isGift) {
      score += GIFT_POINTS * combo.hit();
      explode(obj.mesh.position, 0xffd600, 30);
      play("gift");
    } else {
      hurtPlayer();
    }
    removeObject(obj);
  });
}

// =====================================================
// ΦΙΝΑΛΕ: αργή κίνηση → η οθόνη σπάει → νίκη
// =====================================================
let timeScale = 1;
let slowmoTimer = 0;
let shatterPending = false;

function startFinale() {
  state = "finale";
  setLaserSound(false);
  setMusic("off");
  play("explosion");
  timeScale = SLOWMO_SCALE;
  slowmoTimer = SLOWMO_TIME;
  shake = 1.5;
  objects.forEach((o) => scene.remove(o.mesh));
  objects = [];
}

// Καλείται αμέσως μετά το render, για να «φωτογραφίσει» την οθόνη
function shatterIfPending() {
  if (!shatterPending) return;
  shatterPending = false;
  state = "shattering"; // περιμένουμε να εμφανιστούν τα κομμάτια
  timeScale = 1;
  play("shatter");
  shatterScreen(renderer.domElement, winGame); // η νίκη εμφανίζεται πίσω από τα κομμάτια
}

// =====================================================
// ΚΑΘΕ FRAME
// =====================================================
function updateWorld(dt, time) {
  // δαχτυλίδια: έρχονται προς τα εμάς και ξαναμπαίνουν πίσω
  rings.forEach((ring, i) => {
    ring.position.z += speed * dt;
    if (ring.position.z > camera.position.z + 2) ring.position.z -= TUNNEL_LENGTH;
    ring.scale.setScalar(1 + Math.sin(time * 4 + i) * 0.02); // «ανασαίνουν»
  });

  stars.update(dt, speed, camera.position.z);
  sky.update(time);
  enginePosition.copy(player.position).add(ENGINE_OFFSET);
  trail.update(dt, enginePosition, speed, state === "playing" && !abilities.isGhost());

  // ο τούνελ γυρίζει αργά — δίνει αίσθηση ζάλης
  scene.rotation.z = Math.sin(time * 0.3) * 0.15;
}

function updateObjects(dt) {
  objects.forEach((obj) => {
    if (obj.velocity) {
      obj.mesh.position.addScaledVector(obj.velocity, dt); // βολή του boss
    } else {
      obj.mesh.position.z += speed * dt;
    }
    if (obj.isGift && powerups.has("magnet")) {
      // MAGNET: τα δώρα «τραβιούνται» προς το έλκηθρο
      const pull = Math.min(MAGNET_PULL * dt, 1);
      obj.mesh.position.x += (player.position.x - obj.mesh.position.x) * pull;
      obj.mesh.position.y += (player.position.y - obj.mesh.position.y) * pull;
    }
    obj.mesh.rotation.x += dt * 1.5;
    obj.mesh.rotation.y += dt * 2;
    if (!obj.isGift) {
      // glitch: πού και πού «σπάει» το σχήμα
      obj.mesh.scale.setScalar(Math.random() < 0.08 ? 0.6 + Math.random() * 0.9 : 1);
    }
  });
  objects.filter((o) => o.mesh.position.z > camera.position.z).forEach(removeObject);

  spawnTimer -= dt;
  if (spawnTimer <= 0 && !bossFight.isBusy()) {
    spawnObject();
    spawnTimer = (SPAWN_GAP * tune.gap / speed) * (miniBoss.isBusy() ? MINI_BOSS_SPAWN : 1); // πιο γρήγορα = πιο πυκνά
  }
}

// Επιστρέφει αν ο παίκτης θέλει λέιζερ αυτή τη στιγμή
function readControls(dt) {
  updateTracking(); // χέρια και κεφάλι με τη σειρά (δες tracking.js)
  fire(); // οι χιονόμπαλες φεύγουν αυτόματα (το FIRE_COOLDOWN ορίζει τον ρυθμό)
  const wantsLaserByKeyOrTouch = Boolean(keys["e"]) || touch.laser || voiceLaser(); // E, κουμπί αφής ή «λέιζερ!»
  if (!hand.active) {
    readKeyboard(dt);
    readTouch(dt);
    return wantsLaserByKeyOrTouch;
  }
  // δεξί χέρι οδηγεί
  const reach = PLAYER_LIMIT * setting("sensitivity");
  if (hand.steering) target.set(hand.x * reach, hand.y * reach).clampLength(0, PLAYER_LIMIT);
  // αριστερό χέρι: ✊ γροθιά → ασπίδα, ✊✊ δύο γροθιές → αόρατος (μία φορά κάθε φορά)
  const changed = hand.action !== lastAction;
  if (changed && hand.action === "shield") goShield();
  if (changed && hand.action === "invisible") goGhost();
  lastAction = hand.action;
  document.querySelectorAll(".ability").forEach((el) => {
    el.classList.toggle("active", el.dataset.action === hand.action);
  });
  return hand.action === "laser" || wantsLaserByKeyOrTouch; // ✋ ανοιχτή παλάμη → λέιζερ
}

function updatePlayer(dt) {
  const prevX = player.position.x;
  const follow = Math.min(dt * PLAYER_RESPONSE, 1);
  player.position.x += (target.x - player.position.x) * follow;
  player.position.y += (target.y - player.position.y) * follow;
  const velocityX = (player.position.x - prevX) / dt;
  player.rotation.z = -velocityX * 0.04; // γέρνει στις στροφές
  player.rotation.x = Math.sin(performance.now() / 300) * 0.05;
  frontLight.position.set(player.position.x, player.position.y + 1, player.position.z - 3);
}

function updateCamera(dt) {
  // η κάμερα ακολουθεί λίγο το έλκηθρο
  camera.position.x += (player.position.x * 0.5 - camera.position.x) * dt * 3;
  camera.position.y += (2 + player.position.y * 0.5 - camera.position.y) * dt * 3;
  if (shake > 0 && dt > 0) {
    shake -= dt;
    camera.position.x += (Math.random() - 0.5) * shake * 2;
    camera.position.y += (Math.random() - 0.5) * shake * 2;
  }
  // όσο πιο γρήγορα, τόσο πιο «ανοιχτή» η κάμερα (αίσθηση ταχύτητας)
  camera.fov = Math.min(MAX_FOV, baseFov() + Math.max(0, (speed - START_SPEED * tune.speed) / ((MAX_SPEED - START_SPEED) * tune.speed)) * 25);
  camera.updateProjectionMatrix();
  // γυρίζεις το κεφάλι → γυρίζει και η κάμερα
  camera.lookAt(
    player.position.x * 0.3 + head.x * HEAD_LOOK_X,
    player.position.y * 0.3 + head.y * HEAD_LOOK_Y,
    -30
  );
}

const clock = new THREE.Clock();

function loop() {
  const realDt = Math.min(clock.getDelta(), 0.05);
  if (cutscene.isPlaying()) {
    cutscene.frame(realDt); // όσο παίζει η ταινία, το παιχνίδι περιμένει
    requestAnimationFrame(loop);
    return;
  }
  const dt = state === "paused" ? 0 : realDt * timeScale; // στην παύση όλα σταματάνε
  const time = clock.elapsedTime;

  if (state === "playing") {
    speed = Math.min(speed + SPEED_GAIN * tune.speed * dt, MAX_SPEED * tune.speed);
    score += speed * dt;
    if (!miniBoss.isBusy()) playTime += dt; // όσο παλεύεις μικρό boss, ο κόσμος δεν αλλάζει
    if (miniBossIndex < MINI_BOSS_COUNT && playTime > MINI_BOSS_AT[miniBossIndex]) {
      miniBoss.start(miniBossIndex, tune.boss);
      miniBossIndex += 1;
      setMusic("boss");
      play("boss");
    }
    miniBoss.update(dt, player.position, !abilities.isGhost());
    const nextWorld = worldIndexAt(playTime, BOSS_AT_SECONDS);
    if (nextWorld !== worldIndex && !bossFight.hasStarted()) {
      enterWorld(nextWorld);
      flashScreen("boot");
      play("powerup");
    }
    if (playTime > BOSS_AT_SECONDS && !bossFight.hasStarted()) {
      applyWorld(WORLDS[0], worldParts); // ο boss ζει στο CYBER GRID
      bossFight.start(tune.boss);
      setMusic("boss");
      play("boss");
    }
    bossFight.update(dt, player.position, !abilities.isGhost());
    const wantsLaser = readControls(dt);
    updatePlayer(dt);
    updateLaser(dt, wantsLaser);
    updateObjects(dt);
    updateSnowballs(dt);
    checkCollisions();
    powerups.update(dt);
    combo.update(dt);
    updateHud();
    syncTouchButtons();
  } else if (state === "finale") {
    bossFight.update(dt, player.position, !abilities.isGhost());
    updateSnowballs(dt);
    abilities.update(dt, false);
    slowmoTimer -= realDt;
    if (slowmoTimer <= 0) shatterPending = true;
  } else if (state === "over") {
    speed = Math.max(speed - 40 * dt, MENU_SPEED);
    updateObjects(dt);
  }

  updateWorld(dt, time);
  updateParticles(dt);
  updateCamera(dt);
  composer.render();
  shatterIfPending();
  requestAnimationFrame(loop);
}

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
  cutscene.resize();
});

loop();
