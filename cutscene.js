// =====================================================
// Η ΤΑΙΝΙΟΥΛΑ ΤΗΣ ΑΡΧΗΣ: «Santa, don't press that button!»
// Ο Βασίλης ανοίγει τα γράμματα, βρίσκει έναν παράξενο φάκελο, εμφανίζεται
// ένα κόκκινο κουμπί... διστάζει... και φυσικά το πατάει!
// Κάθε πλάνο έχει: πότε αρχίζει/τελειώνει, πού είναι η κάμερα, τι λεζάντα και ποια φωνή.
// Όλα υπολογίζονται από τον χρόνο t → αν προσπεράσεις, απλά τελειώνει.
// =====================================================
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { buildSet, BUTTON_POSITION, ENVELOPE_POSITION, SANTA_HEAD } from "./cutscene-set.js";
import { play, setMusic, isMuted } from "./audio.js";

const v = (x, y, z) => new THREE.Vector3(x, y, z);
const B = BUTTON_POSITION;
const E = ENVELOPE_POSITION;

// Φωνές του Βασίλη (ελληνική φωνή των Windows, πιο βαριά με ffmpeg)
const VOICE_NAMES = ["letters", "envelope", "button", "hesitate", "oops"];
const VOICES = Object.fromEntries(VOICE_NAMES.map((name) => [name, new Audio(`voices/santa-${name}.mp3`)]));
const stopVoices = () => Object.values(VOICES).forEach((voice) => { voice.pause(); voice.currentTime = 0; });

// Το σενάριο. from/to: κάμερα στην αρχή/τέλος του πλάνου, look: πού κοιτάει.
// Το τελευταίο πλάνο (μέσα στην οθόνη) φτιάχνεται όταν ξέρουμε πού είναι το laptop.
function makeShots(screen, normal) {
  const intoScreen = (distance, up) => screen.clone().addScaledVector(normal, distance).add(v(0, up, 0));
  return [
    { name: "establish", start: 0, end: 4, from: v(4.5, 3.4, 6), to: v(2.4, 2.6, 3.2), look: v(0, 1.5, -2),
      say: ["system", "📍 ΒΟΡΕΙΟΣ ΠΟΛΟΣ — ΠΑΡΑΜΟΝΗ ΧΡΙΣΤΟΥΓΕΝΝΩΝ"] },
    { name: "letters", start: 4, end: 8.8, from: v(0.7, 2.0, 0.9), to: v(0.4, 1.9, 0.2), look: v(0.1, 1.65, -2.3),
      say: ["santa", "🎅 Χο, χο, χο! Για να δούμε τι μου γράφουν φέτος τα παιδιά!"], voice: "letters" },
    { name: "envelope", start: 8.8, end: 15, from: v(-0.2, 1.75, -0.1), to: v(-0.45, 1.55, -0.5), look: E,
      say: ["santa", "🎅 Κι αυτός ο φάκελος; Τι παράξενος! Δεν γράφει ούτε όνομα ούτε διεύθυνση."], voice: "envelope" },
    { name: "open", start: 15, end: 18, from: v(-1.3, 2.3, 0.8), to: v(-1.0, 2.1, 0.4), look: v(0.2, 1.35, -1.6),
      say: ["system", "ΜΕΣΑ ΣΤΟΝ ΦΑΚΕΛΟ ΚΡΥΒΕΤΑΙ ΚΑΤΙ ΨΗΦΙΑΚΟ…"] },
    { name: "button", start: 18, end: 22.2, from: v(-0.35, 1.8, -0.4), to: v(-0.33, 1.7, -0.75), look: v(-0.25, 1.3, -2.0),
      say: ["santa", "🎅 Ένα μεγάλο κόκκινο κουμπί! Άραγε, τι να κάνει;"], voice: "button" },
    { name: "hesitate", start: 22.2, end: 26.8, from: v(-1.3, 1.9, 0.4), to: v(-1.0, 1.8, 0.0), look: v(-0.2, 1.2, -2.0),
      say: ["santa", "🎅 Μου λέει να μην το πατήσω… Μα ένα πατηματάκι δεν θα πειράξει!"], voice: "hesitate" },
    { name: "press", start: 26.8, end: 28.6, from: v(-1.2, 1.45, -1.05), to: v(-1.0, 1.35, -1.25), look: v(B.x, B.y + 0.1, B.z),
      say: ["system", "…ΚΑΙ ΦΥΣΙΚΑ, ΤΟ ΠΑΤΑΕΙ!"] },
    { name: "chaos", start: 28.6, end: 31.6, from: v(0.4, 2.7, 4), to: v(0.1, 2.5, 3.2), look: v(0, 1.6, -2),
      say: ["santa", "🎅 Ωχ, ωχ, ωχ! Τι έκανα;"], voice: "oops" },
    { name: "suck", start: 31.6, end: 33.6, from: intoScreen(1.5, 0.3), to: intoScreen(0.1, 0), look: screen,
      say: ["system", "ΚΑΙ ΤΟΤΕ, ΚΑΤΙ ΕΝΤΕΛΩΣ ΑΠΡΟΒΛΕΠΤΟ ΣΥΜΒΑΙΝΕΙ…"] },
  ];
}

// Χρονισμοί μέσα στα πλάνα (σε δευτερόλεπτα από την αρχή)
const READ = [4.0, 4.6, 8.4, 9.0];          // σηκώνει το γράμμα / το κατεβάζει
const FLAP_OPEN = [15.2, 15.7];              // ανοίγει ο φάκελος
const THING_RISE = [15.6, 16.3];             // το ψηφιακό «κάτι» ανεβαίνει
const THING_FLY = [16.3, 17.0];              // ...και πετάει μέσα στο laptop
const SCREEN_WARNING_AT = 17.3;              // η οθόνη δείχνει την προειδοποίηση
const BUTTON_APPEARS = [17.3, 17.8];         // το κουμπί εμφανίζεται στο γραφείο
const LEAN = [22.2, 22.8];                   // γέρνει προς το κουμπί
const HOVER = [22.6, 23.6];                  // το χέρι πάει πάνω από το κουμπί και... διστάζει
const PRESS = [26.9, 27.5];                  // ΚΛΙΚ στο τέλος
const LEAN_ANGLE = 0.15;

const clamp01 = (x) => Math.min(Math.max(x, 0), 1);
const smooth = (x) => x * x * (3 - 2 * x); // ομαλό ξεκίνημα και σταμάτημα
const progress = (t, [start, end]) => clamp01((t - start) / (end - start));
const pop = (x) => (x <= 0 ? 0.001 : 1 + Math.sin(x * Math.PI) * 0.3 * (1 - x)); // «σκάει» λίγο μεγαλύτερο

// Η θέση που θα είχε το χέρι αν έδειχνε στο target (με τον Βασίλη γερμένο κατά lean)
function armPose(set, arm, target, lean) {
  const before = arm.quaternion.clone();
  set.santa.rotation.x = lean;
  set.santa.updateMatrixWorld(true);
  arm.lookAt(target);
  const pose = arm.quaternion.clone();
  arm.quaternion.copy(before);
  set.santa.rotation.x = 0;
  set.santa.updateMatrixWorld(true);
  return pose;
}

export function createCutscene(renderer) {
  renderer.shadowMap.enabled = true;   // σκιές μόνο στην ταινία (το παιχνίδι δεν έχει φώτα με σκιές)
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const set = buildSet();
  const SHOTS = makeShots(set.screenPosition, set.screenNormal);
  const END = SHOTS[SHOTS.length - 1].end;
  const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.05, 60);
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(set.scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.35, 0.4, 1.0));
  composer.addPass(new OutputPass());

  // Χέρια: κάτω (ξεκούραστα), διάβασμα γράμματος, πάνω από το κουμπί, πάτημα
  set.leftArm.rotation.x = Math.PI / 2;
  set.rightArm.rotation.x = Math.PI / 2;
  const rest = set.leftArm.quaternion.clone();
  const reading = armPose(set, set.rightArm, v(0.45, 1.5, SANTA_HEAD.z + 0.75), 0); // κάτω δεξιά, να φαίνεται το πρόσωπο
  const hover = armPose(set, set.leftArm, v(B.x, B.y + 0.45, B.z + 0.15), LEAN_ANGLE);
  const pressing = armPose(set, set.leftArm, v(B.x, B.y + 0.08, B.z), LEAN_ANGLE);
  set.santa.rotation.x = LEAN_ANGLE;
  set.santa.updateMatrixWorld(true);
  const reach = set.leftArm.getWorldPosition(new THREE.Vector3()).distanceTo(B) / 0.85; // το χέρι «τεντώνεται» για να φτάσει
  set.santa.rotation.x = 0;
  // «Μαθαίνουμε» στην κάρτα γραφικών τα υλικά από πριν, για να μην κολλήσει στο πρώτο κλικ
  renderer.compileAsync(set.scene, camera).catch(() => {});
  const thingStart = E.clone().add(v(0, 0.05, 0));
  const thingTop = E.clone().add(v(0, 0.6, 0));

  const subtitle = document.getElementById("intro");
  const speaker = document.getElementById("intro-speaker");
  const text = document.getElementById("intro-text");
  const SPEAKERS = { system: "SYSTEM", santa: "ΑΓΙΟΣ ΒΑΣΙΛΗΣ" };

  let t = 0;
  let playing = false;
  let finish = null;
  let currentShot = null;
  let screenMode = "";
  let screenTimer = 0;
  const events = new Set(); // τι έχει ήδη συμβεί (για να γίνει μόνο μία φορά)
  const once = (name, at, action) => {
    if (t >= at && !events.has(name)) {
      events.add(name);
      action();
    }
  };

  function showSubtitle(say) {
    subtitle.classList.toggle("hidden", !say);
    if (!say) return;
    subtitle.dataset.who = say[0];
    speaker.textContent = SPEAKERS[say[0]];
    text.textContent = say[1];
  }

  // Οι «κινούμενες» οθόνες (χιόνι, χαμός) ξαναζωγραφίζονται κάθε φορά, οι υπόλοιπες μία φορά
  function setScreen(mode) {
    if (mode === screenMode && mode === "idle") return;
    if (mode === screenMode && mode === "warning") return;
    screenMode = mode;
    set.redrawScreen(mode);
  }

  function enterShot(shot) {
    currentShot = shot;
    showSubtitle(shot.say);
    if (shot.voice && !isMuted()) VOICES[shot.voice].play().catch(() => {}); // χωρίς φωνή μένει η λεζάντα
    if (shot.name === "chaos") document.body.classList.add("glitch");
    if (shot.name === "suck") {
      document.body.classList.remove("glitch");
      play("glitch");
    }
  }

  function animateCamera(shot) {
    const p = smooth(progress(t, [shot.start, shot.end]));
    camera.position.lerpVectors(shot.from, shot.to, p);
    if (shot.name === "chaos") camera.position.add(v((Math.random() - 0.5) * 0.15, (Math.random() - 0.5) * 0.15, 0));
    camera.lookAt(shot.look);
    camera.fov = shot.name === "suck" ? 55 + p * 50 : 55; // στο τέλος «ρουφιέται»: φακός ψαριού
    camera.updateProjectionMatrix();
  }

  function animateSanta() {
    set.santa.position.y = Math.sin(t * 2) * 0.015; // «ανασαίνει»
    set.santa.rotation.x = LEAN_ANGLE * smooth(progress(t, LEAN));
    // δεξί χέρι: σηκώνει το γράμμα και το διαβάζει
    const up = smooth(progress(t, [READ[0], READ[1]])) * (1 - smooth(progress(t, [READ[2], READ[3]])));
    set.rightArm.quaternion.slerpQuaternions(rest, reading, up);
    set.handLetter.visible = t < READ[3];
    // αριστερό χέρι: πάει πάνω από το κουμπί, τρέμει (διστάζει), μετά ΚΛΙΚ
    const toHover = smooth(progress(t, HOVER));
    const toPress = smooth(progress(t, PRESS));
    set.leftArm.quaternion.slerpQuaternions(rest, hover, toHover);
    if (toPress > 0) set.leftArm.quaternion.slerpQuaternions(hover, pressing, toPress);
    if (toHover >= 1 && toPress === 0) set.leftArm.rotateY(Math.sin(t * 25) * 0.02);
    set.leftArm.scale.z = 1 + (reach - 1) * toPress;
  }

  function animateEnvelope() {
    const glowing = t > 9.3 && t < 17;
    set.envelopeLight.intensity = glowing ? 0.35 + Math.sin(t * 6) * 0.25 : 0;
    set.flap.rotation.x = -2.5 * smooth(progress(t, FLAP_OPEN));
    const rise = smooth(progress(t, THING_RISE));
    const fly = smooth(progress(t, THING_FLY));
    set.thing.visible = t > THING_RISE[0] && t < THING_FLY[1];
    set.thing.position.lerpVectors(thingStart, thingTop, rise);
    if (fly > 0) set.thing.position.lerpVectors(thingTop, set.screenPosition, fly);
    set.thing.rotation.set(t * 3, t * 4, 0);
    set.thing.scale.setScalar(1 - fly * 0.7);

    once("whoosh", THING_FLY[0], () => play("powerup"));
    if (t > THING_FLY[1] && t < SCREEN_WARNING_AT) setScreen("noise");
    once("warning", SCREEN_WARNING_AT, () => {
      setScreen("warning");
      set.screenLight.color.set(0xff1744);
      play("shield");
    });
    set.button.scale.setScalar(pop(progress(t, BUTTON_APPEARS)));
  }

  // ΧΑΜΟΣ: η οθόνη τρελαίνεται, τα φώτα αλλάζουν χρώματα, τα γράμματα πετάνε
  function animateChaos(dt) {
    screenTimer -= dt;
    if (screenTimer <= 0) {
      setScreen(Math.random() > 0.5 ? "chaos" : "error");
      screenTimer = 0.08;
    }
    const sincePress = t - PRESS[1];
    const hue = (t * 0.8) % 1;
    set.alarm.color.setHSL(hue, 1, 0.5);
    set.alarm.intensity = Math.sin(t * 14) > 0 ? 45 : 10;
    set.ambient.intensity = 0.6 + Math.max(0, 1 - sincePress * 1.5) * 3; // λάμψη τη στιγμή του κλικ
    set.screenLight.color.setHSL((hue + 0.5) % 1, 1, 0.5);
    set.screenLight.intensity = 2.5;
    set.letters.forEach((letter) => {
      const { orbit, spin, home } = letter.userData;
      const angle = orbit.angle + sincePress * orbit.speed;
      const target = v(Math.cos(angle) * orbit.radius, orbit.height, -1.5 + Math.sin(angle) * orbit.radius * 0.6);
      letter.position.lerpVectors(home, target, clamp01(sincePress * 1.5));
      letter.rotation.set(spin.x * sincePress, spin.y * sincePress, spin.z * sincePress);
    });
    if (currentShot.name === "chaos") set.santa.rotation.z = (Math.random() - 0.5) * 0.08;
  }

  function animateRoom(dt) {
    const chaos = t >= PRESS[1];
    set.bulbs.forEach((bulb) => { bulb.visible = chaos ? Math.random() > 0.4 : Math.sin(t * 4 + bulb.userData.phase) > -0.3; });
    set.flames.forEach((flame, i) => { flame.scale.y = (chaos ? 1.8 : 1) * (0.85 + Math.sin(t * 11 + i * 2) * 0.15); });
    set.fireLight.intensity = (chaos ? 14 : 6) + Math.sin(t * 13) * 1.5;
    set.floaters.forEach((floater) => {
      const speed = chaos ? 6 : 1;
      floater.position.y = floater.userData.home.y + Math.sin(t * speed + floater.userData.phase) * 0.06;
      floater.rotation.z += dt * speed * 0.3;
    });
    once("press", PRESS[1], () => {
      play("button");
      play("alarm");
      setMusic("off");
      set.cap.position.y = 0.065; // το κουμπί βουλιάζει
      document.getElementById("flash").className = "boot";
    });
    if (chaos) animateChaos(dt);
  }

  function resetSet() {
    events.clear();
    screenMode = "";
    setScreen("idle");
    set.screenLight.color.set(0x00e676);
    set.screenLight.intensity = 0.8;
    set.alarm.intensity = 0;
    set.ambient.intensity = 0.6;
    set.cap.position.y = 0.1;
    set.santa.rotation.set(0, 0, 0);
    set.letters.forEach((letter) => {
      letter.position.copy(letter.userData.home);
      letter.rotation.copy(letter.userData.homeRotation);
    });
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
      t = Number(new URLSearchParams(location.search).get("cut")) || 0; // DEBUG-CUT
      currentShot = null;
      resetSet();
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
      animateEnvelope();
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
