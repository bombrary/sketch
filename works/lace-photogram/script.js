const PROCESSES = [
  { name: "salted paper", paper: "#F3E8D2", ink: "#6E3B22" },
  { name: "albumen",      paper: "#F4EACF", ink: "#4F2C3D" },
  { name: "kallitype",    paper: "#EEE4D1", ink: "#3F2C1F" },
  { name: "gum",          paper: "#F6ECE4", ink: "#9C4A4A" },
];

const ATOMS = [
  ["drop", 3], ["loop", 3], ["ray", 2], ["arc", 2], ["chord", 1.5],
  ["lattice", 1.5], ["cloth", 1.5], ["picot", 1], ["empty", 1],
];
const SMALL_ATOMS = [["ray", 2], ["arc", 2], ["empty", 1], ["cloth", 1], ["picot", 1]];
const SPLIT_P = [0.9, 0.65, 0.3];

let seed;
let mask;
let process;
let lw;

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
  develop(mask);
}

function buildMask() {
  if (!mask || mask.width !== width || mask.height !== height) {
    mask = createGraphics(width, height);
    mask.pixelDensity(1);
  }
  const g = mask;
  g.background(0);
  g.noFill();
  g.strokeCap(ROUND);

  const unit = min(width, height);
  lw = unit * 0.0024;

  const R = unit * random(0.42, 0.62);
  doily(g, width * random(0.32, 0.68), height * random(0.32, 0.68), R);

  const extra = floor(random(1, 3));
  for (let i = 0; i < extra; i++) {
    const r = unit * random(0.22, 0.4);
    const side = floor(random(4));
    const t = random(0.15, 0.85);
    const x = side === 1 ? width + r * 0.15 : side === 3 ? -r * 0.15 : width * t;
    const y = side === 0 ? -r * 0.15 : side === 2 ? height + r * 0.15 : height * t;
    doily(g, x, y, r);
  }
}

function thread(g, alpha, weight, cloth) {
  g.stroke(255, alpha);
  g.strokeWeight(lw * weight);
  if (cloth) g.fill(255, cloth); else g.noFill();
}

function pt(cx, cy, r, a) {
  const x = cx + cos(a) * r, y = cy + sin(a) * r;
  const j = lw * 1.2;
  return [x + (noise(x * 0.05, y * 0.05) - 0.5) * j, y + (noise(x * 0.05 + 9, y * 0.05) - 0.5) * j];
}

function ringLine(g, cx, cy, r, a0, a1, steps) {
  g.beginShape();
  for (let i = 0; i <= steps; i++) g.vertex(...pt(cx, cy, r, lerp(a0, a1, i / steps)));
  g.endShape();
}

function doily(g, cx, cy, R) {
  const rings = floor(random(4, 7));
  const r0 = R * random(0.07, 0.12);
  thread(g, 200, 1.4, 70);
  ringLine(g, cx, cy, r0 * 0.18, 0, TWO_PI, 24);
  ring(g, cx, cy, r0 * 0.2, r0, floor(random(6, 10)), random(TWO_PI));

  let r = r0;
  for (let i = 0; i < rings; i++) {
    const last = i === rings - 1;
    const w = (R - r0) / rings * (last ? random(0.55, 1.2) : random(0.8, 1.1));
    const m = max(8, floor(TWO_PI * (r + w / 2) / (R * random(0.06, 0.11))));
    if (last) scallops(g, cx, cy, r, r + w, m, random(TWO_PI));
    else {
      ring(g, cx, cy, r, r + w, m, random(TWO_PI));
      thread(g, 150, 0.9);
      ringLine(g, cx, cy, r + w, 0, TWO_PI, 96);
    }
    r += w;
  }
}

function ring(g, cx, cy, r1, r2, m, rot) {
  const d = TWO_PI / m;
  const sym = random() < 0.7;
  const cell = grow(r2 - r1, (r1 + r2) / 2 * d * (sym ? 0.5 : 1), 0);
  for (let j = 0; j < m; j++) {
    const a = rot + d * j;
    if (sym) {
      render(g, cell, cx, cy, r1, r2, a - d / 2, a);
      render(g, cell, cx, cy, r1, r2, a + d / 2, a);
    } else {
      render(g, cell, cx, cy, r1, r2, a - d / 2, a + d / 2);
    }
  }
}

function grow(lr, lv, depth) {
  const tiny = min(lr, lv) < lw * 7;
  if (!tiny && depth < SPLIT_P.length && random() < SPLIT_P[depth]) {
    const axis = random() < lr / (lr + lv) ? "u" : "v";
    const cuts = [0];
    if (random() < 0.7) cuts.push(random() < 0.5 ? 0.5 : random(0.3, 0.7));
    else { const t = random(0.25, 0.4); cuts.push(t, 1 - t); }
    cuts.push(1);
    const kids = [];
    for (let i = 0; i + 1 < cuts.length; i++) {
      const f = cuts[i + 1] - cuts[i];
      kids.push(axis === "u" ? grow(lr * f, lv, depth + 1) : grow(lr, lv * f, depth + 1));
    }
    return { axis, cuts, kids };
  }
  return { atom: pick(tiny ? SMALL_ATOMS : ATOMS), k: random() };
}

function pick(table) {
  let total = 0;
  for (const [, w] of table) total += w;
  let x = random(total);
  for (const [name, w] of table) {
    x -= w;
    if (x <= 0) return name;
  }
  return table[table.length - 1][0];
}

function render(g, node, cx, cy, r1, r2, a0, a1) {
  if (!node.kids) return atom(g, node, cx, cy, r1, r2, a0, a1);
  for (let i = 0; i < node.kids.length; i++) {
    const t0 = node.cuts[i], t1 = node.cuts[i + 1];
    if (node.axis === "u") render(g, node.kids[i], cx, cy, lerp(r1, r2, t0), lerp(r1, r2, t1), a0, a1);
    else render(g, node.kids[i], cx, cy, r1, r2, lerp(a0, a1, t0), lerp(a0, a1, t1));
  }
}

function atom(g, node, cx, cy, r1, r2, a0, a1) {
  const rm = (r1 + r2) / 2, am = (a0 + a1) / 2;
  const dr = r2 - r1, da = rm * abs(a1 - a0), k = node.k;
  switch (node.atom) {
    case "ray":
      thread(g, 170, 1.1);
      g.line(...pt(cx, cy, r1, am), ...pt(cx, cy, r2, am));
      break;
    case "arc":
      thread(g, 160, 1.0);
      ringLine(g, cx, cy, k < 0.5 ? rm : lerp(r1, r2, k), a0, a1, 6);
      break;
    case "chord":
      thread(g, 110, 0.8);
      g.line(...pt(cx, cy, r1, a0), ...pt(cx, cy, r2, a1));
      if (k < 0.5) g.line(...pt(cx, cy, r1, a1), ...pt(cx, cy, r2, a0));
      break;
    case "loop": {
      const [x, y] = pt(cx, cy, rm, am);
      const dia = min(dr, da) * 0.78;
      thread(g, 190, 1.2, 30);
      g.ellipse(x, y, dia, dia);
      if (k < 0.5) { thread(g, 230, 2.2); g.point(x, y); }
      break;
    }
    case "drop":
      petal(g, cx, cy, r1, r2, am, abs(a1 - a0) * 0.85);
      break;
    case "cloth":
      g.noStroke();
      g.fill(255, 40);
      g.beginShape();
      for (let s = 0; s <= 4; s++) g.vertex(...pt(cx, cy, r1, lerp(a0, a1, s / 4)));
      for (let s = 4; s >= 0; s--) g.vertex(...pt(cx, cy, r2, lerp(a0, a1, s / 4)));
      g.endShape(CLOSE);
      thread(g, 60, 0.7);
      for (let s = 1; s <= 3; s++) g.line(...pt(cx, cy, r1, lerp(a0, a1, s / 4)), ...pt(cx, cy, r2, lerp(a0, a1, s / 4)));
      break;
    case "lattice": {
      const n = 2 + floor(k * 2);
      thread(g, 90, 0.7);
      for (let s = 0; s < n; s++) {
        const b0 = lerp(a0, a1, s / n), b1 = lerp(a0, a1, (s + 1) / n);
        g.line(...pt(cx, cy, r1, b0), ...pt(cx, cy, r2, b1));
        g.line(...pt(cx, cy, r1, b1), ...pt(cx, cy, r2, b0));
      }
      break;
    }
    case "picot": {
      const n = 1 + floor(k * 3);
      thread(g, 200, 1.1);
      for (let s = 0; s < n; s++) {
        const [x, y] = pt(cx, cy, r2 - lw * 1.8, lerp(a0, a1, (s + 0.5) / n));
        g.ellipse(x, y, lw * 3.2, lw * 3.2);
      }
      break;
    }
  }
}

function petal(g, cx, cy, r1, r2, a, span) {
  const base = pt(cx, cy, r1, a), tip = pt(cx, cy, r2, a);
  const rm = lerp(r1, r2, 0.45);
  const l = pt(cx, cy, rm, a - span / 2), rr = pt(cx, cy, rm, a + span / 2);
  thread(g, 190, 1.4, 48);
  g.beginShape();
  g.vertex(...base);
  g.bezierVertex(l[0], l[1], l[0], l[1], ...tip);
  g.bezierVertex(rr[0], rr[1], rr[0], rr[1], ...base);
  g.endShape();
  thread(g, 70, 0.7);
  for (let s = 1; s <= 4; s++) {
    const t = s / 5;
    g.line(lerp(base[0], l[0], t), lerp(base[1], l[1], t), lerp(tip[0], l[0], 1 - t), lerp(tip[1], l[1], 1 - t));
    g.line(lerp(base[0], rr[0], t), lerp(base[1], rr[1], t), lerp(tip[0], rr[0], 1 - t), lerp(tip[1], rr[1], 1 - t));
  }
  thread(g, 120, 0.8);
  g.line(...base, ...tip);
}

function scallops(g, cx, cy, r1, r2, m, rot) {
  const d = TWO_PI / m, w = r2 - r1;
  const point = random(), rays = floor(random(3, 8)), picots = floor(random(1, 5));
  for (let j = 0; j < m; j++) {
    const a = rot + d * j;
    const c = pt(cx, cy, r1 + w * 0.15, a);
    const rs = w * 0.85;
    const edge = (p) => rs * (1 + point * 0.45 * pow(cos(p - a), 4));
    thread(g, 210, 1.5, 32);
    g.beginShape();
    for (let s = 0; s <= 14; s++) {
      const p = a - HALF_PI + PI * s / 14;
      g.vertex(c[0] + cos(p) * edge(p), c[1] + sin(p) * edge(p));
    }
    g.endShape();
    thread(g, 110, 0.8);
    for (let s = 1; s < rays; s++) {
      const p = a - HALF_PI + PI * s / rays;
      g.line(c[0], c[1], c[0] + cos(p) * edge(p), c[1] + sin(p) * edge(p));
    }
    thread(g, 200, 1.1);
    for (let s = 1; s <= picots; s++) {
      const p = a - HALF_PI + PI * s / (picots + 1);
      const e = edge(p) + lw * 2.2;
      g.ellipse(c[0] + cos(p) * e, c[1] + sin(p) * e, lw * 3.2, lw * 3.2);
    }
  }
}

function develop(g) {
  g.loadPixels();
  loadPixels();
  const paper = color(process.paper), ink = color(process.ink);
  const pr = red(paper), pg = green(paper), pb = blue(paper);
  const ir = red(ink),   ig = green(ink),   ib = blue(ink);
  const cx = width / 2, cy = height / 2;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      let v = g.pixels[i] / 255;

      if (v > 0) {

        const fiber = noise(x * 0.012, y * 0.012, 7);
        const speck = noise(x * 0.22, y * 0.22, 3);
        v *= 0.78 + 0.12 * fiber + 0.26 * (speck - 0.5) + 0.16 * (random() - 0.5);
        if (random() < 0.012) v *= 0.45;

        const dx = (x - cx) / (width * 0.5), dy = (y - cy) / (height * 0.5);
        v *= lerp(0.72, 1, constrain(sqrt(dx * dx + dy * dy) / 0.85, 0, 1));
      } else if (random() < 0.0025) {
        v = 0.18;
      }

      pixels[i]     = lerp(pr, ir, v);
      pixels[i + 1] = lerp(pg, ig, v);
      pixels[i + 2] = lerp(pb, ib, v);
      pixels[i + 3] = 255;
    }
  }
  updatePixels();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  redraw();
}
