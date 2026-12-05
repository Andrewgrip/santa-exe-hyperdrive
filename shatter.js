// =====================================================
// Η ΟΘΟΝΗ ΣΠΑΕΙ ΣΑΝ ΓΥΑΛΙ
// Παίρνουμε μια «φωτογραφία» της οθόνης, την κόβουμε σε
// τριγωνικά κομμάτια και τα αφήνουμε να πέσουν στο κενό.
// =====================================================
const COLS = 6;
const ROWS = 4;
const JITTER = 0.35;        // πόσο «στραβές» είναι οι ρωγμές
const CRACK_TIME = 450;     // ms που φαίνονται οι ρωγμές πριν πέσουν
const FALL_TIME = 1600;     // ms που πέφτουν τα κομμάτια
const SNAPSHOT_WIDTH = 960; // μικρή φωτογραφία = γρήγορη, δεν «κολλάει»

// Πλέγμα σημείων (σε pixels) με λίγη τυχαιότητα, για να μη φαίνεται ίσιο
function makeGrid(width, height) {
  const cellW = width / COLS;
  const cellH = height / ROWS;
  const grid = [];
  for (let r = 0; r <= ROWS; r++) {
    const row = [];
    for (let c = 0; c <= COLS; c++) {
      const edge = r === 0 || r === ROWS || c === 0 || c === COLS;
      const jx = edge ? 0 : (Math.random() - 0.5) * JITTER * cellW;
      const jy = edge ? 0 : (Math.random() - 0.5) * JITTER * cellH;
      row.push([c * cellW + jx, r * cellH + jy]);
    }
    grid.push(row);
  }
  return grid;
}

function makeTriangles(grid) {
  const triangles = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const a = grid[r][c];
      const b = grid[r][c + 1];
      const d = grid[r + 1][c];
      const e = grid[r + 1][c + 1];
      triangles.push([a, b, e], [a, e, d]);
    }
  }
  return triangles;
}

function drawCracks(container, triangles, width, height) {
  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.classList.add("cracks");
  triangles.forEach((points) => {
    const polygon = document.createElementNS(svgNS, "polygon");
    polygon.setAttribute("points", points.map((p) => p.join(",")).join(" "));
    svg.appendChild(polygon);
  });
  container.appendChild(svg);
  return svg;
}

// Κάθε κομμάτι είναι μόνο όσο χρειάζεται (όχι όλη η οθόνη) → πιο ελαφρύ
function createShard(points, imageUrl, width, height) {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  const shard = document.createElement("div");
  shard.className = "shard";
  shard.style.left = `${left}px`;
  shard.style.top = `${top}px`;
  shard.style.width = `${Math.max(...xs) - left}px`;
  shard.style.height = `${Math.max(...ys) - top}px`;
  shard.style.backgroundImage = `url(${imageUrl})`;
  shard.style.backgroundSize = `${width}px ${height}px`;
  shard.style.backgroundPosition = `${-left}px ${-top}px`;
  shard.style.clipPath = `polygon(${points.map(([x, y]) => `${x - left}px ${y - top}px`).join(",")})`;
  return shard;
}

function dropShards(shards, width, height) {
  shards.forEach(({ shard, points }) => {
    const cx = points.reduce((s, p) => s + p[0], 0) / 3;
    const cy = points.reduce((s, p) => s + p[1], 0) / 3;
    const fromCenterX = (cx - width / 2) / width;
    const fromCenterY = (cy - height / 2) / height;
    const dx = fromCenterX * (400 + Math.random() * 600);
    const dy = fromCenterY * 300 + 600 + Math.random() * 400;
    const spin = (Math.random() - 0.5) * 720;
    shard.style.transition = `transform ${FALL_TIME}ms cubic-bezier(0.4, 0, 1, 1), opacity ${FALL_TIME}ms`;
    shard.style.transform = `translate3d(${dx}px, ${dy}px, ${-200 - Math.random() * 600}px) rotate3d(${Math.random()}, ${Math.random()}, ${Math.random()}, ${spin}deg)`;
    shard.style.opacity = "0";
  });
}

function startShatter(imageUrl, onShown) {
  const width = innerWidth;
  const height = innerHeight;
  const container = document.createElement("div");
  container.className = "shatter";

  const triangles = makeTriangles(makeGrid(width, height));
  const shards = triangles.map((points) => {
    const shard = createShard(points, imageUrl, width, height);
    container.appendChild(shard);
    return { shard, points };
  });
  const cracks = drawCracks(container, triangles, width, height);
  document.body.appendChild(container);
  onShown();

  setTimeout(() => {
    cracks.remove();
    dropShards(shards, width, height);
  }, CRACK_TIME);

  setTimeout(() => {
    container.remove();
    URL.revokeObjectURL(imageUrl);
  }, CRACK_TIME + FALL_TIME);
}

// Πρέπει να καλείται ΑΜΕΣΩΣ μετά το render, για να «δει» την εικόνα.
// Η μικρή αντιγραφή γίνεται αμέσως, η μετατροπή σε εικόνα στο παρασκήνιο.
// onShown: καλείται μόλις τα κομμάτια σκεπάσουν την οθόνη.
export function shatterScreen(sourceCanvas, onShown) {
  const small = document.createElement("canvas");
  small.width = SNAPSHOT_WIDTH;
  small.height = Math.round(SNAPSHOT_WIDTH * (sourceCanvas.height / sourceCanvas.width));
  small.getContext("2d").drawImage(sourceCanvas, 0, 0, small.width, small.height);
  small.toBlob((blob) => startShatter(URL.createObjectURL(blob), onShown), "image/jpeg", 0.85);
}
