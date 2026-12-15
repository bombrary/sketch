const FLOOR = "#33363B";
const BELT = "#17191C";
const EDGE = "#5C636D";
const LINE = "#7D858F";
const BAR = "#C9CED5";
const INK = "#F2B705";
const STAVES = 4;
const SPEED = 50;
const TILT = -0.35;
const PERIOD = 2000;
const JUMP = 420;
const ADV = { 0.25: 0.42, 0.5: 0.62, 0.75: 0.8, 1: 1, 1.5: 1.3, 2: 1.7, 3: 2.3 };
const DURS = [0.25, 0.5, 1, 1.5, 2, 3];

let staves = [];
let gap;
let scroll = 0;
let lastPulse = 0;
let pulseDir = 1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  strokeCap(SQUARE);
  build();
}

function build() {
  gap = constrain(min(width, height) * 0.022, 7, 18);
  scroll = 0;
  lastPulse = millis();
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
      cursor: gap * 3,
      step: floor(random(1, 8)),
      beat: 0,
      rest: random(0.05, 0.25),
      eighth: random(0.1, 0.45),
    });
  }
}

function draw() {
  background(FLOOR);
  scroll += SPEED * min(deltaTime, 100) * 0.001;
  if (millis() - lastPulse > PERIOD) pulse();
  for (const st of staves) {
    fillStaff(st);
    drawStaff(st);
  }
  for (const st of staves) for (const n of st.notes) if (!n.leader) drawNote(n);
}

function pulse() {
  lastPulse = millis();
  pulseDir = -pulseDir;
  const dir = pulseDir;
  const share = random(0.4, 0.6);
  for (const st of staves) {
    for (const n of st.notes) {
      if (n.leader) continue;
      const x = n.x - scroll;
      if (x < gap * 2 || x > width - gap * 2 || random() > share) continue;
      let to = n.to + dir;
      if (to < 0 || to >= STAVES) to = n.to - dir;
      launch(n, to);
      if (n.group) for (const m of n.group.notes) if (m !== n) launch(m, to);
    }
  }
}

function launch(n, to) {
  n.from = n.to;
  n.to = to;
  n.t0 = millis();
  n.shape = n.shapeTo;
  n.shapeTo = n.group || n.leader ? n.shape : shapeOf(random(DURS));
}

function progress(n) {
  const p = constrain((millis() - n.t0) / JUMP, 0, 1);
  return 1 - pow(1 - p, 3);
}

function fillStaff(st) {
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

function shapeOf(dur) {
  return {
    hollow: dur >= 2 ? 1 : 0,
    dot: dur === 0.75 || dur === 1.5 || dur === 3 ? 1 : 0,
    flags: dur === 0.25 ? 2 : dur < 1 ? 1 : 0,
  };
}

function addNote(st, dur) {
  st.step = constrain(st.step + random([-3, -2, -1, -1, 0, 1, 1, 2, 3]), -2, 10);
  const shape = shapeOf(dur);
  const n = {
    x: st.cursor,
    step: st.step,
    up: st.step < 4,
    group: null,
    leader: null,
    end: null,
    from: st.i,
    to: st.i,
    t0: -JUMP,
    shape,
    shapeTo: shape,
  };
  st.notes.push(n);
  st.cursor += gap * 5.5 * ADV[dur];
  st.beat += dur;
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
    n.shape = { hollow: 0, dot: n.shape.dot, flags: 0 };
    n.shapeTo = n.shape;
    n.leader = notes[0];
  }
  notes[0].leader = null;
  notes[0].group = { notes, beams, stub: !!stub };
}

function staffY(n) {
  return lerp(staves[n.from].y, staves[n.to].y, progress(n));
}

function noteY(sy, step) {
  return sy + 4 * gap - step * gap * 0.5;
}

function drawStaff(st) {
  noStroke();
  fill(BELT);
  rect(0, st.y - 2.5 * gap, width, 9 * gap);
  stroke(EDGE);
  strokeWeight(max(1, gap * 0.2));
  line(0, st.y - 2.5 * gap, width, st.y - 2.5 * gap);
  line(0, st.y + 6.5 * gap, width, st.y + 6.5 * gap);
  stroke(LINE);
  strokeWeight(max(1, gap * 0.08));
  for (let i = 0; i < 5; i++) line(0, st.y + i * gap, width, st.y + i * gap);
  stroke(BAR);
  strokeWeight(max(1, gap * 0.14));
  for (const bx of st.bars) line(bx - scroll, st.y, bx - scroll, st.y + 4 * gap);
  for (const r of st.rests) drawRest(st, r);
  st.notes = st.notes.filter(n => n.x - scroll > -gap * 10);
  st.rests = st.rests.filter(r => r.x - scroll > -gap * 10);
  st.bars = st.bars.filter(x => x - scroll > -gap * 10);
}

function headEdge(side) {
  const a = gap * 0.66;
  const b = gap * 0.48;
  const t = atan2(-b * sin(TILT), a * cos(TILT));
  const x = a * cos(t) * cos(TILT) - b * sin(t) * sin(TILT);
  const y = a * cos(t) * sin(TILT) + b * sin(t) * cos(TILT);
  return { x: side * x, y: side * y };
}

function drawHead(x, y, hollow) {
  const c = drawingContext;
  c.beginPath();
  c.ellipse(x, y, gap * 0.66, gap * 0.48, TILT, 0, TWO_PI);
  if (hollow > 0.03) c.ellipse(x, y, gap * 0.5 * hollow, gap * 0.21 * hollow, -0.9, 0, TWO_PI);
  c.fillStyle = INK;
  c.fill("evenodd");
}

function stem(n, sy) {
  const x = n.x - scroll;
  const y = noteY(sy, n.step);
  const e = headEdge(n.up ? 1 : -1);
  const w = max(1, gap * 0.12);
  const mid = sy + 2 * gap;
  const end = n.end ?? (n.up ? min(y - gap * 3.5, mid) : max(y + gap * 3.5, mid));
  return { x: x + e.x - (n.up ? w : 0), w, from: y + e.y, to: end };
}

function ledger(sy, x, step) {
  for (let s = 10; s <= step; s += 2) line(x - gap, noteY(sy, s), x + gap, noteY(sy, s));
  for (let s = -2; s >= step; s -= 2) line(x - gap, noteY(sy, s), x + gap, noteY(sy, s));
}

function drawNote(n) {
  const p = progress(n);
  const sy = staffY(n);
  if (p < 1) {
    for (let k = 3; k >= 1; k--) {
      const pk = p - k * 0.07;
      if (pk <= 0) continue;
      const gy = lerp(staves[n.from].y, staves[n.to].y, pk);
      drawingContext.globalAlpha = [0, 0.3, 0.18, 0.08][k];
      drawGlyph(n, gy, p);
      if (n.group) for (const m of n.group.notes) if (m !== n) drawGlyph(m, gy, p);
      drawingContext.globalAlpha = 1;
    }
  }
  drawGlyph(n, sy, p);
  if (n.group) {
    for (const m of n.group.notes) if (m !== n) drawGlyph(m, sy, p);
    drawBeams(n, sy);
  }
}

function drawGlyph(n, sy, p) {
  const x = n.x - scroll;
  const y = noteY(sy, n.step);
  const a = n.shape;
  const b = n.shapeTo;
  const q = { hollow: lerp(a.hollow, b.hollow, p), dot: lerp(a.dot, b.dot, p), flags: lerp(a.flags, b.flags, p) };
  stroke(INK);
  strokeWeight(max(1, gap * 0.1));
  ledger(sy, x, n.step);
  drawHead(x, y, q.hollow);
  noStroke();
  if (q.dot > 0.02) {
    const keep = drawingContext.globalAlpha;
    drawingContext.globalAlpha = keep * q.dot;
    fill(INK);
    circle(x + gap * 1.1, n.step % 2 === 0 ? y - gap * 0.5 : y, gap * 0.4);
    drawingContext.globalAlpha = keep;
  }
  fill(INK);
  const s = stem(n, sy);
  rect(s.x, min(s.from, s.to), s.w, abs(s.to - s.from));
  if (!n.group && !n.leader) for (let f = 0; f < ceil(q.flags - 0.001); f++) drawFlag(s, n.up, f, min(1, q.flags - f));
}

function drawBeams(n, sy) {
  const g = n.group;
  const lead = g.notes[0];
  const tail = g.notes[g.notes.length - 1];
  lead.end = null;
  tail.end = null;
  const first = stem(lead, sy);
  const last = stem(tail, sy);
  const x0 = first.x;
  const x1 = last.x + last.w;
  const y0 = first.to;
  const y1 = constrain(last.to, y0 - gap * 0.5, y0 + gap * 0.5);
  const yAt = x => lerp(y0, y1, (x - x0) / (x1 - x0));
  lead.end = y0;
  for (const m of g.notes) {
    if (m === lead) continue;
    const sm = stem(m, sy);
    m.end = yAt(sm.x + sm.w / 2);
  }
  const dir = n.up ? 1 : -1;
  const th = gap * 0.5 * dir;
  noStroke();
  fill(INK);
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

function drawFlag(s, up, f, alpha) {
  const d = up ? 1 : -1;
  const g = gap;
  const x0 = s.x + s.w;
  const y0 = s.to + f * g * 0.75 * d;
  const c = drawingContext;
  const keep = c.globalAlpha;
  c.globalAlpha = keep * alpha;
  beginShape();
  vertex(x0, y0);
  bezierVertex(x0, y0 + g * 0.75 * d, x0 + g * 1.2, y0 + g * 1.0 * d, x0 + g * 0.95, y0 + g * 2.6 * d);
  bezierVertex(x0 + g * 1.05, y0 + g * 1.95 * d, x0 + g * 0.4, y0 + g * 1.7 * d, x0, y0 + g * 1.2 * d);
  endShape(CLOSE);
  c.globalAlpha = keep;
}

function drawRest(st, r) {
  const g = gap;
  push();
  translate(r.x - scroll, st.y + 2 * g);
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

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  build();
}
