// =====================================================
// ΧΕΡΙΑ ΚΑΙ ΚΕΦΑΛΙ ΠΑΙΡΝΟΥΝ ΣΕΙΡΑ
// Ποτέ και τα δύο στο ίδιο frame (είναι βαριά και το παιχνίδι θα «κολλούσε»).
// Από 3 εικόνες της κάμερας: οι 2 πάνε στα χέρια και η 1 στο κεφάλι.
// =====================================================
import { updateHand } from "./hand.js";
import { updateHead } from "./head.js";

let turn = 0;

export function updateTracking() {
  turn = (turn + 1) % 3;
  if (turn === 2) {
    if (!updateHead()) updateHand();
  } else if (!updateHand()) updateHead();
}
