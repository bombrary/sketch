const PAPER = "#D6DCE2";
const INK = "#2B3550";
const COUNT = 26;
const FPS = 10;
const SHORE = 0.62;

let petals = [];
let ripples = [];
let paper;
let ink;
let inkFull;
let inkMirror;
let T = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  frameRate(FPS);
  strokeCap(ROUND);
  strokeJoin(ROUND);
  inkFull = color(INK);
  inkMirror = lerpColor(color(PAPER), color(INK), 0.42);
  ink = inkFull;
  buildPaper();
  for (let i = 0; i < COUNT; i++) petals.push(born(random(-height * 0.2, height * SHORE)));
}

function born(y) {
  const p = makePetal(y);
  p.land = height * random(SHORE + 0.03, 0.97);
  p.afloat = 0;
  p.cur = random(0.12, 0.3);
  p.life = random(10, 22);
  return p;
}

function draw() {
  image(paper, 0, 0, width, height);
  const dt = min(deltaTime, 200) * 0.001;
  T += dt;
  reflections(T);
  waterLines(T);
  for (let i = ripples.length - 1; i >= 0; i--) {
    if (!ripple(ripples[i], T)) ripples.splice(i, 1);
  }
  petals.sort((a, b) => a.s - b.s);
  for (let i = 0; i < petals.length; i++) {
    const p = petals[i];
    step(p, T, dt);
    drawPetal(p, T);
    if (p.x > width + p.s * 2 || p.y > height + p.s * 3 || p.s < 2) petals[i] = born();
  }
}

function step(p, t, dt) {
  if (!p.afloat) {
    const n = noise(p.jit, t * 0.25);
    const sway = sin(t * p.flut + p.phase);
    p.y += p.s * (0.75 + 0.5 * n) * dt;
    p.x += (p.s * 1.6 * sway + p.s * p.drift + (noise(p.jit + 50, t * 0.1) - 0.5) * p.s * 2) * dt;
    p.ax = p.phase + p.rock * sway + 0.4 * sin(t * 0.37 + p.jit);
    p.ay += p.wy * dt;
    p.az += (p.wz + 0.3 * sway) * dt;
    if (p.y >= p.land) {
      p.afloat = t;
      p.y = p.land;
      ripples.push({ x: p.x, y: p.y, s: p.s, t0: t, jit: p.jit + 31 });
      ripples.push({ x: p.x, y: p.y, s: p.s * 0.7, t0: t + 0.4, jit: p.jit + 57 });
    }
    return;
  }
  const flat = HALF_PI - 0.32 + 0.08 * sin(t * 1.3 + p.phase);
  p.ax = lerp(p.ax, flat, 0.18);
  p.az = lerp(p.az, 0.06 * sin(t * 0.9 + p.jit), 0.18);
  p.ay += 0.5 * dt * (noise(p.jit, t * 0.2) - 0.35);
  p.x += p.s * (p.cur + 0.12 * sin(t * 0.5 + p.phase)) * dt;
  p.y = p.land + p.s * 0.03 * sin(t * 1.7 + p.phase);
  if (t - p.afloat > p.life) p.s *= 1 - 1.4 * dt;
}

function reflections(t) {
  const shore = height * SHORE;
  drawingContext.save();
  drawingContext.beginPath();
  drawingContext.rect(0, shore, width, height - shore);
  drawingContext.clip();
  ink = inkMirror;
  for (const p of petals) {
    push();
    if (p.afloat) {
      translate(p.x, p.y + p.s * 0.05);
      scale(1, -0.6);
      translate(-p.x, -p.y);
    } else {
      translate(0, 2 * shore);
      scale(1, -0.9);
    }
    drawPetal(p, t);
    pop();
  }
  ink = inkFull;
  drawingContext.restore();
  const band = max(3, round(height * 0.006));
  for (let y = shore; y < height; y += band) {
    const depth = (y - shore) / (height - shore);
    const dx = sin(y * 0.045 + t * 1.5) * band * (0.4 + 1.6 * depth);
    copy(0, y, width, band, round(dx), y, width, band);
  }
}

function ripple(r, t) {
  const age = t - r.t0;
  if (age < 0) return true;
  if (age > 1.8) return false;
  const rad = r.s * (0.5 + 1.5 * age);
  const w = min(width, height) * 0.003 + 1;
  const pts = [];
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * TAU;
    pts.push([r.x + rad * cos(a), r.y + rad * 0.28 * sin(a), 0]);
  }
  crayon(pts, w, 110 * (1 - age / 1.8), r.jit, true);
  return true;
}

function waterLines(t) {
  const w = min(width, height) * 0.0035 + 1;
  const shore = [];
  for (let i = 0; i <= 40; i++) {
    const u = i / 40;
    shore.push([u * width, height * SHORE + sin(u * 9 + t * 0.3) * height * 0.004, 0]);
  }
  crayon(shore, w, 60, 900, false);
  for (let k = 0; k < 10; k++) {
    const r = noise(k * 17.3);
    const y = height * (SHORE + 0.05 + 0.3 * ((k + r) / 10));
    const len = width * (0.04 + 0.08 * noise(k * 17.3 + 4));
    const x = ((noise(k * 17.3 + 8) * width * 1.2 + t * width * 0.015 * (0.5 + r)) % (width * 1.2)) - width * 0.1;
    const pts = [];
    for (let i = 0; i <= 8; i++) pts.push([x + len * (i / 8), y + sin(i * 0.9 + k) * len * 0.015, 0]);
    crayon(pts, w, 42, 950 + k * 7, false);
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
