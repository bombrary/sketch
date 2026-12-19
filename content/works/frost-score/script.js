const PAPER = "#CBD8E1";
const INK = "#1F2E3F";
const ICE = "#EAF2F7";
const STAVES = 4;
const SPEED = 24;
const TILT = -0.35;
const ADV = { 0.25: 0.42, 0.5: 0.62, 0.75: 0.8, 1: 1, 1.5: 1.3, 2: 1.7, 3: 2.3 };

let staves = [];
let flakes = [];
let tints = [];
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
  scroll = 0;
  staves = [];
  tints = [];
  for (let k = 0; k <= 16; k++) tints.push(lerpColor(color(INK), color(ICE), (k / 16) * 0.85));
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
      frost: [],
      frostCursor: 0,
      cursor: gap * 3,
      step: floor(random(1, 8)),
      beat: 0,
      rest: random(0.05, 0.25),
      eighth: random(0.1, 0.45),
      slur: null,
    });
  }
  flakes = [];
  for (let i = 0; i < 160; i++) {
    flakes.push({ x: random(width), y: random(height), r: random(0.8, 2.8), vy: random(10, 30), ph: random(TWO_PI), f: random(0.4, 1.2) });
  }
}

function age(x) {
  const a = constrain(1 - x / width, 0, 1);
  return a * a * (3 - 2 * a);
}

function pick(v) {
  return tints[constrain(round(v * 16), 0, 16)];
}

function draw() {
  const dt = min(deltaTime, 100) * 0.001;
  t += dt;
  scroll += SPEED * dt;
  background(PAPER);
  for (const st of staves) {
    fillStaff(st);
    drawStaff(st);
  }
  drawGlaze();
  drawSnow(dt);
}

function fillStaff(st) {
  while (st.frostCursor - scroll < width + gap * 4) {
    st.frost.push({ x: st.frostCursor, i: floor(random(5)), seed: random(TWO_PI), size: random(0.5, 1.4) });
    st.frostCursor += gap * random(1.5, 5);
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
    let pickv = random(total);
    for (const m of menu) {
      pickv -= m[0];
      if (pickv <= 0) {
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
    seed: random(TWO_PI),
    crys: random(0.6, 1.3),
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

function noteY(st, step) {
  return st.y + 4 * gap - step * gap * 0.5;
}

function drawStaff(st) {
  const ctx = drawingContext;
  strokeWeight(max(1, gap * 0.08));
  for (let i = 0; i < 5; i++) {
    for (let x = 0; x < width; x += 60) {
      stroke(pick(age(x + 30)));
      line(x, st.y + i * gap, min(x + 60, width), st.y + i * gap);
    }
  }
  strokeWeight(max(1, gap * 0.14));
  for (const bx of st.bars) {
    const x = bx - scroll;
    stroke(pick(age(x)));
    line(x, st.y, x, st.y + 4 * gap);
  }
  for (const r of st.rests) drawRest(st, r);
  for (const n of st.notes) drawNote(st, n);
  for (const s of st.slurs) drawSlur(st, s);
  for (const f of st.frost) {
    const x = f.x - scroll;
    const a = age(x);
    if (a < 0.08) continue;
    crystal(ctx, x, st.y + f.i * gap, gap * (0.3 + 1.7 * a) * f.size, f.seed, 0.25 + 0.55 * a);
  }
  for (const n of st.notes) {
    const x = n.x - scroll;
    const a = age(x);
    if (a < 0.05) continue;
    const y = noteY(st, n.step);
    crystal(ctx, x, y, gap * (0.5 + 2.4 * a) * n.crys, n.seed, 0.3 + 0.6 * a);
    if (a > 0.25) {
      ctx.fillStyle = `rgba(255,255,255,${0.5 + 0.5 * a})`;
      ctx.beginPath();
      ctx.ellipse(x, y - gap * 0.3, gap * 0.6, gap * 0.26 * a, TILT, PI, TWO_PI);
      ctx.fill();
    }
  }
  st.notes = st.notes.filter(n => n.x - scroll > -gap * 10);
  st.rests = st.rests.filter(r => r.x - scroll > -gap * 10);
  st.bars = st.bars.filter(x => x - scroll > -gap * 10);
  st.slurs = st.slurs.filter(s => s.b.x - scroll > -gap * 10);
  st.frost = st.frost.filter(f => f.x - scroll > -gap * 4);
}

function crystal(ctx, x, y, r, seed, a) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(seed);
  ctx.lineWidth = max(0.7, gap * 0.05);
  ctx.strokeStyle = `rgba(120,160,190,${a * 0.5})`;
  ctx.lineWidth = max(1.6, gap * 0.12);
  arms(ctx, r);
  ctx.strokeStyle = `rgba(255,255,255,${a})`;
  ctx.lineWidth = max(0.7, gap * 0.05);
  arms(ctx, r);
  ctx.restore();
}

function arms(ctx, r) {
  ctx.beginPath();
  for (let k = 0; k < 6; k++) {
    ctx.rotate(PI / 3);
    ctx.moveTo(0, 0);
    ctx.lineTo(r, 0);
    for (const f of [0.3, 0.55, 0.78]) {
      const b = r * (1 - f) * 0.6;
      ctx.moveTo(r * f, 0);
      ctx.lineTo(r * f + b * 0.5, -b * 0.87);
      ctx.moveTo(r * f, 0);
      ctx.lineTo(r * f + b * 0.5, b * 0.87);
    }
  }
  ctx.stroke();
}

function drawGlaze() {
  const ctx = drawingContext;
  const g = ctx.createLinearGradient(0, 0, width, 0);
  g.addColorStop(0, "rgba(255,255,255,0.28)");
  g.addColorStop(0.45, "rgba(255,255,255,0.08)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);
}

function drawSnow(dt) {
  const ctx = drawingContext;
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  for (const f of flakes) {
    f.y += f.vy * dt * (0.6 + f.r * 0.2);
    f.x += sin(t * f.f + f.ph) * 12 * dt;
    if (f.y > height + 4) {
      f.y = -4;
      f.x = random(width);
    }
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, TWO_PI);
    ctx.fill();
  }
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
  const y = noteY(st, n.step);
  const e = headEdge(n.up ? 1 : -1);
  const w = max(1, gap * 0.12);
  const mid = noteY(st, 4);
  const end = n.end ?? (n.up ? min(y - gap * 3.5, mid) : max(y + gap * 3.5, mid));
  return { x: x + e.x - (n.up ? w : 0), w, from: y + e.y, to: end };
}

function drawNote(st, n) {
  const x = n.x - scroll;
  const y = noteY(st, n.step);
  const c = pick(age(x));
  stroke(c);
  strokeWeight(max(1, gap * 0.1));
  for (let s = 10; s <= n.step; s += 2) line(x - gap, noteY(st, s), x + gap, noteY(st, s));
  for (let s = -2; s >= n.step; s -= 2) line(x - gap, noteY(st, s), x + gap, noteY(st, s));
  drawHead(x, y, n.hollow, c);
  noStroke();
  fill(c);
  if (n.dot) circle(x + gap * 1.1, n.step % 2 === 0 ? y - gap * 0.5 : y, gap * 0.4);
  const s = stem(st, n);
  rect(s.x, min(s.from, s.to), s.w, abs(s.to - s.from));
  if (n.group) drawBeams(st, n, c);
  else for (let f = 0; f < n.flags; f++) drawFlag(s, n.up, f);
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
  const c = pick(age(x));
  push();
  translate(x, noteY(st, 4));
  noStroke();
  fill(c);
  if (r.dur === 2) {
    rect(-g * 0.65, -g * 0.5, g * 1.3, g * 0.5);
  } else if (r.dur === 1) {
    noFill();
    stroke(c);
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
      stroke(c);
      strokeWeight(g * 0.14);
      line(bx, by, xAt(jy), jy);
      noStroke();
      ellipse(bx, by, g * 0.62, g * 0.5);
    }
    stroke(c);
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
  const ay = noteY(st, s.a.step) + dir * gap * 0.8;
  const by = noteY(st, s.b.step) + dir * gap * 0.8;
  const h1 = dir * gap * 1.7;
  const h2 = dir * gap * 1.42;
  const cx1 = ax + (bx - ax) * 0.3;
  const cx2 = ax + (bx - ax) * 0.7;
  noStroke();
  fill(pick(age((ax + bx) / 2)));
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
