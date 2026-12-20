const PROCESSES = [
  { name: "cyanotype",   paper: "#F4F6FC", ink: "#3C47A6" },
  { name: "vandyke",     paper: "#F3EADA", ink: "#4A2D1A" },
  { name: "platinum",    paper: "#F1EFEA", ink: "#2A2A2E" },
  { name: "chlorophyll", paper: "#EFF2DF", ink: "#4B6A2B" },
  { name: "anthotype",   paper: "#F8EAEE", ink: "#8E3657" },
];

let seed;
let mask;
let process;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  noLoop();
  seed = floor(random(1e6));
}

function draw() {
  randomSeed(seed);
  noiseSeed(seed);
  process = random(PROCESSES);
  buildMask();
  develop(mask);
}

function buildMask() {
  if (!mask || mask.width !== width || mask.height !== height) {
    mask = createGraphics(width, height);
    mask.pixelDensity(1);
  }
  const g = mask;
  g.background(0);
  g.noFill();

  const unit = min(width, height);
  const n = floor(random(4, 8));
  for (let i = 0; i < n; i++) {
    const side = floor(random(4));
    const t = random(0.1, 0.9);
    const x = side === 1 ? width : side === 3 ? 0 : width * t;
    const y = side === 0 ? 0 : side === 2 ? height : height * t;

    const toward = atan2(height / 2 - y, width / 2 - x) + random(-0.6, 0.6);
    const reach = unit * random(0.28, 0.5);
    branch(g, x, y, toward, reach, unit * 0.014, floor(random(7, 10)), 0);
  }
}

function branch(g, x, y, a, len, w, depth, gen) {
  if (depth === 0 || len < 2.5) return;

  let px = x, py = y, pa = a;
  const seg = len / 3;
  g.stroke(255, gen >= 5 ? 165 : 255);
  g.strokeWeight(w);
  for (let i = 0; i < 3; i++) {
    pa += (noise(px * 0.01, py * 0.01, gen) - 0.5) * 0.5;
    const nx = px + cos(pa) * seg, ny = py + sin(pa) * seg;
    g.line(px, py, nx, ny);
    px = nx; py = ny;
  }

  const k = gen < 2 ? 2 : random() < 0.65 ? 2 : 3;
  const spread = 0.45 + gen * 0.08;
  for (let i = 0; i < k; i++) {
    const da = (i - (k - 1) / 2) * spread + random(-0.25, 0.25);
    branch(g, px, py, pa + da, len * random(0.62, 0.8), w * 0.68, depth - 1, gen + 1);
  }

  if (gen >= 1 && random() < 0.5) {
    const dir = random() < 0.5 ? 1 : -1;
    branch(g, lerp(x, px, random(0.3, 0.7)), lerp(y, py, random(0.3, 0.7)),
           a + dir * random(0.8, 1.3), len * random(0.35, 0.55), w * 0.5, depth - 2, gen + 2);
  }
}

function develop(g) {
  g.loadPixels();
  loadPixels();
  const paper = color(process.paper), ink = color(process.ink);
  const pr = red(paper), pg = green(paper), pb = blue(paper);
  const ir = red(ink),   ig = green(ink),   ib = blue(ink);
  const cx = width / 2, cy = height / 2;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      let v = g.pixels[i] / 255;

      if (v > 0) {

        const fiber = noise(x * 0.012, y * 0.012, 7);
        const speck = noise(x * 0.22, y * 0.22, 3);
        v *= 0.78 + 0.12 * fiber + 0.26 * (speck - 0.5) + 0.16 * (random() - 0.5);
        if (random() < 0.012) v *= 0.45;

        const dx = (x - cx) / (width * 0.5), dy = (y - cy) / (height * 0.5);
        v *= lerp(0.72, 1, constrain(sqrt(dx * dx + dy * dy) / 0.85, 0, 1));
      } else if (random() < 0.0025) {
        v = 0.18;
      }

      pixels[i]     = lerp(pr, ir, v);
      pixels[i + 1] = lerp(pg, ig, v);
      pixels[i + 2] = lerp(pb, ib, v);
      pixels[i + 3] = 255;
    }
  }
  updatePixels();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  redraw();
}
