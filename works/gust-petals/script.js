const PAPER = "#D9DDD6";
const INK = "#33383A";
const COUNT = 30;
const FPS = 10;
const PERIOD = 9;

let petals = [];
let paper;
let ink;
let T = 0;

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

function blownIn() {
  const p = makePetal(random(height * 0.1, height * 0.95));
  p.x = -p.s * random(1.5, 5);
  return p;
}

function draw() {
  image(paper, 0, 0, width, height);
  const dt = min(deltaTime, 200) * 0.001;
  T += dt;
  const g = gust(T);
  windLines(T, g);
  petals.sort((a, b) => a.s - b.s);
  for (let i = 0; i < petals.length; i++) {
    const p = petals[i];
    step(p, T, dt, g);
    drawPetal(p, T);
    if (p.y > height + p.s * 3 || p.x > width + p.s * 4 || p.y < -p.s * 6) {
      petals[i] = g > 0.2 ? blownIn() : makePetal();
    }
  }
}

function gust(t) {
  const k = floor(t / PERIOD);
  const u = (t - k * PERIOD) / PERIOD;
  const start = 0.1 + 0.3 * noise(k * 7.1);
  const len = 0.25 + 0.2 * noise(k * 7.1 + 3);
  const v = (u - start) / len;
  if (v <= 0 || v >= 1) return 0;
  const strength = 0.6 + 0.4 * noise(k * 7.1 + 9);
  return pow(sin(PI * v), 0.8) * strength;
}

function step(p, t, dt, g) {
  const n = noise(p.jit, t * 0.25);
  const sway = sin(t * p.flut + p.phase);
  const w = g * (0.7 + 0.6 * noise(p.jit + 300, t * 0.6)) * (0.7 + 0.5 * (1 - p.y / height));
  p.y += p.s * ((0.75 + 0.5 * n) * (1 - 0.8 * w) - 4 * w) * dt;
  p.x += (p.s * 1.6 * sway + p.s * p.drift + (noise(p.jit + 50, t * 0.1) - 0.5) * p.s * 2 + p.s * 9 * w) * dt;
  p.ax = p.phase + p.rock * sway + 0.4 * sin(t * 0.37 + p.jit) + 1.2 * w * sin(t * 6 + p.jit);
  p.ay += (p.wy + 3.5 * w) * dt;
  p.az += (p.wz + 0.3 * sway + 2.5 * w) * dt;
}

function windLines(t, g) {
  if (g < 0.15) return;
  const k0 = floor(t / PERIOD);
  const w = min(width, height) * 0.0035 + 1;
  for (let k = 0; k < 7; k++) {
    const r = noise(k * 31.7, k0 * 3.3);
    const y0 = height * (0.08 + 0.84 * (k + r) / 7);
    const len = width * (0.14 + 0.32 * noise(k * 31.7 + 9, k0));
    const x0 = width * (-0.4 + 1.1 * noise(k * 31.7 + 5, k0)) + (t % PERIOD) * width * (0.07 + 0.05 * r);
    const amp = len * (0.03 + 0.05 * noise(k * 31.7 + 13, k0));
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const u = i / 24;
      pts.push([x0 + len * u, y0 - len * 0.1 * u + sin(u * PI * 1.4 + k) * amp, 0]);
    }
    crayon(pts, w, 60 * g, k * 13 + 400, false);
  }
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
