// =====================================================
// 3D ΜΟΝΤΕΛΑ: το έλκηθρο με τον Βασίλη και το δώρο
// Όλα φτιαγμένα από απλά σχήματα (κουτιά, σφαίρες, κώνους).
// =====================================================
import * as THREE from "three";

export function createSleigh() {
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

export function createGift() {
  const gift = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x00c853, emissive: 0x00c853, emissiveIntensity: 0.6 }));
  const ribbonMaterial = new THREE.MeshBasicMaterial({ color: 0xffd600 });
  const ribbon1 = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.05, 0.2), ribbonMaterial);
  const ribbon2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.05, 1.05), ribbonMaterial);
  gift.add(box, ribbon1, ribbon2);
  return gift;
}
