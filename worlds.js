// =====================================================
// ΚΟΣΜΟΙ — κάθε λίγο αλλάζει το τούνελ: χρώματα, ομίχλη, εμπόδια
// Μετά τον τελευταίο κόσμο έρχεται ο boss.
// =====================================================
import * as THREE from "three";

const edgeMaterial = new THREE.LineBasicMaterial({ color: 0xffffff });

// Μια «κορνίζα» από άσπρες ακμές γύρω από ένα σχήμα: φαίνεται πιο νέον
function withEdges(geometry, material) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry), edgeMaterial));
  return mesh;
}

const randomOf = (list) => list[Math.floor(Math.random() * list.length)];

// ---------- Εμπόδια κάθε κόσμου ----------
export function glitchCube() {
  const size = 1 + Math.random() * 1.4;
  const color = randomOf([0xff1744, 0xff00ff, 0x7c4dff]);
  return withEdges(
    new THREE.BoxGeometry(size, size, size),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 })
  );
}

function iceCrystal() {
  const size = 0.9 + Math.random();
  return withEdges(
    new THREE.OctahedronGeometry(size, 0),
    new THREE.MeshBasicMaterial({ color: randomOf([0x80d8ff, 0xb3e5fc, 0x40c4ff]), transparent: true, opacity: 0.7 })
  );
}

function candy() {
  const candyGroup = new THREE.Group();
  const size = 0.6 + Math.random() * 0.5;
  // στρογγυλή καραμέλα με «περιτύλιγμα» δεξιά-αριστερά
  candyGroup.add(withEdges(new THREE.SphereGeometry(size, 10, 8), new THREE.MeshBasicMaterial({ color: randomOf([0xff4081, 0xff1744, 0xffffff]) })));
  [-1, 1].forEach((side) => {
    const wrap = new THREE.Mesh(new THREE.ConeGeometry(size * 0.6, size, 6), new THREE.MeshBasicMaterial({ color: 0xff80ab }));
    wrap.rotation.z = (side * Math.PI) / 2;
    wrap.position.x = side * size * 1.3;
    candyGroup.add(wrap);
  });
  return candyGroup;
}

// ---------- Οι κόσμοι ----------
export const WORLDS = [
  {
    name: "CYBER GRID",
    rings: [0x00e5ff, 0xff00aa],
    lines: 0x4a2bff,
    fog: 0x020008,
    stars: 0xaaddff,
    sky: [0x1a0050, 0x000000, 0xff00aa], // πάνω, κάτω, «σύννεφα»
    trail: 0x00e5ff,
    obstacle: glitchCube,
  },
  {
    name: "ICE CAVE",
    rings: [0xe1f5fe, 0x40c4ff],
    lines: 0x82b1ff,
    fog: 0x01102a,
    stars: 0xffffff,
    sky: [0x0a3d7a, 0x000814, 0x80d8ff],
    trail: 0xb3e5fc,
    obstacle: iceCrystal,
  },
  {
    name: "CANDY CORE",
    rings: [0xff1744, 0xffffff],
    lines: 0xff4081,
    fog: 0x1a0010,
    stars: 0xffc1e3,
    sky: [0x5c0033, 0x0d0006, 0xff80ab],
    trail: 0xff4081,
    obstacle: candy,
  },
];

// Βάφει όλη τη σκηνή στα χρώματα του κόσμου
export function applyWorld(world, { scene, rings, lines, stars, sky, trail }) {
  rings.forEach((ring, i) => ring.material.color.set(world.rings[i % 2]));
  lines.forEach((line) => line.material.color.set(world.lines));
  scene.fog.color.set(world.fog);
  scene.background.set(world.fog);
  stars.material.color.set(world.stars);
  sky.setColors(world.sky);
  trail.setTint(world.trail);
}

// Σε ποιον κόσμο είμαστε: οι κόσμοι μοιράζονται ίσα τον χρόνο ως τον boss
export function worldIndexAt(playTime, bossAt) {
  const index = Math.floor((playTime / bossAt) * WORLDS.length);
  return Math.min(index, WORLDS.length - 1);
}
