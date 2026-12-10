const BG = "#15110E";
const PAPER = ["#F4E7CC", "#F6E3C0", "#F2E9D8", "#F7DEB8", "#F0E4CF"];
const LIGHT = "#FFB45A";
const ROWS = 2;
const GRAIN_FRAMES = 3;
const GRAIN = 18;

let seed;
let rows = [];
let grains = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  seed = floor(random(1e6));
  reset();
  buildGrain();
}

function reset() {
  randomSeed(seed);
  noiseSeed(seed);
  rows = [];
  const scale = min(1, width / 900);
  for (let r = 0; r < ROWS; r++) {
    const depth = map(r, 0, ROWS - 1, 0.62, 1.0);
    const baseY = height * map(r, 0, ROWS - 1, 0.33, 0.62);
    const gap = 380 * depth * scale;
    const n = ceil(width / gap) + 2;
    const lanterns = [];
    for (let i = 0; i < n; i++) {
      const size = random(100, 135) * depth * scale;
      lanterns.push({
        x: (i - 1 + r * 0.5) * gap + random(-gap * 0.15, gap * 0.15),
        y: baseY + random(-28, 28) * depth,
        size,
        paper: makePaper(size, color(random(PAPER))),
        phase: random(TAU),
        depth,
      });
    }
    rows.push({ depth, lanterns });
  }
}

function makePaper(s, base) {
  const w = ceil(s * 1.1);
  const h = ceil(s * 1.3 * 1.1);
  const g = createGraphics(w, h);
  const cx = w / 2;
  const cy = h / 2;
  const rx = s / 2;
  const ry = s * 0.65;
  const o = random(1000);
  const ctx = g.drawingContext;
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU);
  ctx.clip();

  g.noStroke();
  g.fill(base);
  g.rect(0, 0, w, h);

  for (let i = 0; i < s * 60; i++) {
    const x = random(w);
    const y = random(h);
    const v = noise(o + x * 0.05, o + y * 0.05);
    if (v > 0.55) g.fill(255, 255, 255, (v - 0.55) * 160);
    else g.fill(120, 80, 40, (0.5 - v) * 50);
    g.ellipse(x, y, random(1.5, 4));
  }

  g.noFill();
  for (let i = 0; i < s * 14; i++) {
    const x1 = random(w);
    const y1 = random(h);
    const a = random(TAU);
    const len = random(s * 0.08, s * 0.45);
    const x2 = x1 + cos(a) * len;
    const y2 = y1 + sin(a) * len;
    const k = random(-len * 0.18, len * 0.18);
    const mx = (x1 + x2) / 2 - sin(a) * k;
    const my = (y1 + y2) / 2 + cos(a) * k;
    if (random() < 0.6) g.stroke(255, 255, 255, random(25, 70));
    else g.stroke(140, 100, 60, random(10, 30));
    g.strokeWeight(random(0.4, 1.1));
    g.beginShape();
    g.vertex(x1, y1);
    g.quadraticVertex(mx, my, x2, y2);
    g.endShape();
  }

  for (let i = 0; i < s * 0.35; i++) {
    const x1 = random(w);
    const y1 = random(h);
    const a = random(TAU);
    const len = random(s * 0.4, s * 0.9);
    const x2 = x1 + cos(a) * len;
    const y2 = y1 + sin(a) * len;
    const k = random(-len * 0.3, len * 0.3);
    const mx = (x1 + x2) / 2 - sin(a) * k;
    const my = (y1 + y2) / 2 + cos(a) * k;
    g.stroke(255, 255, 255, random(60, 95));
    g.strokeWeight(random(1.1, 2));
    g.beginShape();
    g.vertex(x1, y1);
    g.quadraticVertex(mx, my, x2, y2);
    g.endShape();
  }

  g.stroke(100, 70, 40, 35);
  g.strokeWeight(1.2);
  for (const phi of [25, 50, 75]) g.ellipse(cx, cy, 2 * rx * sin(radians(phi)), 2 * ry);
  g.line(cx, cy - ry, cx, cy + ry);

  g.strokeWeight(1.6);
  for (let i = -4; i <= 4; i++) {
    const yy = i * s * 0.15;
    const half = sqrt(max(0, 1 - sq(yy / ry))) * rx;
    g.stroke(90, 60, 30, 70);
    g.line(cx - half, cy + yy, cx + half, cy + yy);
    g.stroke(255, 255, 255, 28);
    g.line(cx - half, cy + yy + 2, cx + half, cy + yy + 2);
  }

  ctx.globalCompositeOperation = "multiply";
  const grad = ctx.createRadialGradient(cx, cy - ry * 0.1, 0, cx, cy, ry);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.55, "rgba(245,230,210,1)");
  grad.addColorStop(1, "rgba(190,155,120,1)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
  return g;
}

function draw() {
  background(BG);
  const t = millis() * 0.001;
  blendMode(ADD);
  glow(width / 2, height * 1.1, width * 0.75, color(LIGHT), 0.16);
  blendMode(BLEND);
  for (const row of rows) {
    drawRope(row, t);
    for (const l of row.lanterns) drawLantern(l, t);
  }
  blendMode(OVERLAY);
  image(grains[frameCount % GRAIN_FRAMES], 0, 0, width, height);
  blendMode(BLEND);
}

function buildGrain() {
  randomSeed(seed + 1);
  grains = [];
  for (let f = 0; f < GRAIN_FRAMES; f++) {
    const g = createGraphics(width, height);
    g.pixelDensity(1);
    g.loadPixels();
    for (let i = 0; i < g.pixels.length; i += 4) {
      const v = constrain(128 + randomGaussian(0, GRAIN), 0, 255);
      g.pixels[i] = g.pixels[i + 1] = g.pixels[i + 2] = v;
      g.pixels[i + 3] = 255;
    }
    g.updatePixels();
    grains.push(g);
  }
}

function swayX(l, t) {
  return sin(t * 0.5 + l.phase) * 5 * l.depth;
}

function drawRope(row, t) {
  stroke(255, 235, 200, 22 * row.depth + 8);
  strokeWeight(1.3 * row.depth);
  noFill();
  const pts = row.lanterns.map(l => [l.x + swayX(l, t), l.y - l.size * 0.95]);
  beginShape();
  curveVertex(...pts[0]);
  for (const p of pts) curveVertex(...p);
  curveVertex(...pts[pts.length - 1]);
  endShape();
}

function drawLantern(l, t) {
  const x = l.x + swayX(l, t);
  const y = l.y;
  const s = l.size;
  const flicker = 0.8 + 0.2 * noise(t * 1.5 + l.phase * 10);
  const far = 1 - l.depth;
  const light = color(LIGHT);

  blendMode(ADD);
  glow(x, y, s * 2.6, light, 0.6 * flicker * (0.5 + 0.5 * l.depth));
  blendMode(BLEND);

  push();
  translate(x, y);
  tint(lerpColor(color(255), color(BG), far * 0.5));
  image(l.paper, -l.paper.width / 2, -l.paper.height / 2);
  noTint();

  blendMode(ADD);
  glow(0, -s * 0.05, s * 1.0, light, 0.5 * flicker);
  blendMode(BLEND);

  noStroke();
  fill(48, 34, 24);
  rect(-s * 0.2, -s * 0.65 - 4, s * 0.4, 7, 2);
  rect(-s * 0.2, s * 0.65 - 3, s * 0.4, 7, 2);
  stroke(255, 235, 200, 60);
  strokeWeight(1);
  line(0, -s * 0.65 - 4, 0, -s * 0.95);
  pop();
}

function glow(x, y, r, c, alpha) {
  const ctx = drawingContext;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  const rgb = `${red(c)},${green(c)},${blue(c)}`;
  g.addColorStop(0,    `rgba(${rgb},${alpha})`);
  g.addColorStop(0.18, `rgba(${rgb},${alpha * 0.45})`);
  g.addColorStop(0.45, `rgba(${rgb},${alpha * 0.1})`);
  g.addColorStop(1,    `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  reset();
  buildGrain();
}
