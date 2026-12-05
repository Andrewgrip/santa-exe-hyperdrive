// =====================================================
// 3D ΜΟΝΤΕΛΑ: το έλκηθρο με τον Βασίλη και το δώρο
// Η μπροστινή μεριά του έλκηθρου κοιτάει προς το -z (εκεί που πετάμε).
// =====================================================
import * as THREE from "three";

const SLEIGH_WIDTH = 1.5;

// Το πλαϊνό σχήμα της καρότσας (z = μπρος/πίσω, y = ύψος), με γυριστή μύτη μπροστά
function sleighProfile() {
  const shape = new THREE.Shape();
  const p = (z, y) => [-z, y]; // το σχήμα «ξαπλώνει» μετά, οπότε το z γυρίζει ανάποδα
  shape.moveTo(...p(1.2, 0));
  shape.lineTo(...p(-1.05, 0));
  shape.quadraticCurveTo(...p(-1.55, 0), ...p(-1.5, 0.5));
  shape.quadraticCurveTo(...p(-1.45, 0.85), ...p(-1.15, 0.75));
  shape.quadraticCurveTo(...p(-1.0, 0.55), ...p(-0.7, 0.55));
  shape.lineTo(...p(0.55, 0.55));
  shape.quadraticCurveTo(...p(0.75, 0.6), ...p(0.85, 1.15));
  shape.lineTo(...p(1.3, 1.2));
  shape.lineTo(...p(1.2, 0));
  return shape;
}

function sleighBody(red, goldLine) {
  const geometry = new THREE.ExtrudeGeometry(sleighProfile(), {
    depth: SLEIGH_WIDTH, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 2, curveSegments: 10,
  });
  geometry.rotateY(Math.PI / 2);
  geometry.translate(-SLEIGH_WIDTH / 2, 0, 0);
  const body = new THREE.Mesh(geometry, red);
  body.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 35), goldLine)); // χρυσό τελείωμα
  return body;
}

// Γυριστά πατίνια σαν σκι
function runners(gold) {
  const group = new THREE.Group();
  [-0.65, 0.65].forEach((x) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x, -0.28, 1.45),
      new THREE.Vector3(x, -0.28, -1.2),
      new THREE.Vector3(x, -0.1, -1.75),
      new THREE.Vector3(x, 0.25, -1.7),
    ]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.06, 6), gold));
    [-0.7, 0.7].forEach((z) => {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.3, 6), gold);
      strut.position.set(x, -0.14, z);
      group.add(strut);
    });
  });
  return group;
}

function santaFigure(red, white, skin) {
  const group = new THREE.Group();
  const black = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.4 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.48, 0.85, 16), red);
  body.position.y = 1.0;
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.45, 0.1, 16), black);
  belt.position.y = 0.85;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), skin);
  head.position.y = 1.62;
  const beard = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 12), white);
  beard.scale.set(1, 1.15, 0.8);
  beard.position.set(0, 1.5, -0.12);
  const brim = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.07, 8, 20), white);
  brim.rotation.x = Math.PI / 2;
  brim.position.y = 1.83;
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.6, 16), red);
  hat.position.set(0, 2.1, 0.08);
  hat.rotation.x = 0.35; // η μύτη του σκούφου γέρνει πίσω από τον αέρα
  const pompom = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), white);
  pompom.position.set(0, 2.33, 0.2);
  group.add(body, belt, head, beard, brim, hat, pompom);
  // χέρια μπροστά, σαν να κρατάει τα γκέμια
  [-1, 1].forEach((side) => {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.55, 8), red);
    arm.rotation.x = Math.PI / 2.6;
    arm.position.set(side * 0.38, 1.12, -0.3);
    const mitten = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), white);
    mitten.position.set(side * 0.38, 1.0, -0.55);
    group.add(arm, mitten);
  });
  group.position.z = 0.35;
  return group;
}

// Ο σάκος με τα δώρα πίσω από τον Βασίλη (αυτό βλέπει περισσότερο η κάμερα!)
function giftSack() {
  const group = new THREE.Group();
  const sack = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0x8d5524, emissive: 0x2a1405, roughness: 0.9 })
  );
  sack.scale.set(1, 1.1, 0.8);
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.05, 6, 12), new THREE.MeshBasicMaterial({ color: 0xffd600 }));
  tie.rotation.x = Math.PI / 2;
  tie.position.y = 0.5;
  group.add(sack, tie);
  [[0x00e676, -0.22, 0.55, 0.3], [0x2979ff, 0.2, 0.6, -0.25], [0xff4081, 0.05, 0.72, 0.4]].forEach(([color, x, y, spin]) => {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.5 }));
    box.position.set(x, y, 0);
    box.rotation.set(spin, spin * 2, 0);
    group.add(box);
  });
  group.position.set(-0.15, 1.0, 0.95);
  return group;
}

// Πίσω «μοτέρ»: δαχτυλίδι που λάμπει + φωτεινός πυρήνας
function engine() {
  const group = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.07, 8, 24), new THREE.MeshBasicMaterial({ color: 0x00e5ff }));
  const core = new THREE.Mesh(new THREE.CircleGeometry(0.24, 20), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  core.position.z = 0.01;
  group.add(ring, core);
  group.position.set(0, 0.4, 1.4);
  return group;
}

export function createSleigh() {
  const sleigh = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({ color: 0xd50000, emissive: 0x6a0000, metalness: 0.1, roughness: 0.35 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xffc400, emissive: 0x8a5a00, metalness: 0.3, roughness: 0.35 });
  const goldLine = new THREE.LineBasicMaterial({ color: 0xffd54f });
  const skin = new THREE.MeshStandardMaterial({ color: 0xffcc99 });
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x444444 });

  sleigh.add(sleighBody(red, goldLine), runners(gold), santaFigure(red, white, skin), giftSack(), engine());

  // φανάρι στη μύτη του έλκηθρου
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffe082 }));
  lantern.position.set(0, 0.95, -1.35);
  sleigh.add(lantern);
  return sleigh;
}

// ---------- Δώρο: κουτί με κορδέλα και φιόγκο ----------
// Τα σχήματα και τα υλικά φτιάχνονται μία φορά και μοιράζονται σε όλα τα δώρα
const giftBox = new THREE.BoxGeometry(1, 1, 1);
const ribbonA = new THREE.BoxGeometry(1.04, 1.04, 0.18);
const ribbonB = new THREE.BoxGeometry(0.18, 1.04, 1.04);
const bowLoop = new THREE.TorusGeometry(0.18, 0.06, 6, 14);
const ribbonMaterial = new THREE.MeshBasicMaterial({ color: 0xffd600 });
const giftMaterials = [0x00c853, 0xd50000, 0x2962ff].map(
  (color) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.55, roughness: 0.4 })
);

export function createGift() {
  const gift = new THREE.Group();
  const material = giftMaterials[Math.floor(Math.random() * giftMaterials.length)];
  gift.add(new THREE.Mesh(giftBox, material), new THREE.Mesh(ribbonA, ribbonMaterial), new THREE.Mesh(ribbonB, ribbonMaterial));
  [-1, 1].forEach((side) => {
    const loop = new THREE.Mesh(bowLoop, ribbonMaterial);
    loop.position.set(side * 0.17, 0.6, 0);
    loop.rotation.set(0, Math.PI / 2, side * 0.5);
    gift.add(loop);
  });
  return gift;
}
