// =====================================================
// Η ΤΑΙΝΙΟΥΛΑ ΤΗΣ ΑΡΧΗΣ: «Santa, don't press that button!»
// Κάθε πλάνο έχει: πότε αρχίζει/τελειώνει, πού είναι η κάμερα, τι λεζάντα δείχνει.
// Όλα υπολογίζονται από τον χρόνο t → αν προσπεράσεις, απλά τελειώνει.
// =====================================================
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { buildSet, BUTTON_POSITION, SCREEN_POSITION } from "./cutscene-set.js";
import { play, setMusic, isMuted } from "./audio.js";

// Φωνές: ελληνική φωνή των Windows, πιο βαριά για τον Βασίλη και πιο ψιλή για το ξωτικό (ffmpeg)
const VOICES = { santa: new Audio("voices/santa.mp3?v=2"), elf: new Audio("voices/elf.mp3?v=2") };
const stopVoices = () => Object.values(VOICES).forEach((voice) => { voice.pause(); voice.currentTime = 0; });

const v = (x, y, z) => new THREE.Vector3(x, y, z);
const B = BUTTON_POSITION;

// Το σενάριο. from/to: κάμερα στην αρχή/τέλος του πλάνου, look: πού κοιτάει.
const SHOTS = [
  { name: "establish", start: 0, end: 3, from: v(0.8, 3.3, 9.5), to: v(0.3, 2.6, 6.8), look: v(-0.6, 1.6, -1),
    say: ["system", "📍 ΒΟΡΕΙΟΣ ΠΟΛΟΣ — 24 ΔΕΚΕΜΒΡΙΟΥ, 23:59"] },
  { name: "button", start: 3, end: 8.4, from: v(B.x - 1.1, B.y + 0.6, B.z + 1.7), to: v(B.x - 0.7, B.y + 0.35, B.z + 1.15), look: B,
    say: ["santa", "🎅 Χο, χο, χο! Ένα κόκκινο κουμπί! Άραγε, τι να κάνει;"], voice: "santa" },
  { name: "elf", start: 8.4, end: 11.6, from: v(-3.2, 1.8, 6.2), to: v(-2.4, 1.6, 5.3), look: null,
    say: ["elf", "🧝 Όχι, Άγιε Βασίλη! Μην το πατήσεις!"], voice: "elf" },
  { name: "press", start: 11.6, end: 12.9, from: v(B.x - 1.4, B.y + 0.7, B.z + 0.6), to: v(B.x - 1.2, B.y + 0.5, B.z + 0.5), look: v(B.x, B.y + 0.25, B.z),
    say: null },
  { name: "alarm", start: 12.9, end: 14.9, from: v(0.2, 3.2, 7), to: v(0, 2.9, 6.2), look: v(0, 1.6, -1),
    say: ["system", "⚠ SANTA.EXE HAS STOPPED RESPONDING"] },
  { name: "suck", start: 14.9, end: 16.6, from: v(0, 2.2, 3.2), to: v(SCREEN_POSITION.x, SCREEN_POSITION.y, SCREEN_POSITION.z + 0.25), look: SCREEN_POSITION,
    say: ["system", "Ο ΑΓΙΟΣ ΒΑΣΙΛΗΣ ΡΟΥΦΙΕΤΑΙ ΜΕΣΑ ΣΤΟ ΔΙΑΔΙΚΤΥΟ…"] },
];
const END = SHOTS[SHOTS.length - 1].end;
const ARM_DOWN_START = 11.8;  // πότε αρχίζει να κατεβαίνει το χέρι
const PRESS_AT = 12.35;       // ΚΛΙΚ
const ELF_RUN = [8.4, 9.9];   // από πότε ως πότε τρέχει το ξωτικό
const ELF_FROM = v(-6.5, 0, 1.4);
const ELF_TO = v(-0.9, 0, 1.4);

const clamp01 = (x) => Math.min(Math.max(x, 0), 1);
const smooth = (x) => x * x * (3 - 2 * x); // ομαλό ξεκίνημα και σταμάτημα
const progress = (t, start, end) => clamp01((t - start) / (end - start));

export function createCutscene(renderer) {
  const set = buildSet();
  const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.05, 60);
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(set.scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.6, 0.4, 0.6));
  composer.addPass(new OutputPass());

  // Ο Βασίλης στέκεται δίπλα στο κουμπί και το κοιτάει
  set.santa.position.set(B.x + 0.85, 0, B.z + 0.45);
  set.santa.lookAt(B.x, 0, B.z);
  set.pressArm = set.rightArm; // το χέρι από τη μεριά της κάμερας
  set.leftArm.rotation.x = Math.PI / 2;  // χέρια κάτω
  set.rightArm.rotation.x = Math.PI / 2;
  set.santa.updateMatrixWorld(true);
  const armRest = set.pressArm.quaternion.clone();
  const armPress = (() => {
    set.pressArm.lookAt(B.x, B.y + 0.08, B.z);
    const q = set.pressArm.quaternion.clone();
    set.pressArm.quaternion.copy(armRest);
    return q;
  })();
  const shoulderWorld = set.pressArm.getWorldPosition(new THREE.Vector3());
  const armStretch = shoulderWorld.distanceTo(B) / 0.82; // το χέρι «τεντώνεται» λίγο για να φτάσει

  const subtitle = document.getElementById("intro");
  const speaker = document.getElementById("intro-speaker");
  const text = document.getElementById("intro-text");
  const SPEAKERS = { system: "SYSTEM", santa: "ΑΓΙΟΣ ΒΑΣΙΛΗΣ", elf: "ΞΩΤΙΚΟ" };

  let t = 0;
  let playing = false;
  let finish = null;
  let currentShot = null;
  let pressed = false;
  let screenTimer = 0;

  function showSubtitle(say) {
    subtitle.classList.toggle("hidden", !say);
    if (!say) return;
    subtitle.dataset.who = say[0];
    speaker.textContent = SPEAKERS[say[0]];
    text.textContent = say[1];
  }

  // Αλλαγή πλάνου: νέα λεζάντα + ήχοι/εφέ που ανήκουν στο πλάνο
  function enterShot(shot) {
    currentShot = shot;
    showSubtitle(shot.say);
    if (shot.voice && !isMuted()) VOICES[shot.voice].play().catch(() => {}); // χωρίς φωνή απλά μένει η λεζάντα
    if (shot.name === "alarm") {
      play("alarm");
      document.body.classList.add("glitch");
    }
    if (shot.name === "suck") {
      document.body.classList.remove("glitch");
      play("glitch");
    }
  }

  function animateCamera(shot) {
    const p = smooth(progress(t, shot.start, shot.end));
    camera.position.lerpVectors(shot.from, shot.to, p);
    if (shot.name === "alarm") camera.position.add(v((Math.random() - 0.5) * 0.15, (Math.random() - 0.5) * 0.15, 0));
    camera.lookAt(shot.look || v(set.elf.position.x + 0.6, 1, set.elf.position.z - 0.5));
    // στο τέλος η κάμερα «ρουφιέται»: ανοίγει η γωνία σαν φακός ψαριού
    camera.fov = shot.name === "suck" ? 55 + p * 50 : 55;
    camera.updateProjectionMatrix();
  }

  function animateSanta() {
    set.santa.position.y = Math.sin(t * 2) * 0.02; // «ανασαίνει»
    const down = smooth(progress(t, ARM_DOWN_START, PRESS_AT));
    set.pressArm.quaternion.slerpQuaternions(armRest, armPress, down);
    set.pressArm.scale.z = 1 + (armStretch - 1) * down;
    set.cap.position.y = B.y - (t >= PRESS_AT ? 0.07 : 0); // το κουμπί βουλιάζει
  }

  function animateElf() {
    const run = progress(t, ELF_RUN[0], ELF_RUN[1]);
    set.elf.position.lerpVectors(ELF_FROM, ELF_TO, run);
    set.elf.rotation.y = run < 1 ? Math.PI / 2 : Math.PI / 6; // τρέχει δεξιά, μετά κοιτάει τον Βασίλη
    const running = run > 0 && run < 1;
    const panic = t > ELF_RUN[1];
    set.elf.position.y = running ? Math.abs(Math.sin(t * 18)) * 0.12 : panic ? Math.abs(Math.sin(t * 9)) * 0.25 : 0;
    set.elfLegs[0].position.z = running ? Math.sin(t * 18) * 0.15 : 0;
    set.elfLegs[1].position.z = running ? -Math.sin(t * 18) * 0.15 : 0;
    set.elfArms.forEach((arm, i) => {
      arm.rotation.z = (i ? -1 : 1) * (2.4 + Math.sin(t * 20 + i * 3) * 0.5); // κουνάει τα χέρια ψηλά!
    });
  }

  function animateRoom(dt) {
    set.bulbs.forEach((bulb) => { bulb.visible = Math.sin(t * 4 + bulb.userData.phase) > -0.3; });
    const pos = set.snow.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let y = pos.getY(i) - dt * 0.4;
      if (y < 0) y += 6;
      pos.setY(i, y);
    }
    pos.needsUpdate = true;

    if (!pressed && t >= PRESS_AT) {
      pressed = true;
      play("button");
      setMusic("off");
      set.redrawScreen("error");
      set.screenLight.color.set(0xff1744);
      document.getElementById("flash").className = "hit";
    }
    if (pressed) {
      // συναγερμός: κόκκινο φως που αναβοσβήνει, η οθόνη «χαλάει» συνέχεια
      set.alarm.intensity = Math.sin(t * 14) > 0 ? 40 : 0;
      set.warm.intensity = 8;
      screenTimer -= dt;
      if (screenTimer <= 0) {
        set.redrawScreen("error");
        screenTimer = 0.1;
      }
      if (currentShot.name === "alarm") {
        [set.santa, set.elf].forEach((who) => { who.rotation.z = (Math.random() - 0.5) * 0.15; });
      }
    }
  }

  function end() {
    if (!playing) return;
    playing = false;
    showSubtitle(null);
    stopVoices();
    document.body.classList.remove("glitch");
    removeEventListener("pointerdown", end);
    removeEventListener("keydown", end);
    finish();
  }

  return {
    // Ξεκινά την ταινία. Τελειώνει (resolve) στο τέλος ή όταν την προσπεράσεις.
    play() {
      t = 0;
      pressed = false;
      currentShot = null;
      set.redrawScreen("ok");
      set.screenLight.color.set(0x00e676);
      set.alarm.intensity = 0;
      set.warm.intensity = 25;
      playing = true;
      setMusic("menu");
      setTimeout(() => {
        addEventListener("pointerdown", end);
        addEventListener("keydown", end);
      }, 400);
      return new Promise((resolve) => { finish = resolve; });
    },
    isPlaying: () => playing,
    // Καλείται σε κάθε frame όσο παίζει (αντί για το παιχνίδι)
    frame(dt) {
      t += dt;
      const shot = SHOTS.find((s) => t < s.end) || SHOTS[SHOTS.length - 1];
      if (shot !== currentShot) enterShot(shot);
      animateCamera(shot);
      animateSanta();
      animateElf();
      animateRoom(dt);
      composer.render();
      if (t >= END) end();
    },
    resize() {
      camera.aspect = innerWidth / innerHeight;
      camera.updateProjectionMatrix();
      composer.setSize(innerWidth, innerHeight);
    },
  };
}
