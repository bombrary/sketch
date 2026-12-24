const PROCESSES = [
  { name: "indigo",    dark: "#171436", light: "#ECE7FF" },
  { name: "verdigris", dark: "#0E2628", light: "#DFF0EA" },
  { name: "amber",     dark: "#2A1E08", light: "#FFF1D2" },
  { name: "slate",     dark: "#1A1E24", light: "#E9EDF1" },
];

const BULBS = ["#FF5240", "#FFA63A", "#FFE066", "#5CE070", "#4F8CFF", "#FF72D0", "#FFF2CC"];

let seed;
let mask;
let tint;
let halo;
let process;
let unit;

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
  buildHalo();
  develop(mask, halo, tint);
}

function layer(g) {
  if (!g || g.width !== width || g.height !== height) {
    g = createGraphics(width, height);
    g.pixelDensity(1);
  }
  return g;
}

function buildMask() {
  mask = layer(mask);
  tint = layer(tint);
  const g = mask;
  g.background(0);
  tint.background(0);
  unit = min(width, height);

  const sockets = [];
  const n = floor(random(3, 7));
  for (let i = 0; i < n; i++) strand(g, sockets);
  g.noStroke();
  g.fill(0);
  for (const s of sockets) {
    g.push();
    g.translate(s.x, s.y);
    g.rotate(s.a);
    g.rect(-s.r * 0.55, -s.r * 0.1, s.r * 1.1, s.r * 0.9);
    g.pop();
  }
}

function strand(g, sockets) {
  const x1 = random(-0.1, 0.6) * width;
  const x2 = x1 + random(0.45, 1.1) * width;
  const y1 = random(-0.05, 0.7) * height;
  const y2 = random(-0.05, 0.7) * height;
  const sag = (x2 - x1) * random(0.12, 0.38);
  const mini = random() < 0.4;
  const palette = random() < 0.35 ? [random(BULBS)] : BULBS;
  const r = unit * (mini ? random(0.005, 0.008) : random(0.011, 0.019));
  const gap = r * (mini ? random(5, 8) : random(7, 12));
  const lead = r * random(1.4, 3);

  const pts = [];
  for (let t = 0; t <= 1.0001; t += 0.01) {
    const x = lerp(x1, x2, t);
    const y = lerp(y1, y2, t) + sag * 4 * t * (1 - t) + (noise(x * 0.004, y1) - 0.5) * sag * 0.08;
    pts.push([x, y]);
  }
  wire(g, pts, unit * 0.0026, 190);

  let acc = gap * random(0.3, 1);
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
    const d = dist(ax, ay, bx, by);
    acc += d;
    while (acc >= gap) {
      acc -= gap;
      const k = 1 - acc / d;
      const px = lerp(ax, bx, k), py = lerp(ay, by, k);
      if (px < -r * 6 || px > width + r * 6 || py > height + r * 6) continue;
      const a = HALF_PI + (noise(px * 0.02, py * 0.02, 9) - 0.5) * 0.9;
      bulb(g, px, py, a, r, lead, sockets, palette);
    }
  }

  if (!mini && random() < 0.45) {
    const drops = floor(random(2, 6));
    for (let j = 0; j < drops; j++) {
      const p = pts[floor(random(10, pts.length - 10))];
      const len = unit * random(0.06, 0.24);
      const a = HALF_PI + random(-0.08, 0.08);
      const ex = p[0] + cos(a) * len, ey = p[1] + sin(a) * len;
      wire(g, [p, [ex, ey]], unit * 0.0022, 170);
      bulb(g, ex, ey, a + random(-0.2, 0.2), r * random(0.9, 1.3), lead * 0.6, sockets, palette);
      if (len > unit * 0.14 && random() < 0.5) {
        bulb(g, lerp(p[0], ex, 0.5), lerp(p[1], ey, 0.5), a + random(-0.5, 0.5), r * 0.8, lead * 0.6, sockets, palette);
      }
    }
  }
}

function wire(g, pts, w, alpha) {
  g.noFill();
  g.stroke(255, alpha);
  g.strokeWeight(w);
  g.beginShape();
  for (const p of pts) g.vertex(p[0], p[1]);
  g.endShape();
}

function bulb(g, x, y, a, r, lead, sockets, palette) {
  const lit = random() > 0.12;
  const col = color(random(palette));
  const bx = x + cos(a) * lead, by = y + sin(a) * lead;
  g.stroke(255, 170);
  g.strokeWeight(unit * 0.0018);
  g.line(x, y, bx, by);

  const cx = bx + cos(a) * r * 1.5, cy = by + sin(a) * r * 1.5;
  const R = r * random(3.2, 5.2) * (random() < 0.15 ? 1.7 : 1);
  const jit = [];
  for (let i = 0; i < 16; i++) jit.push([random(-1, 1) * r * 0.12, random(-1, 1) * r * 0.12]);
  lamp(g, color(255), cx, cy, bx, by, a, r, R, lit, jit);
  lamp(tint, col, cx, cy, bx, by, a, r, R, lit, jit);

  sockets.push({ x: bx, y: by, a: a - HALF_PI, r });
}

function lamp(g, col, cx, cy, bx, by, a, r, R, lit, jit) {
  const cr = red(col), cg = green(col), cb = blue(col);
  if (lit) {
    g.noStroke();
    for (let i = 0; i < 16; i++) {
      const t = i / 15;
      const rr = lerp(R, r * 1.3, t);
      g.fill(cr, cg, cb, 5 + 36 * pow(t, 1.7));
      g.circle(cx + jit[i][0], cy + jit[i][1], rr * 2);
    }
  }

  g.push();
  g.translate(bx, by);
  g.rotate(a - HALF_PI);
  g.noStroke();
  g.fill(cr, cg, cb, lit ? 255 : 70);
  g.ellipse(0, r * 1.5, r * 2, r * 2.7);
  if (!lit) {
    g.noFill();
    g.stroke(cr, cg, cb, 140);
    g.strokeWeight(unit * 0.0016);
    g.ellipse(0, r * 1.5, r * 2, r * 2.7);
  }
  g.pop();
}

function buildHalo() {
  halo = layer(halo);
  halo.image(mask, 0, 0);
  halo.filter(BLUR, max(4, min(width, height) * 0.012));
}

function develop(m, h, t) {
  m.loadPixels();
  h.loadPixels();
  t.loadPixels();
  loadPixels();
  const dark = color(process.dark), light = color(process.light);
  const dr = red(dark),  dg = green(dark),  db = blue(dark);
  const lr = red(light), lg = green(light), lb = blue(light);
  const cx = width / 2, cy = height / 2;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      let v = m.pixels[i] / 255;
      const glow = h.pixels[i] / 255;

      if (v > 0) {
        const fiber = noise(x * 0.012, y * 0.012, 7);
        const speck = noise(x * 0.22, y * 0.22, 3);
        v *= 0.8 + 0.1 * fiber + 0.24 * (speck - 0.5) + 0.14 * (random() - 0.5);
        if (random() < 0.012) v *= 0.5;

        const dx = (x - cx) / (width * 0.5), dy = (y - cy) / (height * 0.5);
        v *= lerp(0.74, 1, constrain(sqrt(dx * dx + dy * dy) / 0.85, 0, 1));
      }

      let e = v + glow * 0.2 * (1 - v);
      e += 0.035 * noise(x * 0.05, y * 0.05, 5) + 0.02 * (random() - 0.5);
      if (random() < 0.0018) e = max(e, 0.35);
      e = constrain(e, 0, 1);

      const tr = t.pixels[i], tg = t.pixels[i + 1], tb = t.pixels[i + 2];
      const tm = max(tr, tg, tb);
      const s = tm > 0 ? min(1, tm / 255 * 1.6) * 0.85 : 0;
      const kr = tm > 0 ? tr / tm * 255 : lr, kg = tm > 0 ? tg / tm * 255 : lg, kb = tm > 0 ? tb / tm * 255 : lb;

      pixels[i]     = lerp(dr, lerp(lr, kr, s), e);
      pixels[i + 1] = lerp(dg, lerp(lg, kg, s), e);
      pixels[i + 2] = lerp(db, lerp(lb, kb, s), e);
      pixels[i + 3] = 255;
    }
  }
  updatePixels();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  redraw();
}
