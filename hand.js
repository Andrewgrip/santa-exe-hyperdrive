// =====================================================
// ΑΝΙΧΝΕΥΣΗ ΧΕΡΙΩΝ ΜΕ ΤΗΝ ΚΑΜΕΡΑ (MediaPipe της Google)
// Η κάμερα βρίσκει 21 σημεία σε κάθε χέρι (καρπός, αρθρώσεις, άκρες).
//
//   ΔΕΞΙ χέρι     → οδηγεί το έλκηθρο
//   ΑΡΙΣΤΕΡΟ χέρι → ✋ ανοιχτή παλάμη = ΛΕΙΖΕΡ, ✊ γροθιά = ΑΣΠΙΔΑ
//   ΔΥΟ ΓΡΟΘΙΕΣ   → ΑΟΡΑΤΟΣ
// =====================================================
import { FilesetResolver, HandLandmarker } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs";

const WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";
const MODEL_URL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

// [άκρη δαχτύλου, μεσαία άρθρωση] για δείκτη, μέσο, παράμεσο, μικρό
const FINGERS = [[8, 6], [12, 10], [16, 14], [20, 18]];
const WRIST = 0;
const PALM_CENTER = 9;
const EXTEND_RATIO = 1.1;      // τεντωμένο = η άκρη είναι πιο μακριά από τον καρπό απ' ό,τι η άρθρωση
const STABLE_FRAMES = 3;       // πόσα συνεχόμενα frames πρέπει να φαίνεται μια κίνηση για να μετρήσει
const REACH = 1.7;             // ενίσχυση: δεν χρειάζεται να πας το χέρι ως την άκρη της κάμερας
// Το δεξί χέρι είναι στη μία μεριά της κάμερας.
// Αυτό είναι το «κέντρο» του (0.5 = μέση της εικόνας, 0.3 = πιο δεξιά σου).
const STEER_CENTER = 0.3;
// Πώς ονομάζει το MediaPipe το ΔΙΚΟ ΣΟΥ δεξί χέρι (αν οδηγεί το λάθος χέρι, βάλε "Left")
const YOUR_RIGHT_HAND_LABEL = "Right";
const SURE_RIGHT = 0.85; // με ένα μόνο χέρι, πόσο σίγουροι πρέπει να είμαστε ότι είναι δεξί

const ACTION_COLORS = { none: "#ffffff", laser: "#ffd600", shield: "#00e676", invisible: "#b388ff" };
const ACTION_LABELS = { none: "—", laser: "✋ LASER", shield: "✊ SHIELD", invisible: "✊✊ GHOST" };
const STEER_COLOR = "#00e5ff";

// Αυτό διαβάζει το παιχνίδι. x, y από -1 ως 1.
// steering: φαίνεται το δεξί χέρι. action: "none" | "laser" | "shield" | "invisible"
export const hand = { active: false, steering: false, x: 0, y: 0, action: "none" };

let landmarker = null;
let video = null;
let overlay = null;
let ctx = null;
let label = null;
let lastVideoTime = -1;
let candidate = "none";
let candidateFrames = 0;

export async function startHandTracking(statusEl) {
  statusEl.textContent = "HAND LINK: CONNECTING...";
  try {
    video = document.getElementById("webcam");
    overlay = document.getElementById("webcam-overlay");
    label = document.getElementById("webcam-label");
    ctx = overlay.getContext("2d");

    // facingMode "user" = μπροστινή κάμερα στο κινητό
    const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: "user" } });
    video.srcObject = stream;
    await video.play();

    const vision = await FilesetResolver.forVisionTasks(WASM_URL);
    const options = (delegate) => ({
      baseOptions: { modelAssetPath: MODEL_URL, delegate },
      runningMode: "VIDEO",
      numHands: 2,
    });
    // Πρώτα με την κάρτα γραφικών (γρήγορο). Αν δεν γίνεται (π.χ. σε κάποια κινητά), με τον επεξεργαστή.
    landmarker = await HandLandmarker.createFromOptions(vision, options("GPU"))
      .catch(() => HandLandmarker.createFromOptions(vision, options("CPU")));

    document.getElementById("webcam-box").classList.remove("hidden");
    statusEl.textContent = "HAND LINK: ONLINE";
    return true;
  } catch (err) {
    console.error("Hand tracking failed:", err);
    statusEl.textContent = `HAND LINK: OFFLINE (${err.name || "ERROR"})`;
    return false;
  }
}

// HAND MODE: OFF → σβήνει η κάμερα και το παιχνίδι γυρίζει στο πληκτρολόγιο
export function stopHandTracking(statusEl) {
  if (video && video.srcObject) {
    video.srcObject.getTracks().forEach((track) => track.stop());
    video.srcObject = null;
  }
  if (landmarker) landmarker.close();
  landmarker = null;
  lastVideoTime = -1;
  hand.active = false;
  hand.steering = false;
  hand.action = "none";
  document.getElementById("webcam-box").classList.add("hidden");
  statusEl.textContent = "HAND MODE: OFF — ΒΕΛΑΚΙΑ / WASD";
}

function distance3d(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

function clamp(value) {
  return Math.max(-1, Math.min(1, value));
}

// Πόσα δάχτυλα (εκτός αντίχειρα) είναι τεντωμένα
function countExtended(points) {
  const wrist = points[WRIST];
  return FINGERS.filter(([tip, joint]) =>
    distance3d(points[tip], wrist) > distance3d(points[joint], wrist) * EXTEND_RATIO
  ).length;
}

function isFist(points) {
  return Boolean(points) && countExtended(points) === 0;
}

function readAction(steerHand, actionHand) {
  if (!actionHand) return "none";
  if (isFist(actionHand) && isFist(steerHand)) return "invisible"; // ✊✊ δύο γροθιές
  const extended = countExtended(actionHand);
  if (extended >= 3) return "laser";
  if (extended === 0) return "shield";
  return hand.action; // ενδιάμεσο → κρατάμε ό,τι ήταν
}

// Μια κίνηση μετράει μόνο αν μείνει ίδια για λίγα frames (όχι τρεμόπαιγμα)
function stabilize(action) {
  if (action === candidate) {
    candidateFrames += 1;
  } else {
    candidate = action;
    candidateFrames = 1;
  }
  return candidateFrames >= STABLE_FRAMES ? candidate : hand.action;
}

function drawSkeleton(points, color) {
  ctx.strokeStyle = color;
  ctx.shadowColor = color;
  HandLandmarker.HAND_CONNECTIONS.forEach(({ start, end }) => {
    ctx.beginPath();
    ctx.moveTo(points[start].x * overlay.width, points[start].y * overlay.height);
    ctx.lineTo(points[end].x * overlay.width, points[end].y * overlay.height);
    ctx.stroke();
  });
  points.forEach((p) => {
    ctx.beginPath();
    ctx.arc(p.x * overlay.width, p.y * overlay.height, 3, 0, Math.PI * 2);
    ctx.fill();
  });
}

function draw(steerHand, actionHand) {
  ctx.clearRect(0, 0, overlay.width, overlay.height);
  ctx.fillStyle = "white";
  ctx.lineWidth = 3;
  ctx.shadowBlur = 12;
  if (steerHand) drawSkeleton(steerHand, STEER_COLOR);
  if (actionHand) drawSkeleton(actionHand, ACTION_COLORS[hand.action]);
  label.textContent = `R: ${steerHand ? "DRIVE" : "—"}   L: ${ACTION_LABELS[hand.action]}`;
}

// Καλείται σε κάθε frame του παιχνιδιού.
// Επιστρέφει true αν έτρεξε ανίχνευση (= βαριά δουλειά σε αυτό το frame).
export function updateHand() {
  if (!landmarker || video.currentTime === lastVideoTime) return false;
  lastVideoTime = video.currentTime;

  const result = landmarker.detectForVideo(video, performance.now());
  const { steerHand, actionHand } = splitHands(result);
  hand.active = result.landmarks.length > 0;
  hand.steering = Boolean(steerHand);

  // ΜΟΝΟ το δεξί χέρι οδηγεί. Αν δεν φαίνεται, το έλκηθρο μένει εκεί που είναι.
  if (steerHand) {
    hand.x = clamp((STEER_CENTER - steerHand[PALM_CENTER].x) * 2 * REACH);
    hand.y = clamp((0.5 - steerHand[PALM_CENTER].y) * 2 * REACH);
  }
  hand.action = stabilize(readAction(steerHand, actionHand));
  draw(steerHand, actionHand);
  return true;
}

// Το MediaPipe μας λέει ποιο χέρι είναι δεξί και ποιο αριστερό.
// Στην πράξη (δοκιμασμένο) ονομάζει το δικό σου ΔΕΞΙ χέρι "Right".
// Πόσο σίγουρο είναι ότι αυτό είναι το δεξί σου χέρι (0 ως 1)
function rightChance(result, i) {
  const { categoryName, score } = result.handednesses[i][0];
  return categoryName === YOUR_RIGHT_HAND_LABEL ? score : 1 - score;
}

function splitHands(result) {
  const hands = result.landmarks.map((points, i) => ({ points, chance: rightChance(result, i) }));
  if (hands.length === 0) return { steerHand: null, actionHand: null };
  if (hands.length === 1) {
    // ένα χέρι: οδηγεί μόνο αν είμαστε σίγουροι ότι είναι το δεξί
    const [only] = hands;
    return only.chance > SURE_RIGHT
      ? { steerHand: only.points, actionHand: null }
      : { steerHand: null, actionHand: only.points };
  }
  // δύο χέρια: οδηγεί μόνο αυτό που μοιάζει ΠΙΟ πολύ με δεξί — ποτέ και τα δύο
  const [a, b] = hands;
  return a.chance >= b.chance
    ? { steerHand: a.points, actionHand: b.points }
    : { steerHand: b.points, actionHand: a.points };
}
