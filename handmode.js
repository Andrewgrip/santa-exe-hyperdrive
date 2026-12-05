// =====================================================
// HAND MODE ON/OFF (το θυμάται ο browser)
// ON = κάμερα: χέρια + κεφάλι. OFF = βελάκια / WASD / ποντίκι / αφή.
// =====================================================
import { startHandTracking, stopHandTracking } from "./hand.js";
import { startHeadTracking, stopHeadTracking } from "./head.js";
import { isTouchDevice } from "./touch.js";

const handStatus = document.getElementById("hand-status");
const handToggle = document.getElementById("hand-toggle");
// Στο κινητό ξεκινάει κλειστό (κρατάς το κινητό, δεν έχεις ελεύθερα χέρια)
let handMode = (localStorage.getItem("handMode") ?? (isTouchDevice ? "off" : "on")) === "on";
let tracking = null; // όσο είναι ανοιχτή η κάμερα: «υπόσχεση» που τελειώνει όταν φορτώσουν χέρια + πρόσωπο

export const isHandModeOn = () => handMode;

// Ανοίγει κάμερα, χέρια και πρόσωπο. Τελειώνει όταν είναι ΟΛΑ έτοιμα (ή αν αποτύχει η κάμερα).
export function startTracking() {
  if (!handMode) return Promise.resolve();
  if (!tracking) {
    tracking = startHandTracking(handStatus).then((ok) => {
      if (ok && tracking) return startHeadTracking(document.getElementById("webcam"));
    });
  }
  return tracking;
}

function showHandMode() {
  handToggle.textContent = `HAND MODE: ${handMode ? "ON" : "OFF"}`;
  handToggle.classList.toggle("off", !handMode);
  if (!handMode) handStatus.textContent = "HAND MODE: OFF — ΒΕΛΑΚΙΑ / WASD";
}

// Αλλάζει ON ↔ OFF. Επιστρέφει true αν μόλις άνοιξε.
export function toggleHandMode() {
  handMode = !handMode;
  localStorage.setItem("handMode", handMode ? "on" : "off");
  if (handMode) {
    startTracking();
  } else if (tracking) {
    tracking = null;
    stopHandTracking(handStatus);
    stopHeadTracking();
  }
  showHandMode();
  return handMode;
}

showHandMode();
