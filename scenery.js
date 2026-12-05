// =====================================================
// ΣΚΗΝΙΚΟ ΓΥΡΩ ΑΠΟ ΤΟ ΤΟΥΝΕΛ
//   ουρανός-νεφέλωμα · γραμμές ταχύτητας · σπίθες πίσω από το έλκηθρο
// =====================================================
import * as THREE from "three";

// ---------- Ουρανός: τεράστια σφαίρα με χρώματα που «κυματίζουν» ----------
const SKY_RADIUS = 300;

export function createSky() {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      top: { value: new THREE.Color(0x12003a) },
      bottom: { value: new THREE.Color(0x000000) },
      accent: { value: new THREE.Color(0xff00aa) },
      time: { value: 0 },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 top, bottom, accent;
      uniform float time;
      varying vec3 vDir;
      void main() {
        float h = vDir.y * 0.5 + 0.5;
        vec3 color = mix(bottom, top, smoothstep(0.0, 1.0, h));
        // «σύννεφα» νεφελώματος από απλά κύματα
        float cloud = sin(vDir.x * 6.0 + time * 0.2) * sin(vDir.y * 5.0 - time * 0.15) * sin(vDir.z * 4.0 + vDir.x * 3.0);
        color += accent * smoothstep(0.2, 0.9, cloud) * 0.35;
        // μακρινά αστεράκια
        float star = step(0.9985, fract(sin(dot(floor(vDir * 400.0), vec3(12.9898, 78.233, 45.164))) * 43758.5453));
        gl_FragColor = vec4(color + star * 0.8, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(SKY_RADIUS, 32, 16), material);
  sky.renderOrder = -1;

  return {
    object: sky,
    setColors([top, bottom, accent]) {
      material.uniforms.top.value.set(top);
      material.uniforms.bottom.value.set(bottom);
      material.uniforms.accent.value.set(accent);
    },
    update(time) { material.uniforms.time.value = time; },
  };
}

// ---------- Γραμμές ταχύτητας: όσο πιο γρήγορα πας, τόσο πιο μακριές ----------
const STREAK_STRETCH = 0.035; // μήκος γραμμής = ταχύτητα × αυτό
const STREAK_SPEED = 1.5;     // περνάνε πιο γρήγορα από τα δαχτυλίδια

export function createStreaks(count, tunnelLength, tunnelRadius) {
  const positions = new Float32Array(count * 6); // 2 σημεία ανά γραμμή
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const r = 2 + Math.random() * (tunnelRadius - 2.5);
    const z = -Math.random() * tunnelLength;
    positions.set([Math.cos(angle) * r, Math.sin(angle) * r, z, Math.cos(angle) * r, Math.sin(angle) * r, z], i * 6);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const streaks = new THREE.LineSegments(
    geometry,
    new THREE.LineBasicMaterial({ color: 0xaaddff, transparent: true, opacity: 0.75 })
  );

  function update(dt, speed, cameraZ) {
    const length = Math.max(speed * STREAK_STRETCH, 0.1);
    for (let i = 0; i < count; i++) {
      let z = positions[i * 6 + 2] + speed * STREAK_SPEED * dt;
      if (z > cameraZ) z -= tunnelLength;
      positions[i * 6 + 2] = z;
      positions[i * 6 + 5] = z - length;
    }
    geometry.attributes.position.needsUpdate = true;
  }

  return { object: streaks, update };
}

// ---------- Σπίθες πίσω από το έλκηθρο ----------
const TRAIL_LIFE = 0.7;
const TRAIL_BACK = 4;       // πόσο γρήγορα «μένουν πίσω» οι σπίθες
const TRAIL_BRIGHTNESS = 0.7;

function sparkTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d");
  const glow = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  glow.addColorStop(0, "rgba(255,255,255,1)");
  glow.addColorStop(0.35, "rgba(255,255,255,0.6)");
  glow.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

export function createTrail(count) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const life = new Float32Array(count);
  const drift = new Float32Array(count * 2);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({
    size: 0.22, map: sparkTexture(), vertexColors: true, transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  points.frustumCulled = false;

  const tint = new THREE.Color(0x00e5ff);
  const gold = new THREE.Color(0xffd54f);
  let next = 0;
  let spawnTimer = 0;
  const SPAWN_EVERY = TRAIL_LIFE / count;

  function spawn(from) {
    const i = next;
    next = (next + 1) % count;
    positions.set([from.x + (Math.random() - 0.5) * 0.5, from.y + (Math.random() - 0.5) * 0.3, from.z], i * 3);
    drift[i * 2] = (Math.random() - 0.5) * 1.5;
    drift[i * 2 + 1] = (Math.random() - 0.5) * 1.5;
    life[i] = TRAIL_LIFE;
  }

  // from: πίσω μέρος του έλκηθρου. visible=false → σταματούν οι καινούριες σπίθες (π.χ. αόρατος)
  function update(dt, from, speed, visible = true) {
    spawnTimer += dt;
    while (visible && spawnTimer > SPAWN_EVERY) {
      spawnTimer -= SPAWN_EVERY;
      spawn(from);
    }
    if (!visible) spawnTimer = 0;
    for (let i = 0; i < count; i++) {
      if (life[i] <= 0) continue;
      life[i] = Math.max(life[i] - dt, 0);
      positions[i * 3] += drift[i * 2] * dt;
      positions[i * 3 + 1] += drift[i * 2 + 1] * dt;
      positions[i * 3 + 2] += (TRAIL_BACK + speed * 0.05) * dt;
      const fade = (life[i] / TRAIL_LIFE) * TRAIL_BRIGHTNESS;
      // στην αρχή κυανές, μετά χρυσές, και σβήνουν
      colors[i * 3] = (tint.r * fade + gold.r * (1 - fade)) * fade;
      colors[i * 3 + 1] = (tint.g * fade + gold.g * (1 - fade)) * fade;
      colors[i * 3 + 2] = (tint.b * fade + gold.b * (1 - fade)) * fade;
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.color.needsUpdate = true;
  }

  return { object: points, update, setTint: (color) => tint.set(color) };
}
