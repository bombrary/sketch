const PAPER = "#1B1C22";
const INK = "#EFE9DA";
const COUNT = 36;
const FPS = 10;

let petals = [];
let paper;
let ink;
let bright;
let dim;
let moon;
let T = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  frameRate(FPS);
  strokeCap(ROUND);
  strokeJoin(ROUND);
  ink = color(INK);
  bright = color(INK);
  dim = lerpColor(color(PAPER), color(INK), 0.2);
  buildPaper();
  for (let i = 0; i < COUNT; i++) petals.push(makePetal(random(-height * 0.2, height)));
}

function draw() {
  image(paper, 0, 0, width, height);
  const dt = min(deltaTime, 200) * 0.001;
  T += dt;
  moon = { x: width * 0.8, y: height * 0.2, r: min(width, height) * 0.065 };
  ink = bright;
  drawMoon();
  petals.sort((a, b) => a.s - b.s);
  for (let i = 0; i < petals.length; i++) {
    const p = petals[i];
    step(p, T, dt);
    ink = shade(p);
    drawPetal(p, T);
    if (p.y > height + p.s * 3 || p.x < -p.s * 4 || p.x > width + p.s * 4) petals[i] = makePetal();
  }
  ink = bright;
}

function step(p, t, dt) {
  const n = noise(p.jit, t * 0.25);
  const sway = sin(t * p.flut + p.phase);
  p.y += p.s * (0.55 + 0.35 * n) * dt;
  p.x += (p.s * 1.2 * sway + p.s * p.drift * 0.7 + (noise(p.jit + 50, t * 0.1) - 0.5) * p.s * 1.5) * dt;
  p.ax = p.phase + p.rock * sway + 0.4 * sin(t * 0.37 + p.jit);
  p.ay += p.wy * 0.8 * dt;
  p.az += (p.wz + 0.3 * sway) * 0.8 * dt;
}

function shade(p) {
  const n = rotate3(0, 0, 1, p.ax, p.ay, p.az);
  const dx = moon.x - p.x, dy = moon.y - p.y;
  const d = sqrt(dx * dx + dy * dy) + 1;
  const lz = 0.9;
  const m = sqrt(1 + lz * lz);
  const f = abs(n[0] * (dx / d) + n[1] * (dy / d) + n[2] * lz) / m;
  const near = 1 - constrain(d / (max(width, height) * 0.95), 0, 1);
  const light = 0.08 + 0.92 * pow(f, 0.6) * (0.25 + 0.75 * near);
  return lerpColor(dim, bright, light);
}

function drawMoon() {
  const w = min(width, height) * 0.004 + 1;
  for (let k = 0; k < 3; k++) {
    const rad = moon.r * [1, 1.6, 2.3][k];
    const pts = [];
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * TAU;
      pts.push([moon.x + rad * cos(a), moon.y + rad * sin(a), 0]);
    }
    crayon(pts, w * [1, 0.7, 0.6][k], [200, 45, 25][k], 700 + k * 11, true);
  }
}

function makePetal(y) {
  const s = min(width, height) * random(0.06, 0.11);
  return {
    x: random(-s, width + s),
    y: y === undefined ? -s * 2.5 - random(height) : y,
    s,
    ax: random(TAU), ay: random(TAU), az: random(TAU),
    wy: random(-0.7, 0.7), wz: random(-0.5, 0.5),
    rock: random(0.5, 1.1),
    cup: random(0.3, 0.65),
    bend: random(-0.35, 0.35),
    twist: random(-0.22, 0.22),
    notch: random(0.06, 0.22),
    flut: random(1.0, 2.0),
    phase: random(TAU),
    jit: random(1000),
    drift: random(-0.5, 0.7),
  };
}

function surface(p, u, v) {
  const dip = p.notch * pow(max(0, u), 6) * exp(-sq(v / 0.2));
  const w = 0.72 * (1 + 0.32 * u);
  const x = (u - dip) * 1.05;
  const y = Math.sign(v) * pow(abs(v), 0.62) * w;
  const z = p.cup * v * v * (1.1 - 0.4 * u) + p.bend * u * u + p.twist * u * v;
  return rotate3(x * p.s, y * p.s, z * p.s, p.ax, p.ay, p.az);
}

function rotate3(x, y, z, ax, ay, az) {
  let cy = cos(ax), sy = sin(ax);
  let y1 = y * cy - z * sy, z1 = y * sy + z * cy;
  cy = cos(ay); sy = sin(ay);
  let x2 = x * cy + z1 * sy, z2 = -x * sy + z1 * cy;
  cy = cos(az); sy = sin(az);
  return [x2 * cy - y1 * sy, x2 * sy + y1 * cy, z2];
}

function drawPetal(p, t) {
  const depth = map(p.s, min(width, height) * 0.06, min(width, height) * 0.11, 0.6, 1);
  const w = p.s * 0.065 * depth + 1.2;
  push();
  translate(p.x, p.y);
  const outline = [];
  for (let i = 0; i < 56; i++) {
    const a = (i / 56) * TAU;
    outline.push(surface(p, cos(a), sin(a)));
  }
  crayon(outline, w, 230 * depth, p.jit, true);
  const mid = [];
  for (let i = 0; i <= 14; i++) {
    const u = lerp(-0.95, 0.75, i / 14);
    mid.push(surface(p, u, 0.03 * sin(u * 3)));
  }
  crayon(mid, w * 0.7, 150 * depth, p.jit + 7, false);
  pop();
}

function crayon(pts, w, alpha, jit, closed) {
  const n = pts.length;
  const segs = closed ? n : n - 1;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < segs; i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      const k = i * 0.35 + jit + pass * 19;
      const f = frameCount * 7.3;
      const g = noise(k, pass * 3.1 + f);
      if (g < 0.18) continue;
      const ox = (noise(k + 1, pass + f) - 0.5) * w * 1.6;
      const oy = (noise(k + 2, pass + f) - 0.5) * w * 1.6;
      strokeWeight(w * (0.7 + 0.8 * g));
      stroke(red(ink), green(ink), blue(ink), alpha * (0.5 + 0.7 * g));
      line(a[0] + ox, a[1] + oy, b[0] + ox, b[1] + oy);
    }
  }
}

function buildPaper() {
  paper = createGraphics(width, height);
  paper.pixelDensity(1);
  paper.background(PAPER);
  paper.loadPixels();
  for (let i = 0; i < paper.pixels.length; i += 4) {
    const d = (random() - 0.5) * 18;
    paper.pixels[i] += d;
    paper.pixels[i + 1] += d;
    paper.pixels[i + 2] += d * 0.8;
  }
  paper.updatePixels();
  paper.noStroke();
  for (let i = 0; i < width * height * 0.0008; i++) {
    paper.fill(90, 60, 40, random(10, 30));
    paper.circle(random(width), random(height), random(0.6, 1.8));
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  buildPaper();
}
