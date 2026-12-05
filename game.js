import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { hand, startHandTracking, stopHandTracking, updateHand } from "./hand.js";
import { head, startHeadTracking, stopHeadTracking, updateHead } from "./head.js";
import { touch, isTouchDevice, setupTouchControls, syncTouchButtons } from "./touch.js";
import { createBossFight } from "./boss.js";
import { createAbilities } from "./abilities.js";
import { shatterScreen } from "./shatter.js";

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
const STAR_COUNT = 600;
const SNOWBALL_SPEED = 140;  // πόσο γρήγορα φεύγουν οι χιονόμπαλες
const HEAD_LOOK_X = 18;      // πόσο πλάγια κοιτάει η κάμερα με το κεφάλι
const HEAD_LOOK_Y = 10;
const TOUCH_STEER_SPEED = 12; // πόσο γρήγορα κινεί το έλκηθρο το joystick στο κινητό
const FIRE_COOLDOWN = 0.3;   // δευτερόλεπτα ανάμεσα σε δύο (αυτόματες) βολές
const GLITCH_POINTS = 200;   // πόντοι όταν καταστρέφεις glitch
const PLAYER_RESPONSE = 16;  // πόσο κοφτά ακολουθεί το έλκηθρο (μεγαλύτερο = πιο γρήγορα)
const BOSS_AT_SECONDS = location.search.includes("boss") ? 3 : 45; // ?boss στο link = κατευθείαν boss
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
for (let i = 0; i < LINE_COUNT; i++) {
  const angle = (i / LINE_COUNT) * Math.PI * 2;
  const line = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 0.05, TUNNEL_LENGTH),
    new THREE.MeshBasicMaterial({ color: 0x4a2bff })
  );
  line.position.set(Math.cos(angle) * TUNNEL_RADIUS, Math.sin(angle) * TUNNEL_RADIUS, -TUNNEL_LENGTH / 2 + 10);
  scene.add(line);
}

// Αστέρια/δεδομένα που περνάνε δίπλα σου σαν ριπές
const starPositions = new Float32Array(STAR_COUNT * 3);
for (let i = 0; i < STAR_COUNT; i++) {
  const angle = Math.random() * Math.PI * 2;
  const r = 2 + Math.random() * (TUNNEL_RADIUS - 2.5);
  starPositions[i * 3] = Math.cos(angle) * r;
  starPositions[i * 3 + 1] = Math.sin(angle) * r;
  starPositions[i * 3 + 2] = -Math.random() * TUNNEL_LENGTH;
}
const starGeometry = new THREE.BufferGeometry();
starGeometry.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
const stars = new THREE.Points(starGeometry, new THREE.PointsMaterial({ color: 0xaaddff, size: 0.08 }));
scene.add(stars);

// =====================================================
// ΤΟ ΕΛΚΗΘΡΟ ΤΟΥ ΒΑΣΙΛΗ
// =====================================================
function createSleigh() {
  const sleigh = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({ color: 0xd50000, emissive: 0x400000, metalness: 0.4, roughness: 0.3 });
  const gold = new THREE.MeshBasicMaterial({ color: 0xffc400 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xffcc99 });
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x333333 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.6, 2.4), red);
  body.position.y = 0.3;
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 0.4), red);
  back.position.set(0, 0.8, 1.0);
  sleigh.add(body, back);

  [-0.75, 0.75].forEach((x) => {
    const runner = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 3.2), gold);
    runner.position.set(x, -0.15, -0.2);
    sleigh.add(runner);
  });

  // Ο Βασίλης
  const santa = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 0.8, 16), red);
  santa.position.set(0, 1.0, 0.3);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 16), skin);
  head.position.set(0, 1.65, 0.3);
  const beard = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 16), white);
  beard.position.set(0, 1.5, 0.05);
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.6, 16), red);
  hat.position.set(0, 2.1, 0.3);
  const pompom = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), white);
  pompom.position.set(0, 2.42, 0.3);
  sleigh.add(santa, head, beard, hat, pompom);

  // Μοτέρ πίσω που λάμπει
  const engine = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.25, 0.3, 16), new THREE.MeshBasicMaterial({ color: 0x00e5ff }));
  engine.rotation.x = Math.PI / 2;
  engine.position.set(0, 0.35, 1.35);
  sleigh.add(engine);

  return sleigh;
}

const player = createSleigh();
scene.add(player);
const target = new THREE.Vector2(0, 0); // πού θέλει να πάει το έλκηθρο

// =====================================================
// ΕΜΠΟΔΙΑ (GLITCH) ΚΑΙ ΔΩΡΑ
// =====================================================
const GLITCH_COLORS = [0xff1744, 0xff00ff, 0x7c4dff];
const edgeMaterial = new THREE.LineBasicMaterial({ color: 0xffffff });

function createGlitch() {
  const size = 1 + Math.random() * 1.4;
  const geometry = new THREE.BoxGeometry(size, size, size);
  const color = GLITCH_COLORS[Math.floor(Math.random() * GLITCH_COLORS.length)];
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 }));
  mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry), edgeMaterial));
  return mesh;
}

function createGift() {
  const gift = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x00c853, emissive: 0x00c853, emissiveIntensity: 0.6 }));
  const ribbonMaterial = new THREE.MeshBasicMaterial({ color: 0xffd600 });
  const ribbon1 = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.05, 0.2), ribbonMaterial);
  const ribbon2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.05, 1.05), ribbonMaterial);
  gift.add(box, ribbon1, ribbon2);
  return gift;
}

let objects = []; // { mesh, isGift }

function spawnObject() {
  const isGift = Math.random() < GIFT_CHANCE;
  const mesh = isGift ? createGift() : createGlitch();
  const angle = Math.random() * Math.PI * 2;
  const r = Math.random() * PLAYER_LIMIT;
  mesh.position.set(Math.cos(angle) * r, Math.sin(angle) * r, SPAWN_Z);
  scene.add(mesh);
  objects.push({ mesh, isGift });
}

function removeObject(obj) {
  scene.remove(obj.mesh);
  objects = objects.filter((o) => o !== obj);
}

// =====================================================
// ΕΚΡΗΞΕΙΣ (ΣΩΜΑΤΙΔΙΑ)
// =====================================================
const particleGeometry = new THREE.BoxGeometry(0.15, 0.15, 0.15);
let particles = []; // { mesh, velocity, life }

function explode(position, color, count) {
  const material = new THREE.MeshBasicMaterial({ color });
  for (let i = 0; i < count; i++) {
    const mesh = new THREE.Mesh(particleGeometry, material);
    mesh.position.copy(position);
    const velocity = new THREE.Vector3(
      (Math.random() - 0.5) * 20,
      (Math.random() - 0.5) * 20,
      (Math.random() - 0.5) * 20
    );
    scene.add(mesh);
    particles.push({ mesh, velocity, life: 0.8 });
  }
}

function updateParticles(dt) {
  particles.forEach((p) => {
    p.life -= dt;
    p.mesh.position.addScaledVector(p.velocity, dt);
    p.mesh.scale.setScalar(Math.max(p.life / 0.8, 0.01));
  });
  particles.filter((p) => p.life <= 0).forEach((p) => scene.remove(p.mesh));
  particles = particles.filter((p) => p.life > 0);
}

// =====================================================
// BOSS
// =====================================================
// Ο boss ρίχνει ένα glitch προς ένα σημείο
function shootAt(from, to, shotSpeed = BOSS_SHOT_SPEED) {
  const mesh = createGlitch();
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

const bossFight = createBossFight({
  scene,
  explode,
  shootAt,
  hurtPlayer: () => hurtPlayer(),
  setTunnelStage,
  onDefeat: () => startFinale(),
  ui: {
    hud: document.getElementById("boss-hud"),
    bar: document.getElementById("boss-bar"),
    stage: document.getElementById("boss-stage"),
    say: (text) => {
      bossMessage.textContent = text;
      bossMessage.classList.remove("hidden");
      clearTimeout(messageTimer);
      messageTimer = setTimeout(() => bossMessage.classList.add("hidden"), 2500);
    },
  },
});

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
  fireTimer = FIRE_COOLDOWN;
  const ball = new THREE.Mesh(snowballGeometry, snowballMaterial);
  ball.position.set(player.position.x, player.position.y + 0.8, player.position.z - 1.5);
  scene.add(ball);
  snowballs.push(ball);
}

function updateSnowballs(dt) {
  fireTimer -= dt;
  snowballs.forEach((ball) => { ball.position.z -= SNOWBALL_SPEED * dt; });

  snowballs.forEach((ball) => {
    const bossPoints = bossFight.hitTest(ball.position);
    if (bossPoints !== 0) {
      score += Math.max(0, bossPoints); // -1 = τη σταμάτησε η ασπίδα του
      ball.userData.used = true;
      return;
    }
    const hit = objects.find((o) => !o.isGift && o.mesh.position.distanceTo(ball.position) < 1.6);
    if (!hit) return;
    score += GLITCH_POINTS;
    explode(hit.mesh.position, 0x00e5ff, 35);
    removeObject(hit);
    ball.userData.used = true;
  });

  snowballs.filter((b) => b.userData.used || b.position.z < SPAWN_Z).forEach((b) => scene.remove(b));
  snowballs = snowballs.filter((b) => !b.userData.used && b.position.z >= SPAWN_Z);
}

// Λέιζερ: καίει ό,τι glitch βρει μπροστά του και τον boss
function updateLaser(dt, wantsLaser) {
  abilities.update(dt, wantsLaser);
  if (!abilities.isLaserOn()) return;
  score += bossFight.applyLaser(dt, abilities.laserHits);
  objects
    .filter((o) => !o.isGift && abilities.laserHits(o.mesh.position, 0.6))
    .forEach((o) => {
      score += LASER_POINTS;
      explode(o.mesh.position, 0xffd600, 20);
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
  if (e.key.toLowerCase() === "q") abilities.tryShield();
  if (e.key.toLowerCase() === "r") goGhost();
});
addEventListener("keyup", (e) => { keys[e.key.toLowerCase()] = false; });
addEventListener("mousemove", (e) => {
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
let state = "menu"; // "menu" | "playing" | "over"
let speed = MENU_SPEED;
let score = 0;
let lives = START_LIVES;
let spawnTimer = 0;
let shake = 0;
let playTime = 0; // δευτερόλεπτα από την αρχή του γύρου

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
  document.getElementById("lives").textContent = "♥ ".repeat(lives);
}

// ---------- HAND MODE ON/OFF (το θυμάται ο browser) ----------
const handStatus = document.getElementById("hand-status");
const handToggle = document.getElementById("hand-toggle");
// Στο κινητό ξεκινάει κλειστό (κρατάς το κινητό, δεν έχεις ελεύθερα χέρια)
let handMode = (localStorage.getItem("handMode") ?? (isTouchDevice ? "off" : "on")) === "on";
let tracking = null; // όσο είναι ανοιχτή η κάμερα: «υπόσχεση» που τελειώνει όταν φορτώσουν χέρια + πρόσωπο

// Ανοίγει κάμερα, χέρια και πρόσωπο. Τελειώνει όταν είναι ΟΛΑ έτοιμα (ή αν αποτύχει η κάμερα).
function startTracking() {
  if (!handMode) return Promise.resolve();
  if (!tracking) {
    tracking = startHandTracking(handStatus).then((ok) => {
      if (ok && tracking) return startHeadTracking(document.getElementById("webcam"));
    });
  }
  return tracking;
}

function showHandMode() {
  handToggle.textContent = `HAND MODE: ${handMode ? "ON" : "OFF"}`;
  handToggle.classList.toggle("off", !handMode);
  if (!handMode) handStatus.textContent = "HAND MODE: OFF — ΒΕΛΑΚΙΑ / WASD";
}

handToggle.addEventListener("click", () => {
  handMode = !handMode;
  localStorage.setItem("handMode", handMode ? "on" : "off");
  if (handMode) {
    startTracking();
  } else if (tracking) {
    tracking = null;
    stopHandTracking(handStatus);
    stopHeadTracking();
  }
  showHandMode();
});
showHandMode();
setupTouchControls({ onShield: () => abilities.tryShield(), onGhost: goGhost });

// Πρώτα ετοιμάζεται η κάμερα, ΜΕΤΑ ξεκινάει το παιχνίδι — για να μη χάσεις ζωές όσο φορτώνει
const loading = document.getElementById("loading");
let launching = false;

async function launch() {
  if (launching) return;
  launching = true;
  if (handMode) {
    loading.classList.remove("hidden");
    await startTracking();
    loading.classList.add("hidden");
  }
  launching = false;
  startGame();
}

function startGame() {
  objects.forEach((o) => scene.remove(o.mesh));
  objects = [];
  snowballs.forEach((b) => scene.remove(b));
  snowballs = [];
  bossFight.reset();
  abilities.reset();
  setTunnelStage(1);
  player.visible = true;
  playTime = 0;
  timeScale = 1;
  victory.classList.add("hidden");
  speed = START_SPEED;
  score = 0;
  lives = START_LIVES;
  target.set(0, 0);
  state = "playing";
  menu.classList.add("hidden");
  gameOver.classList.add("hidden");
  hud.classList.remove("hidden");
  flashScreen("boot");
  shake = 0.6;
}

function winGame() {
  state = "won";
  abilities.reset();
  score += WIN_BONUS;
  document.getElementById("victory-score").textContent = Math.floor(score);
  hud.classList.add("hidden");
  victory.classList.remove("hidden");
  flashScreen("boot");
}

function endGame() {
  state = "over";
  bossFight.reset();
  explode(player.position, 0xff1744, 80);
  player.visible = false;
  document.getElementById("final-score").textContent = Math.floor(score);
  hud.classList.add("hidden");
  gameOver.classList.remove("hidden");
}

document.getElementById("start-button").addEventListener("click", launch);
document.getElementById("restart-button").addEventListener("click", launch);
document.getElementById("victory-button").addEventListener("click", launch);

// =====================================================
// ΣΥΓΚΡΟΥΣΕΙΣ
// =====================================================
function goGhost() {
  if (abilities.tryGhost()) bossFight.lostPlayer();
}

// Χτύπημα στο έλκηθρο. Αν έχει ασπίδα, δεν παθαίνει τίποτα. Αν είναι αόρατο, περνάει από μέσα του.
function hurtPlayer() {
  if (state !== "playing" || abilities.isGhost()) return;
  if (abilities.isShielded()) {
    explode(player.position, 0x00e676, 25);
    return;
  }
  lives -= 1;
  shake = 0.5;
  flashScreen("hit");
  explode(player.position, 0xff1744, 40);
  if (lives <= 0) endGame();
}

function checkCollisions() {
  objects.forEach((obj) => {
    const distance = obj.mesh.position.distanceTo(player.position);
    if (distance > HIT_DISTANCE) return;

    if (obj.isGift) {
      score += GIFT_POINTS;
      explode(obj.mesh.position, 0xffd600, 30);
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

  const pos = starGeometry.attributes.position;
  for (let i = 0; i < STAR_COUNT; i++) {
    let z = pos.getZ(i) + speed * 1.5 * dt;
    if (z > camera.position.z) z -= TUNNEL_LENGTH;
    pos.setZ(i, z);
  }
  pos.needsUpdate = true;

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
    spawnTimer = 18 / speed; // πιο γρήγορα = πιο πυκνά εμπόδια
  }
}

// Επιστρέφει αν ο παίκτης θέλει λέιζερ αυτή τη στιγμή
function readControls(dt) {
  // Χέρια και πρόσωπο ΠΟΤΕ στο ίδιο frame: αλλιώς το frame αργεί και το παιχνίδι «κολλάει»
  if (!updateHand()) updateHead();
  fire(); // οι χιονόμπαλες φεύγουν αυτόματα (το FIRE_COOLDOWN ορίζει τον ρυθμό)
  const wantsLaserByKeyOrTouch = Boolean(keys["e"]) || touch.laser;
  if (!hand.active) {
    readKeyboard(dt);
    readTouch(dt);
    return wantsLaserByKeyOrTouch;
  }
  // δεξί χέρι οδηγεί
  if (hand.steering) target.set(hand.x * PLAYER_LIMIT, hand.y * PLAYER_LIMIT);
  // αριστερό χέρι: ✊ γροθιά → ασπίδα, ✊✊ δύο γροθιές → αόρατος (μία φορά κάθε φορά)
  const changed = hand.action !== lastAction;
  if (changed && hand.action === "shield") abilities.tryShield();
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
  if (shake > 0) {
    shake -= dt;
    camera.position.x += (Math.random() - 0.5) * shake * 2;
    camera.position.y += (Math.random() - 0.5) * shake * 2;
  }
  // όσο πιο γρήγορα, τόσο πιο «ανοιχτή» η κάμερα (αίσθηση ταχύτητας)
  camera.fov = Math.min(MAX_FOV, baseFov() + ((speed - START_SPEED) / (MAX_SPEED - START_SPEED)) * 25);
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
  const dt = realDt * timeScale;
  const time = clock.elapsedTime;

  if (state === "playing") {
    speed = Math.min(speed + SPEED_GAIN * dt, MAX_SPEED);
    score += speed * dt;
    playTime += dt;
    if (playTime > BOSS_AT_SECONDS && !bossFight.hasStarted()) bossFight.start();
    bossFight.update(dt, player.position, !abilities.isGhost());
    const wantsLaser = readControls(dt);
    updatePlayer(dt);
    updateLaser(dt, wantsLaser);
    updateObjects(dt);
    updateSnowballs(dt);
    checkCollisions();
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
});

loop();
