const BG = "#0A0B1F";
const GLOW = ["#FF3B3B", "#FF3B3B", "#FFFFFF", "#FFFFFF", "#FFD23F", "#2ED3B7", "#4C8DFF", "#C96BFF", "#FF5FA2"];
const ROPES = 13;
const GAP = 64;
const GRAIN_FRAMES = 3;
const GRAIN = 26;

let seed;
let hub;
let ropes = [];
let lanterns = [];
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
  hub = { x: width * random(0.42, 0.58), y: height * random(0.06, 0.12) };
  ropes = [];
  lanterns = [];
  for (let i = 0; i < ROPES; i++) {
    const a = map(i, 0, ROPES - 1, radians(12), radians(168)) + random(-0.03, 0.03);
    const end = rayToEdge(hub, cos(a), sin(a), 40);
    const len = dist(hub.x, hub.y, end.x, end.y);
    const ctrl = { x: (hub.x + end.x) / 2, y: (hub.y + end.y) / 2 + len * 0.14 };
    const rope = { end, ctrl, phase: random(TAU) };
    ropes.push(rope);
    let u = random(0.05, 0.1);
    while (u < 0.98) {
      const depth = lerp(0.35, 1.0, u);
      lanterns.push({
        rope,
        u,
        depth,
        size: random(20, 30) * depth,
        col: color(random(GLOW)),
        phase: random(TAU),
      });
      u += (GAP * depth) / len;
    }
  }
  lanterns.sort((p, q) => p.depth - q.depth);
}

function rayToEdge(o, dx, dy, m) {
  let t = (height + m - o.y) / dy;
  if (dx > 0) t = min(t, (width + m - o.x) / dx);
  if (dx < 0) t = min(t, (-m - o.x) / dx);
  return { x: o.x + dx * t, y: o.y + dy * t };
}

function ropePoint(rope, u, t) {
  const v = 1 - u;
  const x = v * v * hub.x + 2 * v * u * rope.ctrl.x + u * u * rope.end.x;
  const y = v * v * hub.y + 2 * v * u * rope.ctrl.y + u * u * rope.end.y;
  return { x: x + sin(t * 0.6 + rope.phase + u * 2.5) * 9 * u, y };
}

function draw() {
  background(BG);
  const t = millis() * 0.001;
  blendMode(ADD);
  glow(width / 2, height * 1.05, width * 0.7, color("#6A4BFF"), 0.22);
  blendMode(BLEND);
  for (const rope of ropes) drawRope(rope, t);
  noStroke();
  fill(30, 22, 40);
  ellipse(hub.x, hub.y, 10);
  for (const l of lanterns) drawLantern(l, t);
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

function drawRope(rope, t) {
  noFill();
  let prev = ropePoint(rope, 0, t);
  for (let i = 1; i <= 24; i++) {
    const u = i / 24;
    const p = ropePoint(rope, u, t);
    stroke(255, 255, 255, 10 + 20 * u);
    strokeWeight(0.6 + 0.9 * u);
    line(prev.x, prev.y, p.x, p.y);
    prev = p;
  }
}

function drawLantern(l, t) {
  const p = ropePoint(l.rope, l.u, t);
  const s = l.size;
  const x = p.x + sin(t * 0.9 + l.phase) * 3 * l.depth;
  const y = p.y + s * 0.95;
  const flicker = 0.75 + 0.25 * noise(t * 1.5 + l.phase * 10);
  const far = 1 - l.depth;

  blendMode(ADD);
  glow(x, y, s * 2.8, l.col, 0.8 * flicker * (0.4 + 0.6 * l.depth));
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
  line(0, -s * 0.65 - 3, 0, -s * 0.95);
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
