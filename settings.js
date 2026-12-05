// =====================================================
// ΡΥΘΜΙΣΕΙΣ (μενού ⚙) — τις θυμάται ο browser
// Κάθε ρύθμιση είναι ένα κουμπί: πατάς και αλλάζει στην επόμενη επιλογή.
// =====================================================
import { setVolumes, toggleMute, isMuted } from "./audio.js";
import { setVoiceEnabled } from "./voice.js";

const VOLUME = [["OFF", 0], ["50%", 0.5], ["100%", 1]];
const OPTIONS = {
  speed: { label: "SPEED", values: [["SLOW", 0.8], ["NORMAL", 1], ["FAST", 1.25]], start: 1 },
  obstacles: { label: "OBSTACLES", values: [["FEW", 1.4], ["NORMAL", 1], ["MANY", 0.75]], start: 1 },
  sensitivity: { label: "HAND SENSITIVITY", values: [["LOW", 0.8], ["NORMAL", 1], ["HIGH", 1.3]], start: 1 },
  music: { label: "MUSIC", values: VOLUME, start: 2 },
  sfx: { label: "SOUND FX", values: VOLUME, start: 2 },
  camera: { label: "CAMERA VIEW", values: [["SHOW", 1], ["HIDE", 0]], start: 0 },
  voice: { label: "🎤 VOICE CONTROL", values: [["OFF", 0], ["ON", 1]], start: 0 },
};
const STORAGE_KEY = "settings";

// ποια επιλογή είναι διαλεγμένη σε κάθε ρύθμιση (αριθμός θέσης)
const chosen = loadChoices();

function loadChoices() {
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    saved = {};
  }
  const result = {};
  Object.entries(OPTIONS).forEach(([name, option]) => {
    const index = saved[name];
    result[name] = Number.isInteger(index) && index >= 0 && index < option.values.length ? index : option.start;
  });
  return result;
}

// Η τιμή μιας ρύθμισης, π.χ. setting("speed") → 1.25
export function setting(name) {
  return OPTIONS[name].values[chosen[name]][1];
}

const voiceToggle = document.getElementById("voice-toggle");

function apply() {
  setVolumes(setting("music"), setting("sfx"));
  document.body.classList.toggle("hide-cam", !setting("camera"));
  const voiceOn = setting("voice") === 1;
  setVoiceEnabled(voiceOn);
  voiceToggle.textContent = `🎤 VOICE: ${voiceOn ? "ON" : "OFF"}`;
  voiceToggle.classList.toggle("off", !voiceOn);
}

// Αλλάζει μια ρύθμιση στην επόμενη επιλογή και τη θυμάται
function cycle(name) {
  chosen[name] = (chosen[name] + 1) % OPTIONS[name].values.length;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(chosen));
  apply();
}

const panel = document.getElementById("settings");
const list = document.getElementById("settings-list");

function render() {
  list.replaceChildren(
    ...Object.entries(OPTIONS).map(([name, option]) => {
      const button = document.createElement("button");
      button.className = "setting-row";
      const label = document.createElement("span");
      label.textContent = option.label;
      const value = document.createElement("b");
      value.textContent = option.values[chosen[name]][0];
      button.append(label, value);
      button.addEventListener("click", () => {
        cycle(name);
        render();
      });
      return button;
    })
  );
}

export const isSettingsOpen = () => !panel.classList.contains("hidden");

// Ανοίγει το μενού· τελειώνει όταν πατήσεις BACK
export function openSettings() {
  render();
  panel.classList.remove("hidden");
  return new Promise((resolve) => {
    document.getElementById("settings-back").onclick = () => {
      panel.classList.add("hidden");
      resolve();
    };
  });
}

// ---------- Κουμπί ήχου 🔊 / 🔇 (και πλήκτρο M) ----------
const muteToggle = document.getElementById("mute-toggle");
function switchMute() {
  muteToggle.textContent = toggleMute() ? "🔇" : "🔊";
}
muteToggle.textContent = isMuted() ? "🔇" : "🔊";
muteToggle.addEventListener("click", (e) => {
  e.stopPropagation();
  switchMute();
});
addEventListener("keydown", (e) => { if (e.key.toLowerCase() === "m") switchMute(); });

// Κουμπί 🎤 VOICE κάτω από το HAND MODE (ίδιο με τη ρύθμιση VOICE CONTROL)
voiceToggle.addEventListener("click", (e) => {
  e.currentTarget.blur();
  cycle("voice");
  if (isSettingsOpen()) render();
});

apply();
