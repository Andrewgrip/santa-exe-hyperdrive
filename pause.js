// =====================================================
// ΠΑΥΣΗ (Esc / P / ⏸): RESUME, RESTART, SETTINGS, MAIN MENU
// και HAND MODE μέσα στο παιχνίδι (H): από OFF σε ON → παύση μέχρι να ανοίξει η κάμερα
// =====================================================
import { setMusic, setLaserSound } from "./audio.js";
import { startTracking, toggleHandMode } from "./handmode.js";
import { openSettings, isSettingsOpen } from "./settings.js";

const pauseMenu = document.getElementById("pause");
const loading = document.getElementById("loading");
const onClick = (id, action) => document.getElementById(id).addEventListener("click", (e) => {
  e.currentTarget.blur(); // αλλιώς το SPACE / Enter ξαναπατάει το κουμπί
  action();
});

// getState/setState: η κατάσταση του game.js · inBossFight: για να ξαναπαίξει η σωστή μουσική
export function createPause({ getState, setState, inBossFight, onRestart, onMainMenu }) {
  const hide = () => pauseMenu.classList.add("hidden");

  function setPaused(paused, showMenu = false) {
    setState(paused ? "paused" : "playing");
    pauseMenu.classList.toggle("hidden", !showMenu);
    setLaserSound(false);
    setMusic(paused ? "off" : inBossFight() ? "boss" : "game");
  }

  function toggle() {
    if (isSettingsOpen()) return;
    if (getState() === "playing") setPaused(true, true);
    else if (getState() === "paused" && loading.classList.contains("hidden")) setPaused(false);
  }

  async function waitForCamera() {
    setPaused(true);
    loading.classList.remove("hidden");
    await startTracking();
    loading.classList.add("hidden");
    if (getState() === "paused" && pauseMenu.classList.contains("hidden")) setPaused(false);
  }

  function switchHandMode() {
    if (toggleHandMode() && getState() === "playing") waitForCamera();
  }

  addEventListener("keydown", (e) => {
    if (e.key === "Escape" || e.key.toLowerCase() === "p") toggle();
    if (e.key.toLowerCase() === "h") switchHandMode();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && getState() === "playing") setPaused(true, true); // άλλαξες καρτέλα → παύση
  });
  onClick("hand-toggle", switchHandMode);
  onClick("pause-button", toggle);
  onClick("resume-button", () => setPaused(false));
  onClick("pause-restart", () => { hide(); onRestart(); });
  onClick("pause-settings", openSettings);
  onClick("menu-settings", openSettings);
  onClick("pause-menu", onMainMenu);

  return { hide };
}
