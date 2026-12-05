// =====================================================
// ΤΑ «ΗΘΟΠΟΙΑ» ΤΗΣ ΤΑΙΝΙΑΣ: ο Άγιος Βασίλης στο γραφείο του (όπως στο σκίτσο:
// άσπρο γραφείο με κόκκινα πόδια, κόκκινο κουμπί, μολυβοθήκη, γράμματα, laptop),
// ο παράξενος φάκελος, το ψηφιακό «κάτι» και διακοσμητικά κυκλάκια στον αέρα.
// Το δωμάτιο γύρω τους είναι στο workshop.js. Ο Βασίλης κοιτάει προς +z (προς εμάς).
// =====================================================
import * as THREE from "three";
import { buildWorkshop, standard, glow, box, canvasTexture } from "./workshop.js";

export const BUTTON_POSITION = new THREE.Vector3(-0.3, 1.12, -1.75);
export const ENVELOPE_POSITION = new THREE.Vector3(-0.75, 1.07, -1.25);
export const SANTA_HEAD = new THREE.Vector3(0, 1.75, -2.62);
const DESK_TOP = 1.0;
const RED = 0xd32f45;
const CREAM = 0xfaf3ef;

// ---------- Η οθόνη του laptop ----------
// mode: idle (κανονική), noise (χιόνι), warning (η προειδοποίηση), error, chaos
function drawScreen(g, w, h, mode = "idle") {
  if (mode === "idle") {
    g.fillStyle = "#001a0d";
    g.fillRect(0, 0, w, h);
    g.font = "bold 28px monospace";
    g.fillStyle = "#00e676";
    ["SANTA.EXE  v24.12", "ΓΡΑΜΜΑΤΑ: 1.284.903", "ΔΩΡΑ: ΕΤΟΙΜΑ  ✓", "ΤΑΡΑΝΔΟΙ: ΚΟΙΜΟΥΝΤΑΙ"].forEach((line, i) => g.fillText(line, 28, 60 + i * 52));
    return;
  }
  if (mode === "noise" || mode === "chaos") {
    for (let i = 0; i < (mode === "noise" ? 900 : 40); i++) {
      g.fillStyle = mode === "noise" ? (Math.random() > 0.5 ? "#ffffff" : "#111111") : `hsl(${Math.random() * 360}, 100%, 55%)`;
      const big = mode === "chaos";
      g.fillRect(Math.random() * w, Math.random() * h, big ? 30 + Math.random() * 200 : 8, big ? 6 + Math.random() * 40 : 6);
    }
    return;
  }
  // warning / error: προειδοποίηση με ένα μεγάλο κόκκινο κουμπί
  const isError = mode === "error";
  g.fillStyle = isError ? "#2a0000" : "#0b0b12";
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#ffd600";
  for (let i = 0; i < w; i += 40) {
    g.fillRect(i, 0, 20, 12);
    g.fillRect(i + 20, h - 12, 20, 12);
  }
  g.textAlign = "center";
  g.font = "bold 40px sans-serif";
  g.fillStyle = isError ? "#ff1744" : "#ffd600";
  g.fillText(isError ? "⚠ SANTA.EXE HAS" : "SANTA, DON'T PRESS", w / 2, 70);
  g.fillText(isError ? "STOPPED RESPONDING" : "THAT BUTTON!", w / 2, 118);
  const shine = g.createRadialGradient(w / 2 - 20, 205, 8, w / 2, 220, 70);
  shine.addColorStop(0, "#ffcdd2");
  shine.addColorStop(0.35, "#ff1744");
  shine.addColorStop(1, "#5d0000");
  g.fillStyle = shine;
  g.beginPath();
  g.arc(w / 2, 222, 66, 0, Math.PI * 2);
  g.fill();
  if (isError) {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = ["#ff00aa", "#00e5ff", "#ffffff"][i % 3];
      g.fillRect(0, Math.random() * h, w, 2 + Math.random() * 10);
    }
  }
  g.textAlign = "left";
}

// Άσπρο γραφείο με κόκκινα πόδια, μολυβοθήκη και καρέκλα
function createDesk() {
  const desk = new THREE.Group();
  desk.add(box(3.0, 0.1, 1.1, standard(CREAM), 0, DESK_TOP - 0.05, -1.45));
  desk.add(box(3.0, 0.08, 0.02, standard(RED), 0, DESK_TOP - 0.06, -0.89)); // κόκκινη ρίγα μπροστά
  [[-1.4, -0.98], [1.4, -0.98], [-1.4, -1.92], [1.4, -1.92]].forEach(([x, z]) => desk.add(box(0.1, DESK_TOP - 0.1, 0.1, standard(RED), x, (DESK_TOP - 0.1) / 2, z)));

  // μολυβοθήκη με μολύβια
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.26, 16), standard(CREAM));
  cup.position.set(-1.15, DESK_TOP + 0.13, -1.2);
  desk.add(cup);
  [[-0.03, 0xd32f45], [0.03, 0x212121], [0, 0x1565c0]].forEach(([dx, color], i) => {
    const pencil = box(0.025, 0.36, 0.025, standard(color), -1.15 + dx, DESK_TOP + 0.3, -1.2 + (i - 1) * 0.03);
    pencil.rotation.z = dx * 4;
    desk.add(pencil);
  });

  // καρέκλα πίσω από τον Βασίλη
  desk.add(box(1.3, 1.5, 0.15, standard(CREAM), 0, 1.25, -3.05), box(1.3, 0.12, 0.9, standard(CREAM), 0, 0.55, -2.65));
  desk.add(box(1.32, 0.15, 0.17, standard(RED), 0, 2.0, -3.05));
  return desk;
}

// Το laptop δίπλα του. Η οθόνη κοιτάει προς τον Βασίλη.
function createLaptop() {
  const laptop = new THREE.Group();
  laptop.position.set(0.95, DESK_TOP + 0.02, -1.6);
  laptop.lookAt(SANTA_HEAD.x, DESK_TOP + 0.02, SANTA_HEAD.z); // το +z του laptop δείχνει στον Βασίλη
  const grey = standard(0xcfd8dc);
  laptop.add(box(0.8, 0.04, 0.55, grey, 0, 0, 0));
  const hinge = new THREE.Group();
  hinge.position.set(0, 0.02, -0.27);
  hinge.rotation.x = -0.25; // γέρνει λίγο πίσω
  hinge.add(box(0.8, 0.52, 0.03, grey, 0, 0.26, -0.016));
  const screen = canvasTexture(512, 320, drawScreen);
  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.46), new THREE.MeshBasicMaterial({ map: screen.texture }));
  screenMesh.position.set(0, 0.26, 0.001);
  hinge.add(screenMesh);
  laptop.add(hinge);
  return { laptop, screenMesh, redrawScreen: screen.redraw };
}

// Το κόκκινο κουμπί (εμφανίζεται μαγικά πάνω στο γραφείο)
function createButton() {
  const button = new THREE.Group();
  button.position.set(BUTTON_POSITION.x, DESK_TOP, BUTTON_POSITION.z);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.07, 28), standard(CREAM));
  base.position.y = 0.035;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.07, 28), new THREE.MeshToonMaterial({ color: 0xff1744, emissive: 0x7a0010 }));
  cap.position.y = 0.1;
  button.add(base, cap);
  button.scale.setScalar(0.001); // κρυμμένο στην αρχή
  return { button, cap };
}

// Στοίβα με γράμματα από τα παιδιά (πετάνε στον χαμό)
function createLetters() {
  const group = new THREE.Group();
  const colors = [0xffffff, 0xfff8e1, 0xe3f2fd, 0xfce4ec];
  const letters = [];
  for (let i = 0; i < 30; i++) {
    const letter = box(0.32, 0.012, 0.22, standard(colors[i % colors.length]), 0, 0, 0);
    letter.position.set(-1.05 + (Math.random() - 0.5) * 0.2, DESK_TOP + 0.01 + i * 0.013, -1.65 + (Math.random() - 0.5) * 0.2);
    letter.rotation.y = (Math.random() - 0.5) * 0.8;
    letter.add(box(0.05, 0.014, 0.06, glow(0xd50000), 0.11, 0, -0.06)); // γραμματόσημο
    letter.userData.home = letter.position.clone();
    letter.userData.homeRotation = letter.rotation.clone();
    letter.userData.spin = new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    letter.userData.orbit = { radius: 1 + Math.random() * 2.5, speed: 1.5 + Math.random() * 2, height: 1.2 + Math.random() * 3, angle: Math.random() * Math.PI * 2 };
    group.add(letter);
    letters.push(letter);
  }
  return { group, letters };
}

// Ο παράξενος μαύρος φάκελος με την πράσινη σφραγίδα
function createEnvelope() {
  const envelope = new THREE.Group();
  envelope.position.copy(ENVELOPE_POSITION);
  envelope.rotation.y = 0.25;
  envelope.add(box(0.42, 0.02, 0.3, standard(0x1c1c26), 0, 0, 0));
  const flap = new THREE.Group(); // το καπάκι γυρίζει γύρω από την πίσω άκρη
  flap.position.set(0, 0.012, -0.15);
  const flapShape = new THREE.Shape([new THREE.Vector2(-0.21, 0), new THREE.Vector2(0.21, 0), new THREE.Vector2(0, 0.2)]);
  const flapMesh = new THREE.Mesh(new THREE.ShapeGeometry(flapShape), standard(0x2a2a36, { side: THREE.DoubleSide }));
  flapMesh.rotation.x = Math.PI / 2;
  flap.add(flapMesh);
  const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.01, 16), glow(0x00e676));
  seal.position.set(0, 0.002, 0.15);
  flap.add(seal);
  envelope.add(flap);
  const light = new THREE.PointLight(0x00e676, 0, 1.2);
  light.position.set(0, 0.25, 0);
  envelope.add(light);
  return { envelope, flap, envelopeLight: light };
}

// Η «μυστηριώδης ψηφιακή δημιουργία»: ένας κύβος από φως
function createDigitalThing() {
  const thing = new THREE.Group();
  thing.add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), glow(0x00e5ff)));
  thing.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(0.16, 0)), new THREE.LineBasicMaterial({ color: 0xff00aa })));
  thing.visible = false;
  return thing;
}

// Κυκλάκια και γραμμές που αιωρούνται γύρω του, όπως στο σκίτσο
function createDecorations() {
  const group = new THREE.Group();
  const floaters = [];
  const add = (mesh, x, y, z) => {
    mesh.position.set(x, y, z);
    mesh.userData.home = mesh.position.clone();
    mesh.userData.phase = Math.random() * Math.PI * 2;
    group.add(mesh);
    floaters.push(mesh);
  };
  [[0.25, -1.3, 2.9, 0x263238], [0.18, 1.5, 2.6, RED], [0.32, 1.9, 3.4, 0x263238], [0.12, -1.8, 2.0, 0x263238], [0.15, 2.0, 1.6, RED]].forEach(([r, x, y, color]) => {
    add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.012, 8, 40), glow(color)), x, y, -2.9);
  });
  [[0.07, -1.6, 3.1, RED], [0.1, 1.2, 2.9, 0xffab91], [0.05, 2.2, 2.2, RED], [0.06, -2.1, 1.6, RED], [0.09, -0.9, 3.5, 0x263238]].forEach(([r, x, y, color]) => {
    add(new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), glow(color)), x, y, -2.85);
  });
  // λεπτές καμπύλες γραμμές
  [[[-2.6, 2.2], [-1.6, 3.6], [-0.6, 3.0]], [[0.8, 3.3], [1.8, 3.9], [2.5, 2.4]]].forEach((points, i) => {
    const curve = new THREE.QuadraticBezierCurve3(...points.map(([x, y]) => new THREE.Vector3(x, y, -2.95)));
    add(new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 0.008, 4), glow(i ? 0xff8a80 : RED)), 0, 0, 0);
  });
  return { group, floaters };
}

// ---------- Ο Άγιος Βασίλης (κάθεται πίσω από το γραφείο) ----------
function createSanta() {
  const santa = new THREE.Group();
  santa.position.set(0, 0, SANTA_HEAD.z);
  const red = standard(RED);
  const white = standard(0xffffff);
  const skin = standard(0xffd1b3);
  const dark = standard(0x263238);

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 1.1, 24), red);
  body.position.y = 0.95;
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 16), red);
  belly.position.set(0, 0.9, 0.08);
  belly.scale.set(1, 0.9, 0.95);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.09, 10, 28), white);
  collar.position.y = 1.47;
  collar.rotation.x = Math.PI / 2;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 20), skin);
  head.position.y = 1.75;
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), standard(0xff8a80));
  nose.position.set(0, 1.76, 0.3);
  const cheeks = [-0.16, 0.16].map((x) => {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), standard(0xffab91));
    cheek.position.set(x, 1.7, 0.25);
    return cheek;
  });
  const beard = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 20, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), white);
  beard.position.set(0, 1.62, 0.08);
  beard.scale.set(1.05, 1.5, 0.95);
  const moustache = [-1, 1].map((side) => {
    const half = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), white);
    half.position.set(side * 0.08, 1.69, 0.29);
    half.scale.set(1.3, 0.6, 0.6);
    return half;
  });
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.65, 24), red);
  hat.position.set(0.05, 2.2, -0.05);
  hat.rotation.set(-0.3, 0, -0.25);
  const brim = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.08, 10, 28), white);
  brim.position.y = 1.95;
  brim.rotation.x = Math.PI / 2;
  const pompom = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 12), white);
  pompom.position.set(0.22, 2.45, -0.2);
  [-0.11, 0.11].forEach((x) => santa.add(box(0.05, 0.05, 0.02, dark, x, 1.84, 0.28)));        // μάτια
  [-0.11, 0.11].forEach((x) => santa.add(box(0.11, 0.035, 0.02, white, x, 1.93, 0.27)));      // φρύδια
  santa.add(body, belly, collar, head, nose, ...cheeks, beard, ...moustache, hat, brim, pompom);

  // Χέρια: το καθένα γυρίζει από τον ώμο (το μανίκι είναι στον τοπικό άξονα +z)
  const arms = [-1, 1].map((side) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.5, 1.4, 0);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.7, 14), red);
    sleeve.rotation.x = Math.PI / 2;
    sleeve.position.z = 0.35;
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.12, 14), white);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.z = 0.68;
    const mitten = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), white);
    mitten.position.z = 0.8;
    shoulder.add(sleeve, cuff, mitten);
    santa.add(shoulder);
    return shoulder;
  });

  // Ένα γράμμα στο δεξί του χέρι (στη σκηνή που διαβάζει)
  const { texture } = canvasTexture(128, 160, (g, w, h) => {
    g.fillStyle = "#fffdf5";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#1565c0";
    g.lineWidth = 3;
    for (let y = 30; y < h - 10; y += 16) {
      g.beginPath();
      g.moveTo(14, y);
      for (let x = 14; x < w - 14; x += 8) g.lineTo(x, y + Math.sin(x * 0.7 + y) * 2);
      g.stroke();
    }
    g.fillStyle = "#e53935";
    g.font = "28px sans-serif";
    g.fillText("❤", w - 40, h - 14);
  });
  const handLetter = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.4), new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide }));
  handLetter.position.set(0, 0.22, 0.9);
  handLetter.rotation.x = Math.PI / 2;
  arms[1].add(handLetter);
  return { santa, leftArm: arms[0], rightArm: arms[1], handLetter };
}

// Φτιάχνει όλο το σκηνικό και επιστρέφει τα κομμάτια που «παίζουν» στην ταινία
export function buildSet() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x2a1a22);
  scene.fog = new THREE.Fog(0x2a1a22, 12, 24);

  const ambient = new THREE.AmbientLight(0xfff0f0, 0.6);
  const key = new THREE.DirectionalLight(0xfff2e6, 1.4); // κύριο φως, ρίχνει σκιές
  key.position.set(2.5, 6, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -3, near: 1, far: 20 });
  key.shadow.bias = -0.0008;
  const screenLight = new THREE.PointLight(0x00e676, 0.8, 2.2); // απαλό φως από την οθόνη (η θέση μπαίνει πιο κάτω)
  const alarm = new THREE.PointLight(0xff1744, 0, 16); // σβηστό, μέχρι τον χαμό
  alarm.position.set(0, 4.5, 1);
  scene.add(ambient, key, screenLight, alarm);

  const { room, bulbs, flames, fireLight } = buildWorkshop();
  const desk = createDesk();
  const { laptop, screenMesh, redrawScreen } = createLaptop();
  const { button, cap } = createButton();
  const { group: letterPile, letters } = createLetters();
  const { envelope, flap, envelopeLight } = createEnvelope();
  const thing = createDigitalThing();
  const { group: decorations, floaters } = createDecorations();
  const { santa, leftArm, rightArm, handLetter } = createSanta();
  scene.add(room, desk, laptop, button, letterPile, envelope, thing, decorations, santa);

  // σκιές: όλα τα «κανονικά» αντικείμενα ρίχνουν και δέχονται σκιά
  scene.traverse((object) => {
    if (object.isMesh && object.material.isMeshToonMaterial) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });
  scene.updateMatrixWorld(true);
  const screenPosition = screenMesh.getWorldPosition(new THREE.Vector3());
  const screenNormal = new THREE.Vector3(0, 0, 1).transformDirection(screenMesh.matrixWorld);
  screenLight.position.copy(screenPosition).addScaledVector(screenNormal, 0.35);

  return {
    scene, bulbs, flames, fireLight, redrawScreen, screenPosition, screenNormal, button, cap, letters,
    envelope, flap, envelopeLight, thing, floaters, santa, leftArm, rightArm, handLetter, ambient, alarm, screenLight,
  };
}
