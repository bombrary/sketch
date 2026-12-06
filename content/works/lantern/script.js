const BG = "#141830";
const GLOW = ["#FFB65C", "#FF8A5C", "#FFD98E", "#F7A0A0", "#FFC978"];
const ROWS = 4;
const GRAIN_FRAMES = 3;
const GRAIN = 26;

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
  for (let r = 0; r < ROWS; r++) {
    const depth = map(r, 0, ROWS - 1, 0.45, 1.0);
    const baseY = height * map(r, 0, ROWS - 1, 0.18, 0.62);
    const gap = 150 * depth;
    const n = ceil(width / gap) + 2;
    const lanterns = [];
    for (let i = 0; i < n; i++) {
      lanterns.push({
        x: (i - 1) * gap + random(-gap * 0.2, gap * 0.2),
        y: baseY + random(-18, 18) * depth,
        size: random(22, 34) * depth,
        col: color(random(GLOW)),
        phase: random(TAU),
        depth,
      });
    }
    rows.push({ depth, lanterns });
  }
}

function draw() {
  background(BG);
  const t = millis() * 0.001;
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
  return sin(t * 0.7 + l.phase) * 6 * l.depth;
}

function drawRope(row, t) {
  stroke(255, 255, 255, 18 * row.depth + 8);
  strokeWeight(1.2 * row.depth);
  noFill();
  const pts = row.lanterns.map(l => [l.x + swayX(l, t), l.y - l.size * 0.9]);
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
  const flicker = 0.75 + 0.25 * noise(t * 1.5 + l.phase * 10);
  const far = 1 - l.depth;

  blendMode(ADD);
  glow(x, y, s * 2.4, lerpColor(l.col, color("#FF7A1A"), 0.35), 0.7 * flicker * (0.5 + 0.5 * l.depth));
  blendMode(BLEND);

  push();
  translate(x, y);
  noStroke();
  fill(lerpColor(l.col, color(BG), far * 0.5));
  ellipse(0, 0, s, s * 1.3);

  stroke(0, 0, 0, 40);
  strokeWeight(1);
  for (let i = -2; i <= 2; i++) {
    const yy = i * s * 0.22;
    const half = sqrt(max(0, 1 - sq(yy / (s * 0.65)))) * s * 0.5;
    line(-half, yy, half, yy);
  }

  noStroke();
  fill(40, 30, 45);
  rect(-s * 0.18, -s * 0.65 - 3, s * 0.36, 5, 1);
  rect(-s * 0.18, s * 0.65 - 2, s * 0.36, 5, 1);
  stroke(255, 255, 255, 50);
  line(0, -s * 0.65 - 3, 0, -s * 0.9);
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
