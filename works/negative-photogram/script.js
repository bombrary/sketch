const PROCESSES = [
  { name: "cyanotype",   dark: "#121A4A", light: "#E4EBFF" },
  { name: "vandyke",     dark: "#28170C", light: "#F1E4CC" },
  { name: "platinum",    dark: "#151518", light: "#ECEAE4" },
  { name: "chlorophyll", dark: "#1C2B13", light: "#E6EDD0" },
  { name: "anthotype",   dark: "#421627", light: "#F5E2E8" },
];

let seed;
let mask;
let halo;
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
  buildHalo();
  develop(mask, halo);
}

function layer(g) {
  if (!g || g.width !== width || g.height !== height) {
    g = createGraphics(width, height);
    g.pixelDensity(1);
  }
  return g;
}

function buildMask() {
  mask = layer(mask);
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
  g.stroke(255, gen >= 5 ? 150 : 255);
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

function buildHalo() {
  halo = layer(halo);
  halo.image(mask, 0, 0);
  halo.filter(BLUR, max(4, min(width, height) * 0.012));
}

function develop(m, h) {
  m.loadPixels();
  h.loadPixels();
  loadPixels();
  const dark = color(process.dark), light = color(process.light);
  const dr = red(dark),  dg = green(dark),  db = blue(dark);
  const lr = red(light), lg = green(light), lb = blue(light);
  const cx = width / 2, cy = height / 2;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      let v = m.pixels[i] / 255;
      const glow = h.pixels[i] / 255;

      if (v > 0) {
        const fiber = noise(x * 0.012, y * 0.012, 7);
        const speck = noise(x * 0.22, y * 0.22, 3);
        v *= 0.8 + 0.1 * fiber + 0.24 * (speck - 0.5) + 0.14 * (random() - 0.5);
        if (random() < 0.012) v *= 0.5;

        const dx = (x - cx) / (width * 0.5), dy = (y - cy) / (height * 0.5);
        v *= lerp(0.74, 1, constrain(sqrt(dx * dx + dy * dy) / 0.85, 0, 1));
      }

      let e = v + glow * 0.2 * (1 - v);
      e += 0.035 * noise(x * 0.05, y * 0.05, 5) + 0.02 * (random() - 0.5);
      if (random() < 0.0018) e = max(e, 0.35);
      e = constrain(e, 0, 1);

      pixels[i]     = lerp(dr, lr, e);
      pixels[i + 1] = lerp(dg, lg, e);
      pixels[i + 2] = lerp(db, lb, e);
      pixels[i + 3] = 255;
    }
  }
  updatePixels();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  redraw();
}
