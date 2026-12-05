// =====================================================
// ΤΟ ΣΚΗΝΙΚΟ ΤΗΣ ΕΙΣΑΓΩΓΗΣ: το εργαστήριο του Βασίλη
// Δωμάτιο, δέντρο, υπολογιστής, το κόκκινο κουμπί, ο Βασίλης και το ξωτικό.
// Όλα από απλά σχήματα. Οι θέσεις είναι σε «μέτρα» (το πάτωμα είναι στο y = 0).
// =====================================================
import * as THREE from "three";

export const BUTTON_POSITION = new THREE.Vector3(1.3, 1.12, 0.7);
export const SCREEN_POSITION = new THREE.Vector3(0, 2.05, -1.75);

const standard = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...extra });
const glow = (color) => new THREE.MeshBasicMaterial({ color });

function box(w, h, d, material, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  return mesh;
}

// Ζωγραφίζουμε σε έναν «καμβά» και τον κολλάμε σαν εικόνα σε ένα 3D επίπεδο
function canvasTexture(width, height, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const redraw = (...args) => {
    draw(canvas.getContext("2d"), width, height, ...args);
    texture.needsUpdate = true;
  };
  redraw();
  return { texture, redraw };
}

// ---------- Δωμάτιο ----------
function createRoom() {
  const room = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), standard(0x3e2723));
  floor.rotation.x = -Math.PI / 2;
  room.add(floor);
  room.add(box(14, 6, 0.2, standard(0x1a237e), 0, 3, -3.5));   // πίσω τοίχος
  room.add(box(0.2, 6, 10, standard(0x151c5c), -6, 3, 1.5));   // αριστερός τοίχος

  // Παράθυρο με νύχτα και φεγγάρι
  const { texture } = canvasTexture(256, 256, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#020b2e");
    sky.addColorStop(1, "#1b3a6b");
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#fff8e1";
    g.beginPath();
    g.arc(180, 70, 34, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#ffffff";
    for (let i = 0; i < 60; i++) g.fillRect(Math.random() * w, Math.random() * h * 0.7, 2, 2);
    g.fillStyle = "#e3f2fd"; // χιονισμένοι λόφοι
    g.beginPath();
    g.moveTo(0, h);
    g.quadraticCurveTo(80, 170, 160, 210);
    g.quadraticCurveTo(220, 180, w, 200);
    g.lineTo(w, h);
    g.fill();
  });
  const windowPane = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), new THREE.MeshBasicMaterial({ map: texture }));
  windowPane.position.set(-3, 3.4, -3.38);
  room.add(windowPane);
  const frame = standard(0x5d4037);
  room.add(box(2.5, 0.15, 0.15, frame, -3, 4.55, -3.33), box(2.5, 0.15, 0.15, frame, -3, 2.25, -3.33));
  room.add(box(0.15, 2.4, 0.15, frame, -4.2, 3.4, -3.33), box(0.15, 2.4, 0.15, frame, -1.8, 3.4, -3.33));
  room.add(box(0.08, 2.3, 0.1, frame, -3, 3.4, -3.33), box(2.3, 0.08, 0.1, frame, -3, 3.4, -3.33));
  return room;
}

// ---------- Χριστουγεννιάτικο δέντρο με λαμπάκια ----------
function createTree() {
  const tree = new THREE.Group();
  tree.position.set(-4.3, 0, -1.8);
  tree.add(box(0.3, 0.5, 0.3, standard(0x4e342e), 0, 0.25, 0));
  [[1.3, 1.4, 1.0], [1.0, 1.2, 1.8], [0.7, 1.0, 2.5]].forEach(([radius, height, y]) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(radius, height, 10), standard(0x1b5e20));
    cone.position.y = y;
    tree.add(cone);
  });
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.2), glow(0xffd600));
  star.position.y = 3.15;
  tree.add(star);
  const bulbs = [];
  const colors = [0xff1744, 0xffd600, 0x00e5ff, 0x76ff03];
  for (let i = 0; i < 28; i++) {
    const y = 0.7 + Math.random() * 2.1;
    const radius = (1.3 * (3.1 - y)) / 2.6;
    const angle = Math.random() * Math.PI * 2;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), glow(colors[i % colors.length]));
    bulb.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    bulb.userData.phase = Math.random() * Math.PI * 2;
    tree.add(bulb);
    bulbs.push(bulb);
  }
  return { tree, bulbs };
}

// ---------- Γραφείο και υπολογιστής ----------
const SCREEN_TEXTS = {
  ok: ["SANTA.EXE  v24.12", "ΔΩΡΑ: 7.952.114.003  ✓", "ΕΛΚΗΘΡΟ: ΕΤΟΙΜΟ  ✓", "ΤΑΡΑΝΔΟΙ: ΚΟΙΜΟΥΝΤΑΙ"],
  error: ["⚠ SANTA.EXE HAS", "STOPPED RESPONDING", "", "SYSTEM OVERRIDE..."],
};

function drawScreen(g, w, h, mode = "ok") {
  const isError = mode === "error";
  g.fillStyle = isError ? "#2a0000" : "#001a0d";
  g.fillRect(0, 0, w, h);
  g.font = "bold 30px monospace";
  g.fillStyle = isError ? "#ff1744" : "#00e676";
  SCREEN_TEXTS[isError ? "error" : "ok"].forEach((line, i) => g.fillText(line, 24, 56 + i * 48));
  if (isError) {
    // «σπασμένες» γραμμές σαν χαλασμένη εικόνα
    for (let i = 0; i < 8; i++) {
      g.fillStyle = ["#ff00aa", "#00e5ff", "#ffffff"][i % 3];
      g.fillRect(0, Math.random() * h, w, 2 + Math.random() * 10);
    }
  }
}

function createDesk() {
  const desk = new THREE.Group();
  const wood = standard(0x6d4c41);
  desk.add(box(3.2, 0.12, 1.3, wood, 0, 1, -1.6));
  [-1.45, 1.45].forEach((x) => desk.add(box(0.12, 1, 1.2, wood, x, 0.5, -1.6)));
  desk.add(box(0.15, 0.6, 0.15, standard(0x263238), 0, 1.35, -1.85)); // βάση οθόνης
  desk.add(box(2.3, 1.4, 0.12, standard(0x263238), 0, 2.05, -1.86));  // πλαίσιο οθόνης
  const screen = canvasTexture(512, 300, drawScreen);
  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.23), new THREE.MeshBasicMaterial({ map: screen.texture }));
  screenMesh.position.copy(SCREEN_POSITION);
  desk.add(screenMesh);
  desk.add(box(1.2, 0.05, 0.4, standard(0x37474f), 0, 1.09, -1.2)); // πληκτρολόγιο
  return { desk, redrawScreen: screen.redraw };
}

// ---------- Το κόκκινο κουμπί ----------
function createButton() {
  const group = new THREE.Group();
  group.add(box(0.7, 1, 0.7, standard(0x37474f, { metalness: 0.6 }), BUTTON_POSITION.x, 0.5, BUTTON_POSITION.z));
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.06, 24), standard(0xffd600));
  base.position.set(BUTTON_POSITION.x, 1.03, BUTTON_POSITION.z);
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.24, 0.14, 24),
    standard(0xff1744, { emissive: 0xb00020, emissiveIntensity: 0.8 })
  );
  cap.position.copy(BUTTON_POSITION);
  group.add(base, cap);

  // Ταμπέλα «DO NOT PRESS» σε ένα κοντάρι
  const { texture } = canvasTexture(256, 128, (g, w, h) => {
    for (let i = -4; i < 12; i++) {
      g.fillStyle = i % 2 ? "#ffd600" : "#111";
      g.beginPath();
      g.moveTo(i * 32, 0);
      g.lineTo(i * 32 + 32, 0);
      g.lineTo(i * 32 + 32 - h, h);
      g.lineTo(i * 32 - h, h);
      g.fill();
    }
    g.fillStyle = "#111";
    g.fillRect(14, 30, w - 28, h - 60);
    g.fillStyle = "#ff1744";
    g.font = "bold 34px sans-serif";
    g.textAlign = "center";
    g.fillText("DO NOT PRESS", w / 2, h / 2 + 12);
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide }));
  sign.position.set(BUTTON_POSITION.x - 0.15, 1.75, BUTTON_POSITION.z - 0.3);
  sign.rotation.y = 0.35;
  group.add(sign, box(0.04, 0.75, 0.04, standard(0x9e9e9e), BUTTON_POSITION.x - 0.15, 1.2, BUTTON_POSITION.z - 0.32));
  return { button: group, cap };
}

// ---------- Ο Βασίλης (όρθιος, με χέρι που κινείται) ----------
function createSanta() {
  const santa = new THREE.Group();
  const red = standard(0xd50000, { emissive: 0x3a0000 });
  const white = standard(0xffffff, { emissive: 0x222222 });
  const skin = standard(0xffcc99);
  const black = standard(0x212121);

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 1.1, 20), red);
  body.position.y = 0.95;
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.52, 0.12, 20), black);
  belt.position.y = 0.85;
  const buckle = box(0.18, 0.14, 0.05, glow(0xffd600), 0, 0.85, 0.52);
  [-0.18, 0.18].forEach((x) => santa.add(box(0.22, 0.4, 0.3, black, x, 0.2, 0.05)));
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 20), skin);
  head.position.y = 1.75;
  const beard = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 20, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.65), white);
  beard.position.set(0, 1.7, 0.08);
  beard.scale.set(1, 1.3, 0.9);
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.65, 20), red);
  hat.position.set(0, 2.2, -0.05);
  hat.rotation.x = -0.3;
  const brim = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.07, 8, 24), white);
  brim.position.y = 1.95;
  brim.rotation.x = Math.PI / 2;
  const pompom = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), white);
  pompom.position.set(0, 2.5, -0.22);
  [-0.11, 0.11].forEach((x) => santa.add(box(0.05, 0.05, 0.02, black, x, 1.8, 0.28)));  // μάτια
  santa.add(body, belt, buckle, head, beard, hat, brim, pompom);

  // Χέρια: το καθένα γυρίζει από τον ώμο
  const arms = [-1, 1].map((side) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.5, 1.4, 0);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.7, 12), red);
    sleeve.rotation.x = Math.PI / 2;
    sleeve.position.z = 0.35;
    const mitten = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), white);
    mitten.position.z = 0.75;
    shoulder.add(sleeve, mitten);
    santa.add(shoulder);
    return shoulder;
  });
  return { santa, leftArm: arms[0], rightArm: arms[1] };
}

// ---------- Το ξωτικό ----------
function createElf() {
  const elf = new THREE.Group();
  const green = standard(0x2e7d32);
  const skin = standard(0xffcc99);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.32, 0.6, 16), green);
  body.position.y = 0.6;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16), skin);
  head.position.y = 1.08;
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 16), standard(0xd50000));
  hat.position.set(0, 1.45, -0.08);
  hat.rotation.x = -0.5;
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), glow(0xffd600));
  bell.position.set(0, 1.62, -0.32);
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.25, 8), skin);
    ear.position.set(side * 0.24, 1.12, 0);
    ear.rotation.z = -side * 1.2;
    elf.add(ear);
  });
  const mouth = box(0.12, 0.08, 0.02, standard(0x3e0000), 0, 1.0, 0.21); // ανοιχτό στόμα — φωνάζει!
  [-0.08, 0.08].forEach((x) => elf.add(box(0.04, 0.05, 0.02, standard(0x111111), x, 1.13, 0.2)));
  const legs = [-0.12, 0.12].map((x) => {
    const leg = box(0.12, 0.35, 0.12, green, x, 0.18, 0);
    elf.add(leg);
    return leg;
  });
  const arms = [-1, 1].map((side) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.3, 0.8, 0);
    const arm = box(0.09, 0.4, 0.09, green, 0, 0.2, 0);
    shoulder.add(arm);
    elf.add(shoulder);
    return shoulder;
  });
  elf.add(body, head, hat, bell, mouth);
  return { elf, elfArms: arms, elfLegs: legs };
}

// ---------- Χιόνι που πέφτει ----------
function createSnow() {
  const count = 300;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 12;
    positions[i * 3 + 1] = Math.random() * 6;
    positions[i * 3 + 2] = -3 + Math.random() * 7;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  return new THREE.Points(geometry, new THREE.PointsMaterial({ color: 0xffffff, size: 0.04, transparent: true, opacity: 0.6 }));
}

// Φτιάχνει όλο το σκηνικό και επιστρέφει τα κομμάτια που «παίζουν» στην ταινία
export function buildSet() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05071a);
  scene.fog = new THREE.Fog(0x05071a, 10, 22);

  scene.add(new THREE.AmbientLight(0x8090ff, 0.5));
  const moon = new THREE.DirectionalLight(0x9fb7ff, 1.2);
  moon.position.set(-3, 5, 4);
  scene.add(moon);
  const warm = new THREE.PointLight(0xffa040, 25, 12); // ζεστό φως, σαν από τζάκι
  warm.position.set(3, 3, 2);
  scene.add(warm);
  const screenLight = new THREE.PointLight(0x00e676, 6, 5);
  screenLight.position.set(0, 2, -1);
  scene.add(screenLight);
  const alarm = new THREE.PointLight(0xff1744, 0, 16); // σβηστό, μέχρι τον συναγερμό
  alarm.position.set(0, 4.5, 1);
  scene.add(alarm);

  const { tree, bulbs } = createTree();
  const { desk, redrawScreen } = createDesk();
  const { button, cap } = createButton();
  const { santa, leftArm, rightArm } = createSanta();
  const { elf, elfArms, elfLegs } = createElf();
  const snow = createSnow();
  scene.add(createRoom(), tree, desk, button, santa, elf, snow);

  return { scene, bulbs, redrawScreen, cap, santa, leftArm, rightArm, elf, elfArms, elfLegs, snow, alarm, warm, screenLight };
}
