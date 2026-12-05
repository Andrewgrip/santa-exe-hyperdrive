// =====================================================
// ΤΟ ΕΡΓΑΣΤΗΡΙΟ ΤΟΥ ΑΓΙΟΥ ΒΑΣΙΛΗ (το δωμάτιο γύρω από το γραφείο)
// Ξύλινο πάτωμα, τοίχοι, παράθυρο με φεγγάρι, τζάκι με φωτιά,
// ράφια με παιχνίδια, γιρλάντα με λαμπάκια και δέντρο.
// Οι θέσεις είναι σε «μέτρα»: το πάτωμα είναι στο y = 0, ο πίσω τοίχος στο z = -3.5.
// =====================================================
import * as THREE from "three";

// Στυλ «κινούμενου σχεδίου»: λίγοι, καθαροί τόνοι φωτός αντί για ομαλή σκίαση
const TOON_STEPS = (() => {
  const texture = new THREE.DataTexture(new Uint8Array([90, 170, 255]), 3, 1, THREE.RedFormat);
  texture.minFilter = texture.magFilter = THREE.NearestFilter;
  texture.needsUpdate = true;
  return texture;
})();
export const standard = (color, extra = {}) => new THREE.MeshToonMaterial({ color, gradientMap: TOON_STEPS, ...extra });
export const glow = (color) => new THREE.MeshBasicMaterial({ color });

export function box(w, h, d, material, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  return mesh;
}

// Ζωγραφίζουμε σε έναν «καμβά» και τον κολλάμε σαν εικόνα πάνω σε 3D αντικείμενα
export function canvasTexture(width, height, draw) {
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

// Σανίδες ξύλου (για πάτωμα και τοίχους)
function planks(base, line, repeatX, repeatY) {
  const { texture } = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) {
      g.fillStyle = `rgba(0,0,0,${0.05 + Math.random() * 0.12})`; // κάθε σανίδα λίγο διαφορετική
      g.fillRect(0, i * 32, w, 32);
      g.fillStyle = line;
      g.fillRect(0, i * 32, w, 2);
      g.fillRect(((i * 97) % w), i * 32, 2, 32);
    }
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  return texture;
}

function createWalls(room) {
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), standard(0xffffff, { map: planks("#d9a877", "#b07d52", 4, 4) }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = 1;
  room.add(floor);
  const wall = standard(0xffffff, { map: planks("#f6e3df", "#e3c4bd", 3, 1.5) });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(16, 7), wall);
  back.position.set(0, 3.5, -3.5);
  const left = new THREE.Mesh(new THREE.PlaneGeometry(12, 7), wall);
  left.position.set(-6.5, 3.5, 1);
  left.rotation.y = Math.PI / 2;
  room.add(back, left);
  const trim = standard(0xd32f45);
  room.add(box(16, 0.25, 0.1, trim, 0, 0.12, -3.45), box(16, 0.2, 0.15, trim, 0, 6.2, -3.42));
}

// Παράθυρο: νύχτα, φεγγάρι, χιονισμένοι λόφοι
function createWindow(room) {
  const { texture } = canvasTexture(256, 256, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#020b2e");
    sky.addColorStop(1, "#2a4a85");
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    const moon = g.createRadialGradient(180, 70, 10, 180, 70, 70);
    moon.addColorStop(0, "rgba(255,248,225,1)");
    moon.addColorStop(0.45, "rgba(255,248,225,0.9)");
    moon.addColorStop(0.5, "rgba(255,248,225,0.25)");
    moon.addColorStop(1, "rgba(255,248,225,0)");
    g.fillStyle = moon;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#ffffff";
    for (let i = 0; i < 70; i++) g.fillRect(Math.random() * w, Math.random() * h * 0.7, 1.5, 1.5);
    g.fillStyle = "#e3f2fd";
    g.beginPath();
    g.moveTo(0, h);
    g.quadraticCurveTo(80, 170, 160, 210);
    g.quadraticCurveTo(220, 180, w, 200);
    g.lineTo(w, h);
    g.fill();
  });
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), new THREE.MeshBasicMaterial({ map: texture }));
  pane.position.set(-3.6, 3.6, -3.47);
  const frame = standard(0xfafafa);
  room.add(pane);
  room.add(box(2.5, 0.15, 0.15, frame, -3.6, 4.75, -3.4), box(2.7, 0.2, 0.35, frame, -3.6, 2.45, -3.33));
  room.add(box(0.15, 2.4, 0.15, frame, -4.8, 3.6, -3.4), box(0.15, 2.4, 0.15, frame, -2.4, 3.6, -3.4));
  room.add(box(0.07, 2.3, 0.1, frame, -3.6, 3.6, -3.4), box(2.3, 0.07, 0.1, frame, -3.6, 3.6, -3.4));
  room.add(box(2.6, 0.12, 0.3, standard(0xffffff), -3.6, 2.6, -3.3)); // χιόνι στο περβάζι
}

// Τζάκι με φωτιά που τρεμοπαίζει. Επιστρέφει τις φλόγες και το φως της φωτιάς.
function createFireplace(room) {
  const stone = standard(0xfafafa);
  const x = 4;
  const z = -3.1;
  room.add(box(2.6, 0.3, 0.9, stone, x, 2.4, z + 0.05));          // ράφι πάνω από το τζάκι
  room.add(box(0.5, 2.3, 0.8, stone, x - 1.05, 1.15, z));
  room.add(box(0.5, 2.3, 0.8, stone, x + 1.05, 1.15, z));
  room.add(box(1.6, 0.6, 0.8, stone, x, 1.95, z));
  room.add(box(1.6, 1.65, 0.1, standard(0x110805), x, 0.83, z - 0.35)); // μαύρο εσωτερικό
  room.add(box(1.0, 0.12, 0.15, standard(0x4e342e), x, 0.1, z + 0.05), box(0.9, 0.12, 0.15, standard(0x5d4037), x, 0.2, z - 0.05)); // κούτσουρα

  const flames = [];
  [[0, 0.75, 0xff6d00], [-0.25, 0.55, 0xff9100], [0.25, 0.6, 0xff9100], [0, 0.45, 0xffd600], [-0.12, 0.35, 0xffea00]].forEach(([fx, height, color]) => {
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.18, height, 8), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending }));
    flame.position.set(x + fx, 0.25 + height / 2, z);
    flame.userData.base = height;
    room.add(flame);
    flames.push(flame);
  });

  // Κάλτσες κρεμασμένες στο ράφι
  [-0.7, 0, 0.7].forEach((sx, i) => {
    const color = [0xd50000, 0x2e7d32, 0xd50000][i];
    room.add(box(0.22, 0.4, 0.08, standard(color), x + sx, 2.0, z + 0.55));
    room.add(box(0.3, 0.12, 0.09, standard(color), x + sx + 0.05, 1.8, z + 0.55));
    room.add(box(0.24, 0.1, 0.09, standard(0xffffff), x + sx, 2.2, z + 0.55));
  });

  const fireLight = new THREE.PointLight(0xff7a1a, 6, 6, 1.6);
  fireLight.position.set(x, 1.0, z + 0.9);
  room.add(fireLight);
  return { flames, fireLight };
}

// Ράφια με παιχνίδια πάνω από το γραφείο
function createShelves(room) {
  const wood = standard(0xd32f45);
  const colors = [0xd50000, 0x2e7d32, 0x1565c0, 0xffd600, 0x8e24aa, 0xff6d00];
  [3.35, 4.35].forEach((y, row) => {
    room.add(box(4.2, 0.08, 0.45, wood, 0, y, -3.25));
    for (let i = 0; i < 7; i++) {
      const tx = -1.8 + i * 0.6 + (row ? 0.25 : 0);
      const color = colors[(i + row * 3) % colors.length];
      const kind = (i + row) % 3;
      if (kind === 0) { // κουτί δώρου με κορδέλα
        const size = 0.25 + ((i * 7) % 3) * 0.05;
        room.add(box(size, size, size, standard(color), tx, y + size / 2 + 0.04, -3.2));
        room.add(box(size + 0.01, size + 0.01, 0.05, standard(0xffd600), tx, y + size / 2 + 0.04, -3.2));
      } else if (kind === 1) { // μπάλα
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), standard(color));
        ball.position.set(tx, y + 0.18, -3.2);
        room.add(ball);
      } else { // στρατιωτάκι
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.28, 10), standard(color));
        body.position.set(tx, y + 0.18, -3.2);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), standard(0xffcc99));
        head.position.set(tx, y + 0.38, -3.2);
        room.add(body, head, box(0.12, 0.12, 0.12, standard(0x212121), tx, y + 0.48, -3.2));
      }
    }
  });
}

// Γιρλάντα που κρέμεται στον πίσω τοίχο, με λαμπάκια
function createGarland(room, bulbs) {
  const colors = [0xff1744, 0xffd600, 0x00e5ff, 0x76ff03];
  for (let part = 0; part < 4; part++) {
    const x0 = -6 + part * 3;
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x0, 5.6, -3.35), new THREE.Vector3(x0 + 1.5, 4.9, -3.3), new THREE.Vector3(x0 + 3, 5.6, -3.35));
    room.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.07, 6), standard(0x1b5e20)));
    for (let i = 1; i < 6; i++) {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), glow(colors[(i + part) % colors.length]));
      bulb.position.copy(curve.getPoint(i / 6)).add(new THREE.Vector3(0, -0.08, 0.06));
      bulb.userData.phase = Math.random() * Math.PI * 2;
      room.add(bulb);
      bulbs.push(bulb);
    }
  }
}

function createTree(room, bulbs) {
  const tree = new THREE.Group();
  tree.position.set(-5.2, 0, -2.2);
  tree.add(box(0.3, 0.5, 0.3, standard(0x4e342e), 0, 0.25, 0));
  [[1.3, 1.4, 1.0], [1.0, 1.2, 1.8], [0.7, 1.0, 2.5]].forEach(([radius, height, y]) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(radius, height, 12), standard(0x1b5e20));
    cone.position.y = y;
    tree.add(cone);
  });
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.2), glow(0xffd600));
  star.position.y = 3.15;
  tree.add(star);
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
  // δώρα κάτω από το δέντρο
  [[0.9, 0.2, 0xd50000], [-0.6, 0.5, 0x1565c0], [0.3, 0.8, 0xffd600]].forEach(([gx, gz, color]) => {
    tree.add(box(0.45, 0.35, 0.45, standard(color), gx, 0.18, gz));
  });
  room.add(tree);
}

export function buildWorkshop() {
  const room = new THREE.Group();
  const bulbs = [];
  createWalls(room);
  createWindow(room);
  createShelves(room);
  createGarland(room, bulbs);
  createTree(room, bulbs);
  const { flames, fireLight } = createFireplace(room);
  return { room, bulbs, flames, fireLight };
}
