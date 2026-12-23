const PROCESSES = [
  { name: "lumen",      paper: "#F9F0EC", ink: "#8A667C" },
  { name: "chrysotype", paper: "#F3F0F5", ink: "#5B4879" },
  { name: "selenium",   paper: "#F2F0F1", ink: "#45303F" },
  { name: "cuprotype",  paper: "#EDF3F2", ink: "#3E6E79" },
];

let seed;
let mask;
let process;
let lw;
let light;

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
  g.strokeCap(ROUND);
  g.strokeJoin(ROUND);

  const unit = min(width, height);
  lw = unit * 0.0022;
  const la = random(TWO_PI);
  light = [cos(la), sin(la)];

  const items = [];
  const n = floor(random(9, 17));
  for (let i = 0; i < n; i++) {
    const bottle = random() < 0.45;
    const r = unit * (bottle ? random(0.07, 0.13) : random(0.035, 0.16));
    let best = null, bestD = -Infinity;
    for (let t = 0; t < 4; t++) {
      const x = random(r * 0.4, width - r * 0.4), y = random(r * 0.4, height - r * 0.4);
      let d = 1e9;
      for (const it of items) d = min(d, dist(x, y, it.x, it.y) - it.r - r);
      if (d > bestD) { bestD = d; best = [x, y]; }
    }
    items.push({ x: best[0], y: best[1], r, bottle });
  }
  items.sort((a, b) => b.r - a.r);
  for (const it of items) {
    if (it.bottle) bottle(g, it.x, it.y, it.r, random() < 0.5 ? random(-0.3, 0.3) : random([HALF_PI, -HALF_PI]) + random(-0.2, 0.2));
    else orb(g, it.x, it.y, it.r);
  }
}

function body(g, alpha) {
  g.noStroke();
  g.fill(255, alpha);
}

function line_(g, alpha, weight) {
  g.noFill();
  g.stroke(255, alpha);
  g.strokeWeight(lw * weight);
}

function cut(g, alpha, weight) {
  g.noFill();
  g.stroke(0, alpha);
  g.strokeWeight(lw * weight);
}

function orb(g, x, y, r) {
  const [lx, ly] = light;
  body(g, 58);
  g.circle(x, y, r * 2);

  const bands = floor(random(2, 5));
  for (let i = 0; i < bands; i++) {
    const rr = r * lerp(0.3, 0.8, (i + random(0.2, 0.8)) / bands);
    line_(g, random(14, 30), random(0.6, 1.4));
    g.circle(x, y, rr * 2);
  }

  for (let i = 0; i < 10; i++) {
    const t = i / 9;
    line_(g, lerp(14, 110, t * t), 1);
    g.circle(x, y, r * 2 * lerp(0.80, 0.985, t));
  }
  line_(g, 60, 0.9);
  g.circle(x, y, r * 2 * 0.86);
  line_(g, 235, 1.5);
  g.circle(x, y, r * 2);

  cut(g, 180, 2.6);
  const ha = atan2(ly, lx) + PI;
  g.arc(x, y, r * 2 * 0.84, r * 2 * 0.84, ha - 0.55, ha + 0.55);
  cut(g, 120, 1.2);
  g.arc(x, y, r * 2 * 0.72, r * 2 * 0.72, ha - 0.25, ha + 0.25);

  caustic(g, x + lx * r * 0.3, y + ly * r * 0.3, r * random(0.3, 0.42));
  if (random() < 0.4) cap(g, x, y, r);
}

function cap(g, x, y, r) {
  const a = random(TWO_PI);
  g.push();
  g.translate(x, y);
  g.rotate(a);
  const w = r * 0.22, h = r * 0.13;
  body(g, 215);
  g.rect(-w / 2, -r - h * 0.9, w, h, lw);
  line_(g, 200, 1.6);
  g.circle(0, -r - h * 0.9 - r * 0.08, r * 0.13);
  line_(g, 120, 1);
  g.line(-w / 2, -r - h * 0.35, w / 2, -r - h * 0.35);
  g.pop();
}

function caustic(g, cx, cy, R) {
  for (let i = 0; i < 9; i++) {
    body(g, 22);
    g.circle(cx, cy, R * 2 * lerp(1, 0.12, i / 8));
  }
  line_(g, 90, 1.1);
  g.circle(cx, cy, R * 2 * 0.86);
  line_(g, 50, 2.6);
  g.circle(cx, cy, R * 2 * 0.86);
  body(g, 110);
  g.circle(cx, cy, R * 2 * 0.22);
}

function bottle(g, x, y, r, rot) {
  const w = r * random(0.75, 1.1), h = r * random(2.2, 3.2);
  const neckW = w * random(0.3, 0.45), neckH = h * random(0.2, 0.35), shoulder = h * random(0.08, 0.18);
  const prof = [];
  const bottom = h / 2, top = -h / 2;
  prof.push([w * 0.42, bottom]);
  prof.push([w * 0.5, bottom - h * 0.03]);
  prof.push([w * 0.5, top + neckH + shoulder]);
  prof.push([w * 0.5, top + neckH + shoulder * 0.35]);
  prof.push([neckW * 0.5, top + neckH * 1.05]);
  prof.push([neckW * 0.5, top + h * 0.03]);
  prof.push([neckW * 0.6, top + h * 0.03]);
  prof.push([neckW * 0.6, top]);
  const outline = [];
  for (const [px, py] of prof) outline.push([px, py]);
  for (let i = prof.length - 1; i >= 0; i--) outline.push([-prof[i][0], prof[i][1]]);

  g.push();
  g.translate(x, y);
  g.rotate(rot);
  const lx = light[0] * cos(-rot) - light[1] * sin(-rot);
  const ly = light[0] * sin(-rot) + light[1] * cos(-rot);

  body(g, 54);
  poly(g, outline, true);

  if (random() < 0.6) {
    const level = lerp(top + neckH + shoulder, bottom - h * 0.05, random(0.15, 0.8));
    body(g, 72);
    g.beginShape();
    for (const [px, py] of outline) if (py >= level) g.vertex(px, py);
    g.vertex(-w * 0.5, level);
    g.vertex(w * 0.5, level);
    g.endShape(CLOSE);
    line_(g, 140, 1.1);
    g.line(-w * 0.5, level, w * 0.5, level);
    line_(g, 70, 0.8);
    g.line(-w * 0.5, level + lw * 3, w * 0.5, level + lw * 3);
  }

  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    line_(g, lerp(16, 100, t * t), 1);
    const k = lerp(0.9, 1, t);
    poly(g, outline.map(([px, py]) => [px * k, py]), false);
  }
  line_(g, 235, 1.5);
  poly(g, outline, false);
  line_(g, 160, 1.2);
  g.line(-w * 0.42, bottom - h * 0.025, w * 0.42, bottom - h * 0.025);
  line_(g, 110, 2.2);
  g.line(-w * 0.3, bottom - h * 0.012, w * 0.3, bottom - h * 0.012);

  const side = lx >= 0 ? -1 : 1;
  cut(g, 170, 2.2);
  g.line(side * w * 0.36, top + neckH + shoulder * 1.4, side * w * 0.36, bottom - h * 0.1);
  cut(g, 150, 1.4);
  g.line(side * neckW * 0.3, top + h * 0.05, side * neckW * 0.3, top + neckH * 0.9);

  for (let pass = 0; pass < 4; pass++) {
    line_(g, [35, 60, 110, 220][pass], [6, 3.6, 2, 1][pass]);
    const cx = -side * w * 0.22;
    g.beginShape();
    for (let i = 0; i <= 30; i++) {
      const t = i / 30;
      const py = lerp(top + neckH + shoulder * 1.3, bottom - h * 0.06, t);
      g.vertex(cx + sin(t * PI) * w * 0.05 * -side, py);
    }
    g.endShape();
  }
  g.pop();
}

function poly(g, pts, close) {
  g.beginShape();
  for (const [px, py] of pts) g.vertex(px, py);
  if (close) g.endShape(CLOSE); else { g.vertex(pts[0][0], pts[0][1]); g.endShape(); }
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
