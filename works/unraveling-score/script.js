const STAVES = 4;
const SPEED = 32;
const TILT = -0.35;
const ADV = { 0.25: 0.42, 0.5: 0.62, 0.75: 0.8, 1: 1, 1.5: 1.3, 2: 1.7, 3: 2.3 };
const HUES = [185, 160, 205, 265];

let staves = [];
let bubbles = [];
let gap;
let scroll = 0;
let t = 0;
let sea;
let halo;

function setup() {
  createCanvas(windowWidth, windowHeight);
  colorMode(HSB, 360, 100, 100, 1);
  strokeCap(SQUARE);
  build();
}

function build() {
  gap = constrain(min(width, height) * 0.022, 7, 18);
  scroll = 0;
  staves = [];
  bubbles = [];
  const span = 11 * gap;
  const top = height / 2 - ((STAVES - 1) * span + 4 * gap) / 2;
  for (let i = 0; i < STAVES; i++) {
    staves.push({
      i,
      y: top + i * span,
      hue: HUES[i],
      notes: [],
      rests: [],
      bars: [],
      slurs: [],
      cursor: gap * 3,
      step: floor(random(1, 8)),
      beat: 0,
      rest: random(0.05, 0.25),
      eighth: random(0.1, 0.45),
      slur: null,
    });
  }
  for (let i = 0; i < 40; i++) bubbles.push({ x: random(width), y: random(height), r: random(1, 3.5), v: random(8, 25), ph: random(TWO_PI) });
  halo = createGraphics(ceil(width / 4), ceil(height / 4));
  halo.pixelDensity(1);
  sea = createGraphics(width, height);
  sea.colorMode(HSB, 360, 100, 100, 1);
  for (let y = 0; y < height; y++) {
    const p = y / height;
    sea.stroke(lerp(210, 232, p), lerp(70, 85, p), lerp(28, 5, p));
    sea.line(0, y, width, y);
  }
}

function draw() {
  const dt = min(deltaTime, 100) * 0.001;
  t += dt;
  scroll += SPEED * dt;
  clear();
  for (const st of staves) {
    fillStaff(st);
    drawStaff(st);
  }
  halo.clear();
  halo.drawingContext.filter = `blur(${gap * 0.3}px)`;
  halo.drawingContext.drawImage(drawingContext.canvas, 0, 0, halo.width, halo.height);
  const ctx = drawingContext;
  ctx.globalCompositeOperation = "destination-over";
  image(halo, 0, 0, width, height);
  image(halo, 0, 0, width, height);
  drawBubbles(dt);
  drawRays();
  image(sea, 0, 0);
  ctx.globalCompositeOperation = "source-over";
}

function drawRays() {
  noStroke();
  for (let i = 0; i < 6; i++) {
    const x = width * (0.1 + i * 0.16) + sin(t * 0.3 + i * 1.7) * width * 0.03;
    const w = width * 0.04;
    fill(195, 50, 90, 0.035 + 0.02 * sin(t * 0.7 + i));
    quad(x - w, 0, x + w, 0, x + w * 3 + height * 0.1, height, x - w * 3 + height * 0.1, height);
  }
}

function drawBubbles(dt) {
  noStroke();
  for (const b of bubbles) {
    b.y -= b.v * dt;
    if (b.y < -5) {
      b.y = height + 5;
      b.x = random(width);
    }
    fill(190, 30, 100, 0.35);
    circle(b.x + sin(t * 1.3 + b.ph) * 4, b.y, b.r * 2);
  }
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
    ph: random(TWO_PI),
    hue: st.hue + random(-25, 25),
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
  st.rests.push({ x: st.cursor, dur, ph: random(TWO_PI) });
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

function fray(x) {
  const p = constrain((x - width * 0.25) / (width * 0.75), 0, 1);
  return p * p;
}

function wave(st, step, x) {
  const a = fray(x) * gap * 3.2;
  return a * (sin(x * 0.012 + t * 1.1 + step * 0.55 + st.i * 2) + 0.5 * sin(x * 0.027 - t * 0.7 + step * 1.3));
}

function noteY(st, step, x) {
  return st.y + 4 * gap - step * gap * 0.5 + wave(st, step, x);
}

function drawStaff(st) {
  const lineCol = color(st.hue, 45, 90, 0.4);
  stroke(lineCol);
  strokeWeight(max(1, gap * 0.08));
  noFill();
  for (let i = 0; i < 5; i++) {
    const step = 8 - 2 * i;
    beginShape();
    for (let x = 0; x <= width + 8; x += 8) vertex(x, noteY(st, step, x));
    endShape();
  }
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

function noteColor(n) {
  return color(n.hue, 35, 100, 0.85 + 0.15 * sin(t * 2 + n.ph));
}

function drawNote(st, n) {
  const x = n.x - scroll;
  const y = noteY(st, n.step, x);
  const c = noteColor(n);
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
  const c = color(st.hue, 30, 100, 0.8);
  push();
  translate(x, noteY(st, 4, x));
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
  const ay = noteY(st, s.a.step, ax) + dir * gap * 0.8;
  const by = noteY(st, s.b.step, bx) + dir * gap * 0.8;
  const h1 = dir * gap * 1.7;
  const h2 = dir * gap * 1.42;
  const cx1 = ax + (bx - ax) * 0.3;
  const cx2 = ax + (bx - ax) * 0.7;
  noStroke();
  fill(st.hue, 30, 100, 0.8);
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
