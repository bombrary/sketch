const PAPER = "#E9E2D3";
const INK = "#3B3230";
const COUNT = 56;
const FPS = 10;
const SCENES = [["lantern", 14], ["score", 14], ["photogram", 14], ["fall", 12]];

let petals = [];
let paper;
let ink;
let inkBase;
let scene = "";
let sized = "";
let T = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  frameRate(FPS);
  strokeCap(ROUND);
  strokeJoin(ROUND);
  ink = color(INK);
  inkBase = ink;
  buildPaper();
  for (let i = 0; i < COUNT; i++) petals.push(born(random(-height * 0.2, height)));
}

function born(y) {
  const p = makePetal(y);
  p.s0 = p.s;
  return p;
}

function timeline(t) {
  const total = SCENES.reduce((a, s) => a + s[1], 0);
  let u = t % total;
  for (const [name, len] of SCENES) {
    if (u < len) return { name, u: u / len };
    u -= len;
  }
}

function env(u) {
  return min(1, u * 5) * min(1, (1 - u) * 5);
}

function draw() {
  image(paper, 0, 0, width, height);
  const dt = min(deltaTime, 200) * 0.001;
  T += dt;
  const tl = timeline(T);
  const key = tl.name + width + "x" + height;
  if (key !== sized) {
    sized = key;
    scene = tl.name;
    assign(scene);
  }
  const e = env(tl.u);
  if (scene === "lantern") glow(e);
  if (scene === "score") staff(e);
  if (scene === "photogram") darkroom(e);
  ink = scene === "photogram" ? lerpColor(inkBase, color("#F3EEE3"), e) : inkBase;
  petals.sort((a, b) => a.s - b.s);
  for (let i = 0; i < petals.length; i++) {
    const p = petals[i];
    if (p.tgt) gather(p, T, dt); else step(p, T, dt);
    if (scene === "photogram" && p.tgt) halo(p, e);
    drawPetal(p, T);
    if (!p.tgt && p.y > height + p.s * 3) petals[i] = born();
  }
  ink = inkBase;
}

function step(p, t, dt) {
  const n = noise(p.jit, t * 0.25);
  const sway = sin(t * p.flut + p.phase);
  p.y += p.s * (0.75 + 0.5 * n) * dt;
  p.x += (p.s * 1.6 * sway + p.s * p.drift + (noise(p.jit + 50, t * 0.1) - 0.5) * p.s * 2) * dt;
  p.ax = p.phase + p.rock * sway + 0.4 * sin(t * 0.37 + p.jit);
  p.ay += p.wy * dt;
  p.az += (p.wz + 0.3 * sway) * dt;
  p.s += (p.s0 - p.s) * min(1, 2 * dt);
}

function gather(p, t, dt) {
  const k = min(1, 2.2 * dt);
  const g = p.tgt;
  p.x += (g.x + sin(t * 1.1 + p.phase) * p.s0 * 0.05 - p.x) * k;
  p.y += (g.y + sin(t * 0.9 + p.jit) * p.s0 * 0.05 - p.y) * k;
  p.s += (p.s0 * g.k - p.s) * k;
  p.ax = turn(p.ax, g.ax + 0.08 * sin(t * 1.3 + p.phase), k);
  p.ay = turn(p.ay, g.ay, k);
  p.az = turn(p.az, g.az, k);
}

function turn(a, b, k) {
  let d = (b - a) % TAU;
  if (d > PI) d -= TAU;
  if (d < -PI) d += TAU;
  return a + d * k;
}

function assign(name) {
  for (const p of petals) p.tgt = null;
  if (name === "fall") return;
  const targets = name === "lantern" ? lanternTargets() : name === "score" ? scoreTargets() : photogramTargets();
  const free = petals.slice();
  for (const g of targets) {
    if (!free.length) break;
    let bi = 0;
    let bd = Infinity;
    for (let i = 0; i < free.length; i++) {
      const d = sq(free[i].x - g.x) + sq(free[i].y - g.y);
      if (d < bd) { bd = d; bi = i; }
    }
    free.splice(bi, 1)[0].tgt = g;
  }
}

function lanternTargets() {
  const L = min(width, height) * 0.64;
  const cx = width / 2;
  const cy = height * 0.5;
  const a = L * 0.3;
  const b = L * 0.36;
  const out = [];
  for (let i = 0; i < 34; i++) {
    const th = (i / 34) * TAU;
    const c = cos(th);
    const s = sin(th);
    const x = a * Math.sign(c) * pow(abs(c), 0.7);
    const y = b * Math.sign(s) * pow(abs(s), 0.7);
    out.push({ x: cx + x, y: cy + y, k: 0.34, ax: 0.1, ay: 0, az: atan2(b * c, -a * s) });
  }
  for (const sgn of [-1, 1]) {
    for (let i = 0; i < 5; i++) out.push({ x: cx + map(i, 0, 4, -a * 0.5, a * 0.5), y: cy + sgn * (b + L * 0.07), k: 0.3, ax: 0.1, ay: 0, az: 0 });
    for (let i = 0; i < 6; i++) out.push({ x: cx + map(i, 0, 5, -a * 0.78, a * 0.78), y: cy + sgn * b * 0.4, k: 0.3, ax: 1.1, ay: 0, az: 0 });
  }
  return out;
}

function scoreTargets() {
  const out = [];
  for (let j = 0; j < 2; j++) {
    const top = height * (0.17 + j * 0.42);
    let pitch = 4;
    for (let i = 0; i < 24; i++) {
      pitch = constrain(pitch + floor(noise(i * 0.7, j * 9 + 3) * 5) - 2, 0, 8);
      out.push({ x: width * (0.1 + i * 0.034), y: top + pitch * height * 0.0225, k: 0.26, ax: 0.15, ay: 0, az: noise(i, j) * 0.8 - 0.4 });
    }
  }
  return out;
}

function photogramTargets() {
  const cx = width / 2;
  const cy = height / 2;
  const R = min(width, height) * 0.31;
  const out = [];
  for (let i = 0; i < 30; i++) {
    const th = (i / 30) * TAU;
    out.push({ x: cx + R * cos(th), y: cy + R * sin(th), k: 0.4, ax: 0.1, ay: 0, az: th + HALF_PI + 0.5 });
  }
  for (let i = 0; i < 20; i++) {
    const th = noise(i * 3.1) * TAU * 2;
    const r = R * (0.15 + 0.6 * noise(i * 3.1 + 40));
    out.push({ x: cx + r * cos(th), y: cy + r * sin(th), k: 0.35, ax: 0.1, ay: 0, az: noise(i * 3.1 + 80) * TAU });
  }
  return out;
}

function glow(e) {
  const L = min(width, height) * 0.64;
  const ctx = drawingContext;
  const g = ctx.createRadialGradient(width / 2, height / 2, L * 0.05, width / 2, height / 2, L * 0.95);
  g.addColorStop(0, `rgba(255, 186, 92, ${0.6 * e})`);
  g.addColorStop(0.45, `rgba(255, 186, 92, ${0.22 * e})`);
  g.addColorStop(1, "rgba(255, 186, 92, 0)");
  ctx.save();
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

function staff(e) {
  const w = min(width, height) * 0.0025 + 1;
  for (let j = 0; j < 2; j++) {
    const top = height * (0.17 + j * 0.42);
    for (let i = 0; i < 5; i++) {
      const y = top + i * height * 0.045;
      const pts = [];
      for (let k = 0; k <= 30; k++) {
        const u = k / 30;
        pts.push([width * (0.07 + 0.86 * u), y + sin(u * 7 + i + j * 3) * height * 0.002, 0]);
      }
      crayon(pts, w, 120 * e, 500 + j * 10 + i, false);
    }
  }
}

function darkroom(e) {
  noStroke();
  fill(26, 24, 28, 238 * e);
  rect(0, 0, width, height);
}

function halo(p, e) {
  const ctx = drawingContext;
  const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.s * 1.5);
  g.addColorStop(0, `rgba(243, 238, 227, ${0.26 * e})`);
  g.addColorStop(1, "rgba(243, 238, 227, 0)");
  ctx.save();
  ctx.fillStyle = g;
  ctx.fillRect(p.x - p.s * 1.5, p.y - p.s * 1.5, p.s * 3, p.s * 3);
  ctx.restore();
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
