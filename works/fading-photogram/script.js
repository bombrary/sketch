const PROCESSES = [
  { name: "spinach",  paper: "#F3F4E3", ink: "#78893B" },
  { name: "turmeric", paper: "#FBF3D8", ink: "#B5841F" },
  { name: "cabbage",  paper: "#EFEFF7", ink: "#5A5898" },
  { name: "poppy",    paper: "#F8ECE5", ink: "#AF5038" },
];

let seed;
let mask;
let process;
let unit;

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
  unit = min(width, height);

  const tips = [];
  const n = floor(random(3, 6));
  for (let i = 0; i < n; i++) {
    const side = floor(random(4));
    const t = random(0.1, 0.9);
    const x = side === 1 ? width : side === 3 ? 0 : width * t;
    const y = side === 0 ? 0 : side === 2 ? height : height * t;
    const toward = atan2(height / 2 - y, width / 2 - x) + random(-0.5, 0.5);
    sprig(g, x, y, toward, unit * random(0.45, 0.8), 0, tips);
  }
  for (const p of tips) {
    if (random() < 0.6) bloom(g, p[0], p[1], unit * random(0.06, 0.12));
  }
  const loose = floor(random(0, 3));
  for (let i = 0; i < loose; i++) {
    leaf(g, random(0.15, 0.85) * width, random(0.15, 0.85) * height, random(TWO_PI), unit * random(0.1, 0.19));
  }
  fade(g);
}

function sprig(g, x, y, a, len, gen, tips) {
  const pts = [];
  let px = x, py = y, pa = a;
  const segs = 10, seg = len / segs;
  g.noFill();
  g.stroke(255, 235);
  g.strokeWeight(unit * 0.0045 * (1 - gen * 0.3));
  for (let i = 0; i < segs; i++) {
    pa += (noise(px * 0.008, py * 0.008, gen + 1) - 0.5) * 0.45;
    const nx = px + cos(pa) * seg, ny = py + sin(pa) * seg;
    g.line(px, py, nx, ny);
    px = nx; py = ny;
    pts.push([px, py, pa]);
  }
  const L = unit * random(0.09, 0.16) * (1 - gen * 0.25);
  for (let k = 1; k < pts.length - 1; k++) {
    if (random() < 0.3) continue;
    const side = k % 2 ? 1 : -1;
    leaf(g, pts[k][0], pts[k][1], pts[k][2] + side * random(0.55, 1.05), L * random(0.75, 1.15));
  }
  if (gen < 2 && random() < 0.6) {
    const m = pts[floor(random(3, 7))];
    sprig(g, m[0], m[1], m[2] + (random() < 0.5 ? 1 : -1) * random(0.5, 0.9), len * random(0.45, 0.6), gen + 1, tips);
  }
  tips.push([px, py]);
}

function leaf(g, x, y, a, L) {
  const W = L * random(0.28, 0.48);
  g.push();
  g.translate(x, y);
  g.rotate(a);
  g.noStroke();
  g.fill(255, 150);
  g.beginShape();
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    g.vertex(t * L, -W * sin(PI * t) * (0.7 + 0.3 * (1 - t)));
  }
  for (let i = 24; i >= 0; i--) {
    const t = i / 24;
    g.vertex(t * L, W * sin(PI * t) * (0.7 + 0.3 * (1 - t)));
  }
  g.endShape(CLOSE);
  g.stroke(255, 255);
  g.strokeWeight(unit * 0.0018);
  g.noFill();
  g.line(0, 0, L * 0.97, 0);
  g.stroke(255, 130);
  g.strokeWeight(unit * 0.0009);
  for (let v = 1; v <= 6; v++) {
    const x0 = L * v / 7.5;
    const h = W * sin(PI * x0 / L) * 0.85;
    g.line(x0, 0, x0 + L * 0.1, -h);
    g.line(x0, 0, x0 + L * 0.1, h);
  }
  g.pop();
}

function bloom(g, x, y, r) {
  const k = floor(random(5, 8));
  g.push();
  g.translate(x, y);
  g.rotate(random(TWO_PI));
  for (let i = 0; i < k; i++) {
    g.push();
    g.rotate(i * TWO_PI / k + random(-0.12, 0.12));
    const pl = r * random(0.95, 1.2), pw = r * random(0.42, 0.6);
    g.noStroke();
    g.fill(255, 105);
    g.ellipse(pl * 0.5, 0, pl, pw);
    g.noFill();
    g.stroke(255, 170);
    g.strokeWeight(unit * 0.0014);
    g.ellipse(pl * 0.5, 0, pl, pw);
    g.stroke(255, 120);
    g.strokeWeight(unit * 0.0008);
    for (let v = 0; v < 3; v++) {
      g.line(r * 0.1, 0, pl * 0.9, (v - 1) * pw * 0.25);
    }
    g.pop();
  }
  g.noStroke();
  g.fill(255, 235);
  g.circle(0, 0, r * 0.32);
  g.pop();
}

function fade(g) {
  const a = random(TWO_PI);
  const dx = cos(a), dy = sin(a);
  const t0 = random(0, 0.3), t1 = t0 + random(0.45, 0.8);
  const pools = [];
  const m = floor(random(1, 4));
  for (let i = 0; i < m; i++) {
    pools.push([random(width), random(height), unit * random(0.08, 0.22)]);
  }
  g.loadPixels();
  const cx = width / 2, cy = height / 2;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const v = g.pixels[i];
      if (v === 0) continue;
      const u = ((x - cx) * dx + (y - cy) * dy) / unit + 0.5 + (noise(x * 0.0035, y * 0.0035, 11) - 0.5) * 0.6;
      let f = constrain((u - t0) / (t1 - t0), 0, 1);
      f = f * f * (3 - 2 * f);
      for (const p of pools) {
        const d = dist(x, y, p[0], p[1]) / (p[2] * (0.8 + 0.4 * noise(x * 0.01, y * 0.01, 5)));
        f = max(f, constrain(1.15 - d, 0, 1) * 0.92);
      }
      const k = lerp(1, 0.05, f);
      g.pixels[i] = v * k;
      g.pixels[i + 1] = v * k;
      g.pixels[i + 2] = v * k;
    }
  }
  g.updatePixels();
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
