const SHADE = "#5A6B56";
const SUN = "#F5EDCF";
const INK = "#1C201A";
const LEAF = "#5E9E3F";
const BARK = "#4A3522";
const STAVES = 4;
const SPEED = 40;
const TILT = -0.35;
const LS = 6;
const ADV = { 0.25: 0.42, 0.5: 0.62, 0.75: 0.8, 1: 1, 1.5: 1.3, 2: 1.7, 3: 2.3 };

let staves = [];
let blobs = [];
let dt = 0;
let noteTints = [];
let leafTints = [];
let bark;
let light;
let gap;
let scroll = 0;
let t = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  strokeCap(SQUARE);
  build();
}

function build() {
  gap = constrain(min(width, height) * 0.022, 7, 18);
  bark = color(BARK);
  noteTints = [];
  leafTints = [];
  for (let k = 0; k <= 16; k++) {
    noteTints.push(lerpColor(color(INK), color(LEAF), (k / 16) * 0.85));
    leafTints.push(lerpColor(color(LEAF), color("#9CC94E"), (k / 16) * 0.6));
  }
  scroll = 0;
  staves = [];
  const span = 11 * gap;
  const top = height / 2 - ((STAVES - 1) * span + 4 * gap) / 2;
  for (let i = 0; i < STAVES; i++) {
    staves.push({
      i,
      y: top + i * span,
      notes: [],
      rests: [],
      bars: [],
      slurs: [],
      buds: [],
      budCursor: gap * 3,
      cursor: gap * 3,
      step: floor(random(1, 8)),
      beat: 0,
      rest: random(0.05, 0.25),
      eighth: random(0.1, 0.45),
      slur: null,
    });
  }
  light = createGraphics(ceil(width / LS), ceil(height / LS));
  light.pixelDensity(1);
  light.noStroke();
  blobs = [];
  for (let c = 0; c < 7; c++) {
    const cx = random(width);
    const cy = random(height);
    const n = floor(random(6, 14));
    for (let k = 0; k < n; k++) {
      blobs.push({ x: cx + randomGaussian() * gap * 6, y: cy + randomGaussian() * gap * 4, r: random(gap * 0.7, gap * 2.4), ex: random(0.7, 1.5), a: random(0.5, 1), ph: random(TWO_PI), f: random(0.3, 0.9) });
    }
  }
}

function draw() {
  dt = min(deltaTime, 100) * 0.001;
  t += dt;
  scroll += SPEED * dt;
  background(SHADE);
  drawLight();
  for (const st of staves) {
    fillStaff(st);
    drawStaff(st);
  }
  for (const st of staves) drawBranches(st);
}

function drawLight() {
  light.clear();
  const c = color(SUN);
  const r0 = red(c);
  const g0 = green(c);
  const b0 = blue(c);
  const drift = sin(t * 0.07) * gap * 3;
  for (const b of blobs) {
    const x = (b.x + drift + sin(t * b.f + b.ph) * gap * 0.9) / LS;
    const y = (b.y + cos(t * b.f * 1.3 + b.ph) * gap * 0.5) / LS;
    const a = b.a * (0.8 + 0.2 * sin(t * b.f * 2.7 + b.ph * 2));
    const w = (b.r * 2 * b.ex) / LS;
    const h = (b.r * 2) / LS;
    light.fill(r0, g0, b0, 255 * a * 0.22);
    light.ellipse(x, y, w * 1.7, h * 1.7);
    light.fill(r0, g0, b0, 255 * a * 0.4);
    light.ellipse(x, y, w * 1.2, h * 1.2);
    light.fill(r0, g0, b0, 255 * a * 0.85);
    light.ellipse(x, y, w, h);
  }
  light.loadPixels();
  image(light, 0, 0, width, height);
}

function pick(arr, v) {
  return arr[constrain(round(v * 16), 0, 16)];
}

function lightAt(x, y) {
  const i = constrain(floor(x / LS), 0, light.width - 1);
  const j = constrain(floor(y / LS), 0, light.height - 1);
  return light.pixels[(j * light.width + i) * 4 + 3] / 255;
}

function fillStaff(st) {
  while (st.budCursor - scroll < width + gap * 16) {
    const size = 0.5 + pow(random(), 1.6) * 1.2;
    const depth = size < 0.75 ? 1 : size < 1.25 ? 2 : 3;
    st.buds.push({ x: st.budCursor, i: floor(random(5)), size, sway: random(TWO_PI), tree: makeTree(0, random([-1, 1]), depth) });
    st.budCursor += gap * (2.5 + pow(random(), 2.2) * 26);
  }
  while (st.cursor - scroll < width + gap * 12) {
    if (st.beat >= 4) {
      st.bars.push(st.cursor);
      st.cursor += gap * 2.2;
      st.beat -= 4;
    }
    const left = 4 - st.beat;
    const r = st.rest;
    const s = st.eighth;
    const menu = [
      [0.5, 1, () => addNote(st, 1)],
      [0.2, 2, () => addNote(st, 2)],
      [0.08, 3, () => addNote(st, 3)],
      [s * 0.8, 1, () => addBeam(st, [addNote(st, 0.5), addNote(st, 0.5)], 1)],
      [s * 0.35, 1, () => addBeam(st, [addNote(st, 0.25), addNote(st, 0.25), addNote(st, 0.25), addNote(st, 0.25)], 2)],
      [s * 0.35, 1, () => addBeam(st, [addNote(st, 0.75), addNote(st, 0.25)], 1, true)],
      [s * 0.3, 2, () => { addNote(st, 1.5); addNote(st, 0.5); }],
      [r * 0.6, 1, () => addRest(st, 1)],
      [r * 0.2, 2, () => addRest(st, 2)],
      [r * 0.4, 1, () => { addRest(st, 0.5); addNote(st, 0.5); }],
      [r * 0.25, 1, () => { addRest(st, 0.25); addNote(st, 0.25); addNote(st, 0.5); }],
    ].filter(m => m[1] <= left);
    let total = 0;
    for (const m of menu) total += m[0];
    let pick = random(total);
    for (const m of menu) {
      pick -= m[0];
      if (pick <= 0) {
        m[2]();
        break;
      }
    }
  }
}

function addNote(st, dur) {
  st.step = constrain(st.step + random([-3, -2, -1, -1, 0, 1, 1, 2, 3]), -2, 10);
  const n = {
    x: st.cursor,
    step: st.step,
    hollow: dur >= 2,
    dot: dur === 0.75 || dur === 1.5 || dur === 3,
    flags: dur === 0.25 ? 2 : dur < 1 ? 1 : 0,
    up: st.step < 4,
    group: null,
    end: null,
    lit: 0,
    leaf: 0,
    side: random([-1, 1]),
    ph: random(TWO_PI),
  };
  st.notes.push(n);
  st.cursor += gap * 5.5 * ADV[dur];
  st.beat += dur;
  if (st.slur) {
    st.slur.n -= 1;
    if (st.slur.n <= 0) {
      st.slurs.push({ a: st.slur.a, b: n });
      st.slur = null;
    }
  } else if (random() < 0.12) {
    st.slur = { a: n, n: floor(random(2, 4)) };
  }
  return n;
}

function addRest(st, dur) {
  st.rests.push({ x: st.cursor, dur });
  st.cursor += gap * 5.5 * ADV[dur];
  st.beat += dur;
}

function addBeam(st, notes, beams, stub) {
  let sum = 0;
  for (const n of notes) sum += n.step;
  const up = sum / notes.length < 4;
  for (const n of notes) {
    n.up = up;
    n.flags = 0;
  }
  notes[0].group = { notes, beams, stub: !!stub };
}

function sag(st, i, x) {
  const y = st.y + i * gap;
  const L = lightAt(x, y);
  return (0.22 + 0.35 * L) * gap * (noise((x + scroll) * 0.008 + i * 7.3, st.i * 3.1 + t * 0.05) - 0.5) * 2;
}

function noteY(st, step, x) {
  const l = constrain((8 - step) / 2, 0, 4);
  const a = floor(l);
  const b = min(a + 1, 4);
  return st.y + 4 * gap - step * gap * 0.5 + lerp(sag(st, a, x), sag(st, b, x), l - a);
}

function drawStaff(st) {
  const w0 = lineW();
  for (let i = 0; i < 5; i++) {
    const y0 = st.y + i * gap;
    let px = 0;
    let py = y0 + sag(st, i, 0);
    for (let x = 10; x <= width + 10; x += 10) {
      const L = lightAt(x, y0);
      const y = y0 + sag(st, i, x);
      stroke(bark);
      strokeWeight(w0 * (1 + 0.5 * L));
      line(px, py, x, y);
      px = x;
      py = y;
    }
  }
  stroke(INK);
  strokeWeight(max(1, gap * 0.14));
  for (const bx of st.bars) {
    const x = bx - scroll;
    line(x, noteY(st, 8, x), x, noteY(st, 0, x));
  }
  for (const r of st.rests) drawRest(st, r);
  for (const n of st.notes) drawNote(st, n);
  for (const s of st.slurs) drawSlur(st, s);
  st.notes = st.notes.filter(n => n.x - scroll > -gap * 10);
  st.rests = st.rests.filter(r => r.x - scroll > -gap * 10);
  st.bars = st.bars.filter(x => x - scroll > -gap * 10);
  st.slurs = st.slurs.filter(s => s.b.x - scroll > -gap * 10);
  st.buds = st.buds.filter(b => b.x - scroll > -gap * 16);
}

function lineW() {
  return max(1.5, gap * 0.15);
}

function makeTree(level, dir, depth) {
  const a = random(0.45, 1.2);
  const node = {
    ang: level === 0 ? (random() < 0.5 ? a : PI - a) * dir : random(0.25, 0.75) * dir,
    len: level === 0 ? gap * random(3, 6.5) : gap * random(1.8, 4) * pow(0.72, level - 1),
    bow: random(-0.08, 0.08),
    leafAt: random(0.45, 0.85),
    leafSide: random([-1, 1]),
    last: level === depth,
    kids: [],
  };
  if (level < depth) {
    node.kids.push(makeTree(level + 1, 1, depth));
    node.kids.push(makeTree(level + 1, -1, depth));
    if (level === 0 && random() < 0.4) node.kids.push(makeTree(level + 1, random([-1, 1]), depth));
  }
  return node;
}

function drawBranches(st) {
  const ctx = drawingContext;
  ctx.strokeStyle = bark.toString();
  ctx.lineCap = "round";
  for (const b of st.buds) {
    const x = b.x - scroll;
    const y = st.y + b.i * gap + sag(st, b.i, x);
    ctx.save();
    ctx.translate(x, y);
    drawTree(b.tree, 0, lightAt(x, y), b.sway, b.size);
    ctx.restore();
  }
}

function drawTree(node, level, L, sway, size) {
  const ctx = drawingContext;
  const len = node.len * size;
  const wob = sin(t * 0.7 + sway + level * 1.3) * 0.02 * (level + 1);
  let cx;
  let cy;
  let ex;
  let ey;
  ctx.save();
  if (level === 0) {
    const a = node.ang + wob;
    ex = len * cos(a);
    ey = len * sin(a);
    cx = len * 0.5 * (cos(a) < 0 ? -1 : 1);
    cy = 0;
  } else {
    ctx.rotate(node.ang + wob);
    ex = len;
    ey = 0;
    cx = len * 0.5;
    cy = len * node.bow;
  }
  const w = lineW() * [0.95, 0.68, 0.46, 0.3][level] * (0.75 + 0.25 * size);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(cx, cy, ex, ey);
  ctx.lineWidth = w * 0.75;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(cx * 0.5, cy * 0.5, (cx + ex) * 0.5 * 0.9, (cy + ey) * 0.5 * 0.9);
  ctx.lineWidth = w;
  ctx.stroke();
  const out = atan2(ey - cy, ex - cx);
  if (level > 0) {
    const q = node.leafAt;
    const lx = 2 * (1 - q) * q * cx + q * q * ex;
    const ly = 2 * (1 - q) * q * cy + q * q * ey;
    drawLeaf(lx, ly, node.leafSide * 1.1, 0.8, L);
    if (node.last) drawLeaf(ex, ey, out + 0.15 * node.leafSide, 1, L);
  }
  ctx.translate(ex, ey);
  ctx.rotate(out);
  for (const kid of node.kids) drawTree(kid, level + 1, L, sway, size);
  ctx.restore();
}

function headEdge(side) {
  const a = gap * 0.66;
  const b = gap * 0.48;
  const t0 = atan2(-b * sin(TILT), a * cos(TILT));
  const x = a * cos(t0) * cos(TILT) - b * sin(t0) * sin(TILT);
  const y = a * cos(t0) * sin(TILT) + b * sin(t0) * cos(TILT);
  return { x: side * x, y: side * y };
}

function drawHead(x, y, hollow, c) {
  const ctx = drawingContext;
  ctx.beginPath();
  ctx.ellipse(x, y, gap * 0.66, gap * 0.48, TILT, 0, TWO_PI);
  if (hollow) ctx.ellipse(x, y, gap * 0.5, gap * 0.21, -0.9, 0, TWO_PI);
  ctx.fillStyle = c.toString();
  ctx.fill("evenodd");
}

function stem(st, n) {
  const x = n.x - scroll;
  const y = noteY(st, n.step, x);
  const e = headEdge(n.up ? 1 : -1);
  const w = max(1, gap * 0.12);
  const mid = noteY(st, 4, x);
  const end = n.end ?? (n.up ? min(y - gap * 3.5, mid) : max(y + gap * 3.5, mid));
  return { x: x + e.x - (n.up ? w : 0), w, from: y + e.y, to: end };
}

function drawNote(st, n) {
  const x = n.x - scroll;
  const y = noteY(st, n.step, x);
  const L = lightAt(x, y);
  n.lit += (L - n.lit) * min(1, dt * 4);
  const target = n.lit > 0.4 ? 1 : 0;
  n.leaf += (target - n.leaf) * min(1, dt * (target ? 2.5 : 0.5));
  const c = pick(noteTints, n.lit);
  stroke(c);
  strokeWeight(max(1, gap * 0.1));
  for (let s = 10; s <= n.step; s += 2) line(x - gap, noteY(st, s, x), x + gap, noteY(st, s, x));
  for (let s = -2; s >= n.step; s -= 2) line(x - gap, noteY(st, s, x), x + gap, noteY(st, s, x));
  drawHead(x, y, n.hollow, c);
  noStroke();
  fill(c);
  if (n.dot) circle(x + gap * 1.1, n.step % 2 === 0 ? y - gap * 0.5 : y, gap * 0.4);
  const s = stem(st, n);
  rect(s.x, min(s.from, s.to), s.w, abs(s.to - s.from));
  if (n.group) drawBeams(st, n, c);
  else for (let f = 0; f < n.flags; f++) drawFlag(s, n.up, f);
  if (n.leaf > 0.02) {
    const d = n.up ? -1 : 1;
    drawLeaf(s.x + s.w / 2, s.to, d * (n.side > 0 ? 0.9 : 2.2) + sin(t * 1.7 + n.ph) * 0.12, n.leaf, n.lit);
  }
}

function drawLeaf(x, y, ang, k, lit) {
  const ctx = drawingContext;
  const size = gap * 1.6 * k;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(size * 0.25, -size * 0.38, size * 0.8, -size * 0.36, size, 0);
  ctx.bezierCurveTo(size * 0.8, size * 0.36, size * 0.25, size * 0.38, 0, 0);
  ctx.fillStyle = pick(leafTints, lit).toString();
  ctx.fill();
  ctx.lineWidth = max(0.6, gap * 0.05);
  ctx.strokeStyle = bark.toString();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(size * 0.9, 0);
  ctx.stroke();
  ctx.restore();
}

function drawBeams(st, n, c) {
  const g = n.group;
  const lead = g.notes[0];
  const tail = g.notes[g.notes.length - 1];
  lead.end = null;
  tail.end = null;
  const first = stem(st, lead);
  const last = stem(st, tail);
  const x0 = first.x;
  const x1 = last.x + last.w;
  const y0 = first.to;
  const y1 = constrain(last.to, y0 - gap * 0.5, y0 + gap * 0.5);
  const yAt = x => lerp(y0, y1, (x - x0) / (x1 - x0));
  lead.end = y0;
  for (const m of g.notes) {
    if (m === lead) continue;
    const sm = stem(st, m);
    m.end = yAt(sm.x + sm.w / 2);
  }
  const dir = n.up ? 1 : -1;
  const th = gap * 0.5 * dir;
  noStroke();
  fill(c);
  for (let b = 0; b < g.beams; b++) {
    const off = b * gap * 0.75 * dir;
    quad(x0, y0 + off, x1, y1 + off, x1, y1 + off + th, x0, y0 + off + th);
  }
  if (g.stub) {
    const off = gap * 0.75 * dir;
    const xs = x1 - gap * 1.1;
    quad(xs, yAt(xs) + off, x1, y1 + off, x1, y1 + off + th, xs, yAt(xs) + off + th);
  }
}

function drawFlag(s, up, f) {
  const d = up ? 1 : -1;
  const g = gap;
  const x0 = s.x + s.w;
  const y0 = s.to + f * g * 0.75 * d;
  beginShape();
  vertex(x0, y0);
  bezierVertex(x0, y0 + g * 0.75 * d, x0 + g * 1.2, y0 + g * 1.0 * d, x0 + g * 0.95, y0 + g * 2.6 * d);
  bezierVertex(x0 + g * 1.05, y0 + g * 1.95 * d, x0 + g * 0.4, y0 + g * 1.7 * d, x0, y0 + g * 1.2 * d);
  endShape(CLOSE);
}

function drawRest(st, r) {
  const g = gap;
  const x = r.x - scroll;
  push();
  translate(x, noteY(st, 4, x));
  noStroke();
  fill(INK);
  if (r.dur === 2) {
    rect(-g * 0.65, -g * 0.5, g * 1.3, g * 0.5);
  } else if (r.dur === 1) {
    noFill();
    stroke(INK);
    strokeJoin(ROUND);
    strokeCap(ROUND);
    strokeWeight(g * 0.4);
    line(-g * 0.28, -g * 1.45, g * 0.3, -g * 0.75);
    strokeWeight(g * 0.18);
    line(g * 0.3, -g * 0.75, -g * 0.3, -g * 0.05);
    strokeWeight(g * 0.4);
    line(-g * 0.3, -g * 0.05, g * 0.32, g * 0.72);
    strokeWeight(g * 0.26);
    bezier(g * 0.32, g * 0.72, -g * 0.4, g * 0.5, -g * 0.7, g * 1.4, g * 0.22, g * 1.42);
  } else {
    const n = r.dur === 0.25 ? 2 : 1;
    const top = -g * 0.78;
    const bot = n === 2 ? g * 1.5 : g;
    const xTop = g * (n === 2 ? 0.5 : 0.42);
    const xBot = g * (n === 2 ? -0.42 : -0.15);
    const xAt = y => lerp(xTop, xBot, (y - top) / (bot - top));
    strokeCap(ROUND);
    for (let i = 0; i < n; i++) {
      const by = -g * 0.5 + i * g;
      const jy = by - g * 0.28;
      const bx = xAt(jy) - g * 0.6;
      stroke(INK);
      strokeWeight(g * 0.14);
      line(bx, by, xAt(jy), jy);
      noStroke();
      ellipse(bx, by, g * 0.62, g * 0.5);
    }
    stroke(INK);
    strokeWeight(g * 0.14);
    line(xTop, top, xBot, bot);
  }
  pop();
}

function drawSlur(st, s) {
  const ax = s.a.x - scroll;
  const bx = s.b.x - scroll;
  const between = st.notes.filter(n => n.x >= s.a.x && n.x <= s.b.x);
  const dir = between.filter(n => n.up).length * 2 >= between.length ? 1 : -1;
  const ay = noteY(st, s.a.step, ax) + dir * gap * 0.8;
  const by = noteY(st, s.b.step, bx) + dir * gap * 0.8;
  const h1 = dir * gap * 1.7;
  const h2 = dir * gap * 1.42;
  const cx1 = ax + (bx - ax) * 0.3;
  const cx2 = ax + (bx - ax) * 0.7;
  noStroke();
  fill(INK);
  beginShape();
  vertex(ax, ay);
  bezierVertex(cx1, ay + h1, cx2, by + h1, bx, by);
  bezierVertex(cx2, by + h2, cx1, ay + h2, ax, ay);
  endShape(CLOSE);
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  build();
}
