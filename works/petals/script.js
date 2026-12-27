const PAPER = "#E7DCC5";
const INK = "#4A2C19";
const COUNT = 22;
const FPS = 10;

let petals = [];
let paper;
let ink;

function setup() {
  createCanvas(windowWidth, windowHeight);
  frameRate(FPS);
  strokeCap(ROUND);
  strokeJoin(ROUND);
  ink = color(INK);
  buildPaper();
  for (let i = 0; i < COUNT; i++) petals.push(makePetal(random(-height * 0.2, height)));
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

function draw() {
  image(paper, 0, 0, width, height);
  const t = millis() * 0.001;
  const dt = min(deltaTime, 200) * 0.001;
  petals.sort((a, b) => a.s - b.s);
  for (let i = 0; i < petals.length; i++) {
    const p = petals[i];
    step(p, t, dt);
    drawPetal(p, t);
    if (p.y > height + p.s * 3) petals[i] = makePetal();
  }
}

function step(p, t, dt) {
  const n = noise(p.jit, t * 0.25);
  const sway = sin(t * p.flut + p.phase);
  p.y += p.s * (0.75 + 0.5 * n) * dt;
  p.x += (p.s * 1.6 * sway + p.s * p.drift + (noise(p.jit + 50, t * 0.1) - 0.5) * p.s * 2) * dt;
  p.ax = p.phase + p.rock * sway + 0.4 * sin(t * 0.37 + p.jit);
  p.ay += p.wy * dt;
  p.az += (p.wz + 0.3 * sway) * dt;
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
