// =====================================================
// ΓΥΡΙΣΜΑ ΚΕΦΑΛΙΟΥ ΜΕ ΤΗΝ ΚΑΜΕΡΑ (MediaPipe Face Landmarker)
// Βρίσκει σημεία στο πρόσωπο (μύτη, μάγουλα, μέτωπο, πηγούνι).
// Αν η μύτη πάει πιο κοντά στο ένα μάγουλο, έχεις στρίψει το κεφάλι.
// =====================================================
import { FilesetResolver, FaceLandmarker } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs";

const WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";
const MODEL_URL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

const NOSE = 1;
const FACE_LEFT = 234;   // άκρη προσώπου στην αριστερή μεριά της εικόνας
const FACE_RIGHT = 454;  // άκρη προσώπου στη δεξιά μεριά της εικόνας
const FOREHEAD = 10;
const CHIN = 152;
const GAIN = 3.5;        // ενίσχυση: μικρό γύρισμα κεφαλιού = μεγάλη κίνηση κάμερας
const DEAD_ZONE = 0.08;  // πολύ μικρές κινήσεις αγνοούνται (για να μην τρέμει)
const SMOOTHING = 0.25;  // 0..1, πόσο γρήγορα ακολουθεί
const FACE_EVERY = 2;    // το πρόσωπο ανιχνεύεται 1 φορά στα 2 frames της κάμερας (είναι βαρύ)
const RECENTER = 0.01;   // το «ίσια μπροστά» προσαρμόζεται σιγά σιγά σε κάθε πρόσωπο

// x: -1 (κοιτάς αριστερά) ως 1 (κοιτάς δεξιά), y: -1 (κάτω) ως 1 (πάνω)
export const head = { x: 0, y: 0 };

let landmarker = null;
let video = null;
let lastVideoTime = -1;
let frameCount = 0;
let neutral = null; // πώς είναι το πρόσωπό σου όταν κοιτάς ίσια

// Χρησιμοποιεί το ίδιο <video> με τα χέρια. Αν αποτύχει, το παιχνίδι παίζει κανονικά.
export async function startHeadTracking(videoEl) {
  try {
    video = videoEl;
    const vision = await FilesetResolver.forVisionTasks(WASM_URL);
    const options = (delegate) => ({
      baseOptions: { modelAssetPath: MODEL_URL, delegate },
      runningMode: "VIDEO",
      numFaces: 1,
    });
    // GPU αν γίνεται, αλλιώς επεξεργαστής (π.χ. σε κάποια κινητά)
    landmarker = await FaceLandmarker.createFromOptions(vision, options("GPU"))
      .catch(() => FaceLandmarker.createFromOptions(vision, options("CPU")));
  } catch (err) {
    console.error("Head tracking failed:", err);
  }
}

export function stopHeadTracking() {
  if (landmarker) landmarker.close();
  landmarker = null;
  lastVideoTime = -1;
  neutral = null;
  head.x = 0;
  head.y = 0;
}

function shape(value) {
  const sign = Math.sign(value);
  const size = Math.max(0, Math.abs(value) - DEAD_ZONE);
  return Math.max(-1, Math.min(1, sign * size * GAIN));
}

export function updateHead() {
  if (!landmarker || video.currentTime === lastVideoTime) return;
  lastVideoTime = video.currentTime;
  frameCount += 1;
  if (frameCount % FACE_EVERY !== 0) return;

  const faces = landmarker.detectForVideo(video, performance.now()).faceLandmarks;
  if (faces.length === 0) {
    head.x *= 1 - SMOOTHING; // χωρίς πρόσωπο, η κάμερα γυρίζει σιγά στο κέντρο
    head.y *= 1 - SMOOTHING;
    return;
  }
  const p = faces[0];
  // Η εικόνα δεν είναι καθρέφτης: όταν στρίβεις δεξιά, η μύτη πάει προς τα αριστερά της εικόνας
  const midX = (p[FACE_LEFT].x + p[FACE_RIGHT].x) / 2;
  const yaw = (midX - p[NOSE].x) / (p[FACE_RIGHT].x - p[FACE_LEFT].x);
  const midY = (p[FOREHEAD].y + p[CHIN].y) / 2;
  const pitch = (midY - p[NOSE].y) / (p[CHIN].y - p[FOREHEAD].y);

  if (!neutral) neutral = { yaw, pitch };
  neutral.yaw += (yaw - neutral.yaw) * RECENTER;
  neutral.pitch += (pitch - neutral.pitch) * RECENTER;

  head.x += (shape(yaw - neutral.yaw) - head.x) * SMOOTHING;
  head.y += (shape(pitch - neutral.pitch) - head.y) * SMOOTHING;
}
