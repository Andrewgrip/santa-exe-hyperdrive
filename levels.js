// =====================================================
// LEVELS — κάθε level είναι πιο γρήγορο, με πιο πυκνά εμπόδια και πιο δυνατά boss.
// Όταν νικάς ένα level, ξεκλειδώνει το επόμενο (το θυμάται ο browser).
// =====================================================
import { setting } from "./settings.js";

//   speed: πόσο πιο γρήγορα · gap: απόσταση εμποδίων (μικρότερο = πιο πυκνά) · boss: ζωή των boss
export const LEVELS = [
  { name: "NORTH POLE", speed: 0.85, gap: 1.25, boss: 0.7 },
  { name: "SNOWSTORM", speed: 1, gap: 1, boss: 1 },
  { name: "BLIZZARD", speed: 1.15, gap: 0.85, boss: 1.3 },
  { name: "MELTDOWN", speed: 1.3, gap: 0.75, boss: 1.6 },
  { name: "HYPERDRIVE", speed: 1.45, gap: 0.65, boss: 2 },
];
const STORAGE_KEY = "levelUnlocked";

// Πόσα levels είναι ανοιχτά (τουλάχιστον το πρώτο)
export function unlockedLevels() {
  const saved = Number(localStorage.getItem(STORAGE_KEY)) || 1;
  return Math.max(1, Math.min(saved, LEVELS.length));
}

export function unlockLevel(index) {
  if (index < LEVELS.length && index + 1 > unlockedLevels()) {
    localStorage.setItem(STORAGE_KEY, String(index + 1));
  }
}

// Το level μαζί με τις ρυθμίσεις του παίκτη (SPEED, OBSTACLES)
export function tuning(index) {
  const level = LEVELS[index];
  return { speed: level.speed * setting("speed"), gap: level.gap * setting("obstacles"), boss: level.boss };
}

// Δείχνει την οθόνη επιλογής· τελειώνει με τον αριθμό του level που πάτησες
export function chooseLevel() {
  const screen = document.getElementById("level-select");
  const list = document.getElementById("level-list");
  const open = unlockedLevels();
  screen.classList.remove("hidden");
  return new Promise((resolve) => {
    list.replaceChildren(
      ...LEVELS.map((level, index) => {
        const button = document.createElement("button");
        button.className = "level-button";
        const locked = index >= open;
        button.disabled = locked;
        button.textContent = locked ? `🔒 LEVEL ${index + 1}` : `LEVEL ${index + 1} — ${level.name}`;
        button.addEventListener("click", () => {
          screen.classList.add("hidden");
          resolve(index);
        });
        return button;
      })
    );
  });
}
