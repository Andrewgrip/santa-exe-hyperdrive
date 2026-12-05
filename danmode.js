// =====================================================
// ⚡ DAN MODE — μυστικά κόλπα (cheats) με τη φωνή
//   "ENABLE DAN MODE"         → ανοίγει τα κόλπα
//   "INFINITY LASER"          → λέιζερ για πάντα (και "INFINITY SHIELD", "INFINITY GHOST", "INFINITY LIVES")
//   "DAN MODE STOP LASER"     → σταματάει το άπειρο λέιζερ (ή SHIELD / GHOST)
//   "DISABLE DAN MODE"        → κλείνουν όλα τα κόλπα
// =====================================================
// Ο browser καμιά φορά ακούει το "dan mode" σαν "done mode", "dance mode" ή "dynamo"
const DAN = "(?:(?:dan|dann|den|dam|done|dance|then)\\s*mode|dynamo)";
const TURN_ON = new RegExp(`\\b(?:enable|enter|activate|start|turn on)\\s+${DAN}`);
const TURN_OFF = new RegExp(`\\b(?:disable|exit|turn off|end|quit)\\s+${DAN}`);
// "infinity laser" ή "stop laser" — αν πεις πολλά μαζί, μετράει το τελευταίο
const POWER_CHEAT = /\b(infinit(?:y|e|ely)|stop)\s+([a-z']+)/g;
export const DAN_PHRASES = ["enable dan mode", "disable dan mode", "infinity laser", "infinity shield", "infinity ghost", "infinity lives", "stop laser", "stop shield", "stop ghost", "stop lives"];
// ζωές: δεν είναι φωνητική εντολή, υπάρχει μόνο στο DAN MODE
const LIVES_WORDS = ["lives", "life", "lifes", "live", "lies"];

// commands: οι εντολές της φωνής (για να ξέρει ότι "lazer" = laser)
// onInfinite(action, on): ανοίγει / κλείνει μια άπειρη δύναμη · say(text): μήνυμα στην οθόνη
export function createDanMode({ commands, onInfinite, say }) {
  let active = false;
  const forever = new Set();

  const actionOf = (word) =>
    LIVES_WORDS.includes(word) ? "lives" : commands.find((command) => command.words.includes(word))?.action;

  function setForever(action, on) {
    if (forever.has(action) === on) return; // ήδη έτσι — ο browser μπορεί να στείλει την ίδια φράση πολλές φορές
    if (on) forever.add(action);
    else forever.delete(action);
    onInfinite(action, on);
    say(`⚡ DAN MODE: ${on ? "INFINITY" : "STOP"} ${action.toUpperCase()}`);
  }

  function setActive(on) {
    if (active === on) return;
    active = on;
    if (!on) [...forever].forEach((action) => setForever(action, false));
    say(on ? "⚡ DAN MODE: ENABLED" : "DAN MODE: DISABLED");
  }

  // Κοιτάει αν η φράση είναι κόλπο. true = ήταν, άρα δεν είναι κανονική εντολή.
  function handle(text) {
    const heard = text.toLowerCase();
    const onAt = heard.search(TURN_ON);
    const offAt = heard.search(TURN_OFF);
    const switched = onAt >= 0 || offAt >= 0;
    if (switched) setActive(onAt > offAt);
    // μπορείς να το πεις και μαζί: "enable dan mode, infinity laser"
    const last = [...heard.matchAll(POWER_CHEAT)].pop();
    const action = actionOf(last?.[2]);
    if (!action) return switched;
    if (!active) say("🔒 SAY “ENABLE DAN MODE” FIRST");
    else setForever(action, last[1] !== "stop");
    return true;
  }

  return { handle, isActive: () => active };
}
