// =====================================================
// ΕΚΡΗΞΕΙΣ (ΣΩΜΑΤΙΔΙΑ): μικρά κουτάκια που πετάγονται και σβήνουν
// =====================================================
import * as THREE from "three";

export function createEffects(scene) {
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

  return { explode, updateParticles };
}
