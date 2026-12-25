const PROCESSES = [
  { name: "pine",    paper: "#EEF3EA", ink: "#22513A" },
  { name: "carmine", paper: "#F7EEE9", ink: "#8F1F2E" },
  { name: "ochre",   paper: "#F6EEDC", ink: "#8A5A12" },
  { name: "plum",    paper: "#F2ECF5", ink: "#4A2A55" },
];

let seed;
let mask;
let process;
let unit;
let lw;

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
  lw = unit * 0.0022;

  const loose = floor(random(1, 4));
  for (let i = 0; i < loose; i++) {
    const side = random() < 0.5;
    const x1 = side ? -unit * 0.1 : random(0.2, 0.8) * width;
    const y1 = side ? random(0.1, 0.9) * height : -unit * 0.1;
    const x2 = side ? width + unit * 0.1 : random(0.2, 0.8) * width;
    const y2 = side ? random(0.1, 0.9) * height : height + unit * 0.1;
    ribbon(g, curve_(x1, y1, x2, y2, unit * random(0.2, 0.5)), unit * random(0.024, 0.045), floor(random(1, 4)), random(TWO_PI));
  }

  const parcels = [];
  const n = floor(random(3, 7));
  for (let i = 0; i < n; i++) {
    const w = unit * random(0.1, 0.36), h = w * random(0.55, 1.15);
    let best = null, bestD = -Infinity;
    for (let k = 0; k < 12; k++) {
      const c = { x: random(0.1, 0.9) * width, y: random(0.12, 0.88) * height, w, h };
      let d = Infinity;
      for (const p of parcels) d = min(d, dist(c.x, c.y, p.x, p.y) - (p.w + w) * 0.55);
      if (d > bestD) { bestD = d; best = c; }
    }
    best.a = random(-0.35, 0.35);
    best.tissue = random() < 0.4;
    parcels.push(best);
  }
  for (const p of parcels) parcel(g, p);
}

function curve_(x1, y1, x2, y2, bend) {
  const pts = [];
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  const dx = x2 - x1, dy = y2 - y1;
  const len = max(1, sqrt(dx * dx + dy * dy));
  const nx = -dy / len, ny = dx / len;
  const c1x = lerp(x1, mx, 0.6) + nx * bend * random(-1, 1), c1y = lerp(y1, my, 0.6) + ny * bend * random(-1, 1);
  const c2x = lerp(mx, x2, 0.4) + nx * bend * random(-1, 1), c2y = lerp(my, y2, 0.4) + ny * bend * random(-1, 1);
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    pts.push([bezierPoint(x1, c1x, c2x, x2, t), bezierPoint(y1, c1y, c2y, y2, t)]);
  }
  return pts;
}

function ribbon(g, pts, w, twists, phase) {
  const L = [], R = [];
  let s = 0;
  const lens = [0];
  for (let i = 1; i < pts.length; i++) {
    s += dist(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]);
    lens.push(s);
  }
  for (let i = 0; i < pts.length; i++) {
    const p0 = pts[max(0, i - 1)], p1 = pts[min(pts.length - 1, i + 1)];
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1];
    const d = max(1e-6, sqrt(dx * dx + dy * dy));
    const nx = -dy / d, ny = dx / d;
    const u = lens[i] / max(1, s);
    const hw = w * 0.5 * max(0.12, abs(cos(phase + u * PI * twists)));
    L.push([pts[i][0] + nx * hw, pts[i][1] + ny * hw]);
    R.push([pts[i][0] - nx * hw, pts[i][1] - ny * hw]);
  }
  g.noStroke();
  g.fill(255, 72);
  g.beginShape();
  for (const p of L) g.vertex(p[0], p[1]);
  for (let i = R.length - 1; i >= 0; i--) g.vertex(R[i][0], R[i][1]);
  g.endShape(CLOSE);
  g.noFill();
  g.stroke(255, 150);
  g.strokeWeight(lw);
  for (const E of [L, R]) {
    g.beginShape();
    for (const p of E) g.vertex(p[0], p[1]);
    g.endShape();
  }
}

function parcel(g, p) {
  g.push();
  g.translate(p.x, p.y);
  g.rotate(p.a);
  g.noStroke();
  if (p.tissue) {
    g.fill(255, 110);
    g.rect(-p.w / 2, -p.h / 2, p.w, p.h);
    g.stroke(255, 60);
    g.strokeWeight(lw * 0.8);
    g.noFill();
    for (let i = 0; i < 9; i++) {
      const x = random(-p.w / 2, p.w / 2), y = random(-p.h / 2, p.h / 2);
      const a = random(TWO_PI), l = random(0.2, 0.6) * min(p.w, p.h);
      g.line(x, y, constrain(x + cos(a) * l, -p.w / 2, p.w / 2), constrain(y + sin(a) * l, -p.h / 2, p.h / 2));
    }
    g.noStroke();
    g.fill(255, 70);
    const bw = p.w * random(0.08, 0.14);
    g.rect(-bw / 2, -p.h / 2, bw, p.h);
    g.rect(-p.w / 2, -bw / 2, p.w, bw);
  } else {
    g.fill(255, 240);
    g.rect(-p.w / 2, -p.h / 2, p.w, p.h);
  }
  g.pop();

  const kx = p.x + cos(p.a) * random(-0.15, 0.15) * p.w - sin(p.a) * (-p.h / 2 + random(0.2, 0.45) * p.h);
  const ky = p.y + sin(p.a) * random(-0.15, 0.15) * p.w + cos(p.a) * (-p.h / 2 + random(0.2, 0.45) * p.h);
  bow(g, kx, ky, p.w * random(0.3, 0.45), p.a + random(-0.5, 0.5));
}

function bow(g, x, y, s, a) {
  const w = s * random(0.3, 0.42);
  for (const side of [-1, 1]) {
    const la = a + side * random(0.5, 0.9);
    const cx = x + cos(la) * s * 0.55, cy = y + sin(la) * s * 0.55;
    g.push();
    g.translate(cx, cy);
    g.rotate(la);
    g.noFill();
    g.stroke(255, 72);
    g.strokeWeight(w);
    g.ellipse(0, 0, s * 1.1, s * 0.72);
    g.stroke(255, 150);
    g.strokeWeight(lw);
    g.ellipse(0, 0, s * 1.1 + w, s * 0.72 + w);
    g.ellipse(0, 0, s * 1.1 - w, s * 0.72 - w);
    g.pop();
  }
  for (const side of [-1, 1]) {
    const ta = a + HALF_PI + side * random(0.15, 0.6);
    const len = unit * random(0.15, 0.5);
    const ex = x + cos(ta) * len, ey = y + sin(ta) * len;
    ribbon(g, curve_(x, y, ex, ey, len * random(0.15, 0.4)), w, floor(random(0, 3)), random(TWO_PI));
  }
  g.push();
  g.translate(x, y);
  g.rotate(a);
  g.noStroke();
  g.fill(255, 180);
  g.rect(-s * 0.2, -s * 0.15, s * 0.4, s * 0.3, s * 0.06);
  g.pop();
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
