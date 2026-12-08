const BG_TOP = "#0A2740";
const BG_BOTTOM = "#01050C";
const GLOW = ["#FFE27A", "#FFD24A", "#FFF3B0", "#E9DC6B"];
const ROWS = 3;
const BUBBLES = 110;
const GRAIN_FRAMES = 3;
const GRAIN = 26;

let seed;
let rows = [];
let bubbles = [];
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
    const gap = 240 * depth;
    const n = ceil(width / gap) + 2;
    const lights = [];
    for (let i = 0; i < n; i++) {
      lights.push({
        x: (i - 1) * gap + random(-gap * 0.3, gap * 0.3),
        y: height * random(0.18, 0.66),
        size: random(26, 46) * depth,
        col: color(random(GLOW)),
        phase: random(TAU),
        depth,
      });
    }
    rows.push({ depth, lights });
  }
  bubbles = [];
  for (let i = 0; i < BUBBLES; i++) bubbles.push(newBubble(random(height)));
}

function draw() {
  const t = millis() * 0.001;
  const dt = min(deltaTime, 100) * 0.001;
  drawBackground();
  drawBubbles(dt, t, b => b.d < 0.6);
  for (const row of rows) {
    for (const l of row.lights) drawLight(l, t);
  }
  drawBubbles(dt, t, b => b.d >= 0.6);
  blendMode(OVERLAY);
  image(grains[frameCount % GRAIN_FRAMES], 0, 0, width, height);
  blendMode(BLEND);
}

function drawBackground() {
  const ctx = drawingContext;
  const g = ctx.createLinearGradient(0, 0, 0, height);
  g.addColorStop(0, BG_TOP);
  g.addColorStop(1, BG_BOTTOM);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);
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

function newBubble(y) {
  const d = random(0.3, 1);
  return {
    x: random(width),
    y,
    r: random(2, 8) * d,
    d,
    phase: random(TAU),
    vy: random(25, 60) * d,
  };
}

function drawBubbles(dt, t, pick) {
  for (const b of bubbles) {
    if (!pick(b)) continue;
    b.y -= b.vy * dt;
    if (b.y < -b.r * 2) Object.assign(b, newBubble(height + 10));
    const x = b.x + sin(t * 1.3 + b.phase) * 6 * b.d;
    noFill();
    stroke(200, 230, 255, 90 * b.d);
    strokeWeight(1);
    ellipse(x, b.y, b.r * 2);
    noStroke();
    fill(255, 255, 255, 140 * b.d);
    ellipse(x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.5);
  }
}

function drawLight(l, t) {
  const dx = sin(t * 0.45 + l.phase) * 10 * l.depth;
  const x = l.x + dx;
  const y = l.y;
  const s = l.size;
  const pulse = 0.55 + 0.45 * noise(t * 0.6 + l.phase * 10);

  stroke(255, 255, 255, 14 * l.depth + 6);
  strokeWeight(l.depth);
  noFill();
  bezier(l.x, 0, l.x, y * 0.4, x, y * 0.75, x, y);

  const ctx = drawingContext;
  blendMode(ADD);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, 1.6);
  glow(0, 0, s * 3.6, l.col, 0.6 * pulse * (0.4 + 0.6 * l.depth));
  glow(0, -s * 0.15, s * 1.2, color("#FFE870"), 0.8 * pulse);
  ctx.restore();
  blendMode(BLEND);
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
