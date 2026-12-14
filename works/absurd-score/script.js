const STAVES = 4;
const SPEED = 55;
const TILT = -0.35;
const ADV = { 0.25: 0.42, 0.5: 0.62, 0.75: 0.8, 1: 1, 1.5: 1.3, 2: 1.7, 3: 2.3 };
const WEIRD = ["giant", "multi", "flags", "wavy", "ladder", "chord", "dots", "melt", "spin", "shape", "none", "none", "none"];
const PAPER = "#FBF7EC";
const PALETTES = [
  ["#90DCCA", "#FAEB95", "#F5C46B", "#E65747"],
  ["#FFF2A5", "#F5A89A", "#6AB0AF", "#FFEFD2"],
  ["#4ADD82", "#FFE7F0", "#FF9FC7", "#FA699E"],
  ["#73A5CA", "#FFE9A9", "#FFCB56", "#FF933E"],
  ["#F70063", "#FFCD54", "#FFF83F", "#2391FF"],
  ["#B4E4D6", "#FFF6A9", "#FFCA88", "#DE7272"],
  ["#F2F7A0", "#65D0F4", "#578EF5", "#2373F4"],
  ["#FFD51E", "#FF467A", "#AB03A9", "#5003C0"],
  ["#55E07E", "#1DCED8", "#FFF9D8", "#FF9D50"],
  ["#00B7CD", "#FFF1D1", "#FF9100", "#DF301C"],
  ["#FF9137", "#FFCC4D", "#FFFC8C", "#70FFD2"],
  ["#4D6787", "#7DCCAD", "#FFEA88", "#F599C6"],
  ["#FFE185", "#FFADEE", "#F62477", "#92003A"],
];

let staves = [];
let gap;
let scroll = 0;
let t = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  strokeCap(SQUARE);
  build();
}

function lum(c) {
  return 0.3 * red(c) + 0.59 * green(c) + 0.11 * blue(c);
}

function build() {
  gap = constrain(min(width, height) * 0.022, 7, 18);
  scroll = 0;
  staves = [];
  const span = 11 * gap;
  const top = height / 2 - ((STAVES - 1) * span + 4 * gap) / 2;
  const pals = shuffle(PALETTES);
  for (let i = 0; i < STAVES; i++) {
    const pal = pals[i].map(h => color(h)).sort((a, b) => lum(b) - lum(a));
    staves.push({
      y: top + i * span,
      lines: random([3, 4, 5, 5, 5, 6, 7, 9]),
      wavy: floor(random(-3, 5)),
      band: lerpColor(random(pal), color(255), 0.7),
      ink: pal[3],
      pool: pal.slice(1),
      notes: [],
      rests: [],
      bars: [],
      slurs: [],
      cursor: gap * 3,
      step: floor(random(1, 8)),
      beat: 0,
      rest: random(0.05, 0.25),
      eighth: random(0.2, 0.6),
      slur: null,
    });
  }
}

function draw() {
  const dt = min(deltaTime, 100) * 0.001;
  t += dt;
  scroll += SPEED * (1 + 0.6 * sin(t * 0.8)) * dt;
  background(PAPER);
  noStroke();
  for (const st of staves) {
    fill(st.band);
    rect(0, st.y - 3 * gap, width, (st.lines + 5) * gap);
  }
  for (const st of staves) {
    fillStaff(st);
    drawStaff(st);
  }
}

function fillStaff(st) {
  while (st.cursor - scroll < width + gap * 14) {
    if (st.beat >= 4) {
      const n = random() < 0.25 ? floor(random(2, 8)) : 1;
      st.bars.push({ x: st.cursor, n, slant: random() < 0.2 ? random(-0.5, 0.5) : 0 });
      st.cursor += gap * 2.2 + (n - 1) * gap * 0.5;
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
  const cs = [];
  for (let i = 0; i < 6; i++) cs.push(random(st.pool));
  const n = {
    x: st.cursor,
    step: st.step,
    hollow: dur >= 2,
    dot: dur === 0.75 || dur === 1.5 || dur === 3,
    flags: dur === 0.25 ? 2 : dur < 1 ? 1 : 0,
    up: st.step < 4,
    group: null,
    end: null,
    weird: random(WEIRD),
    c: random(st.pool),
    cs,
    big: random(2.5, 5),
    k: floor(random(2, 6)),
    spin: random(1, 3) * random([-1, 1]),
    kind: random(["square", "tri", "star"]),
    ph: random(TWO_PI),
  };
  st.notes.push(n);
  st.cursor += gap * 5.5 * ADV[dur] * (n.weird === "giant" ? 2.5 : 1);
  st.beat += dur;
  if (st.slur) {
    st.slur.n -= 1;
    if (st.slur.n <= 0) {
      st.slurs.push({ a: st.slur.a, b: n, loop: random() < 0.35, c: random(st.pool) });
      st.slur = null;
    }
  } else if (random() < 0.15) {
    st.slur = { a: n, n: floor(random(2, 4)) };
  }
  return n;
}

function addRest(st, dur) {
  st.rests.push({ x: st.cursor, dur, c: random(st.pool), s: random() < 0.3 ? random(2, 4) : 1, rot: random() < 0.3 ? random([HALF_PI, PI, -HALF_PI]) : 0 });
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
    n.weird = "none";
  }
  notes[0].group = { notes, beams, stub: !!stub, wave: random() < 0.3 };
}

function noteY(st, step) {
  return st.y + 4 * gap - step * gap * 0.5;
}

function drawStaff(st) {
  const ink = st.ink;
  stroke(ink);
  strokeWeight(max(1, gap * 0.08));
  noFill();
  for (let i = 0; i < st.lines; i++) {
    const y = st.y + i * gap;
    if (i === st.wavy) {
      beginShape();
      for (let x = 0; x <= width; x += 8) vertex(x, y + sin(x * 0.02 + t * 2) * gap * 0.6);
      endShape();
    } else {
      line(0, y, width, y);
    }
  }
  strokeWeight(max(1, gap * 0.14));
  for (const b of st.bars) {
    for (let j = 0; j < b.n; j++) {
      const x = b.x - scroll + j * gap * 0.5;
      line(x + b.slant * 2 * gap, st.y, x - b.slant * 2 * gap, st.y + 4 * gap);
    }
  }
  for (const r of st.rests) drawRest(st, r);
  for (const n of st.notes) drawNote(st, n, ink);
  for (const s of st.slurs) drawSlur(st, s);
  st.notes = st.notes.filter(n => n.x - scroll > -gap * 30);
  st.rests = st.rests.filter(r => r.x - scroll > -gap * 30);
  st.bars = st.bars.filter(b => b.x - scroll > -gap * 30);
  st.slurs = st.slurs.filter(s => s.b.x - scroll > -gap * 30);
}

function headEdge(side) {
  const a = gap * 0.66;
  const b = gap * 0.48;
  const t0 = atan2(-b * sin(TILT), a * cos(TILT));
  const x = a * cos(t0) * cos(TILT) - b * sin(t0) * sin(TILT);
  const y = a * cos(t0) * sin(TILT) + b * sin(t0) * cos(TILT);
  return { x: side * x, y: side * y };
}

function head(x, y, hollow, c) {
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
  const mid = st.y + 2 * gap;
  const end = n.end ?? (n.up ? min(y - gap * 3.5, mid) : max(y + gap * 3.5, mid));
  return { x: x + e.x - (n.up ? w : 0), w, from: y + e.y, to: end };
}

function localStem(up, len) {
  const e = headEdge(up ? 1 : -1);
  const w = max(1, gap * 0.12);
  return { x: e.x - (up ? w : 0), w, from: e.y, to: up ? -len * gap : len * gap };
}

function stemRect(s) {
  rect(s.x, min(s.from, s.to), s.w, abs(s.to - s.from));
}

function drawNote(st, n, ink) {
  const x = n.x - scroll;
  const y = noteY(st, n.step);
  const c = n.c;
  stroke(ink);
  strokeWeight(max(1, gap * 0.1));
  for (let s = 10; s <= n.step; s += 2) line(x - gap, noteY(st, s), x + gap, noteY(st, s));
  for (let s = -2; s >= n.step; s -= 2) line(x - gap, noteY(st, s), x + gap, noteY(st, s));
  noStroke();
  fill(c);
  if (n.group) {
    head(x, y, n.hollow, c);
    if (n.dot) circle(x + gap * 1.1, n.step % 2 === 0 ? y - gap * 0.5 : y, gap * 0.4);
    stemRect(stem(st, n));
    drawBeams(st, n);
    return;
  }
  push();
  translate(x, y);
  if (n.weird === "spin") rotate(t * n.spin);
  if (n.weird === "giant") scale(n.big);
  drawWeird(n, c);
  pop();
}

function drawWeird(n, c) {
  const g = gap;
  const up = n.up;
  const w = max(1, g * 0.12);
  fill(c);
  noStroke();
  if (n.weird === "chord") {
    const m = n.k + 3;
    for (let i = 0; i < m; i++) head((i % 2) * g * 1.25, -i * g * 0.5, false, c);
    stemRect(localStem(true, 3.5 + m * 0.5));
    return;
  }
  if (n.weird === "shape") {
    if (n.kind === "square") rect(-g * 0.6, -g * 0.5, g * 1.2, g);
    else if (n.kind === "tri") triangle(-g * 0.7, g * 0.5, g * 0.7, g * 0.5, 0, -g * 0.7);
    else {
      beginShape();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? g * 0.35 : g * 0.8;
        vertex(cos(i * PI / 5 - HALF_PI) * r, sin(i * PI / 5 - HALF_PI) * r);
      }
      endShape(CLOSE);
    }
    const s = localStem(up, 3.5);
    stemRect(s);
    for (let f = 0; f < n.flags; f++) drawFlag(s, up, f);
    return;
  }
  if (n.weird === "melt") {
    push();
    scale(1, 1.3 + 0.8 * sin(t * 1.5 + n.ph));
    head(0, 0, n.hollow, c);
    pop();
    for (let i = 0; i < 3; i++) {
      const dy = (t * g * (1 + i * 0.4) + n.ph * 11 * (i + 1)) % (g * 7);
      ellipse(g * (-0.45 + 0.45 * i), g * 0.5 + dy, g * 0.28, g * (0.6 + 0.5 * i));
    }
    stemRect(localStem(up, 3.5));
    return;
  }
  head(0, 0, n.hollow, c);
  if (n.dot) circle(g * 1.1, n.step % 2 === 0 ? -g * 0.5 : 0, g * 0.4);
  if (n.weird === "multi") {
    for (let i = 0; i < n.k; i++) {
      push();
      rotate(map(i, 0, n.k - 1, -0.7, 0.7));
      fill(n.cs[i]);
      const s = localStem(up, 3.5 + i * 0.4);
      stemRect(s);
      drawFlag(s, up, 0);
      pop();
    }
    return;
  }
  if (n.weird === "flags") {
    const s = localStem(up, 5.5 + n.k * 0.5);
    stemRect(s);
    for (let f = 0; f < n.k + 2; f++) drawFlag(s, up, f);
    return;
  }
  if (n.weird === "wavy") {
    const s = localStem(up, 5);
    stroke(c);
    strokeWeight(w);
    noFill();
    beginShape();
    let xx = s.x + w / 2;
    for (let i = 0; i <= 24; i++) {
      const p = i / 24;
      xx = s.x + w / 2 + sin(p * 9 + t * 4 + n.ph) * g * 0.6 * p;
      vertex(xx, lerp(s.from, s.to, p));
    }
    endShape();
    noStroke();
    fill(c);
    drawFlag({ x: xx - w / 2, w, to: s.to }, up, 0);
    return;
  }
  if (n.weird === "ladder") {
    stemRect(localStem(up, 3.5));
    stroke(c);
    strokeWeight(g * 0.1);
    for (let i = 1; i <= n.k + 6; i++) {
      const yy = (up ? -1 : 1) * i * g;
      line(-g * 1.2, yy, g * 1.2, yy);
    }
    noStroke();
    return;
  }
  if (n.weird === "dots") {
    stemRect(localStem(up, 3.5));
    for (let i = 0; i < n.k + 4; i++) circle(g * (1.1 + i * 0.55), n.step % 2 === 0 ? -g * 0.5 : 0, g * 0.4 * pow(0.88, i));
    return;
  }
  const s = localStem(up, 3.5);
  stemRect(s);
  for (let f = 0; f < n.flags; f++) drawFlag(s, up, f);
}

function drawBeams(st, n) {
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
  const yAt = x => lerp(y0, y1, (x - x0) / (x1 - x0)) + (g.wave ? sin(x * 0.08 + t * 5) * gap * 0.6 : 0);
  lead.end = yAt(x0);
  for (const m of g.notes) {
    if (m === lead) continue;
    const sm = stem(st, m);
    m.end = yAt(sm.x + sm.w / 2);
  }
  const dir = n.up ? 1 : -1;
  const th = gap * 0.5 * dir;
  noStroke();
  for (let b = 0; b < g.beams + (g.wave ? 1 : 0); b++) {
    const off = b * gap * 0.75 * dir;
    fill(n.cs[b]);
    beginShape();
    for (let x = x0; x <= x1; x += 6) vertex(x, yAt(x) + off);
    vertex(x1, yAt(x1) + off);
    vertex(x1, yAt(x1) + off + th);
    for (let x = x1; x >= x0; x -= 6) vertex(x, yAt(x) + off + th);
    endShape(CLOSE);
  }
  if (g.stub) {
    const off = gap * 0.75 * dir;
    const xs = x1 - gap * 1.1;
    fill(n.cs[3]);
    quad(xs, yAt(xs) + off, x1, yAt(x1) + off, x1, yAt(x1) + off + th, xs, yAt(xs) + off + th);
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
  const c = r.c;
  push();
  translate(r.x - scroll, st.y + 2 * g);
  rotate(r.rot);
  scale(r.s);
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
  const h1 = dir * gap * (s.loop ? 4 : 1.7);
  const h2 = dir * gap * (s.loop ? 3.6 : 1.42);
  const cx1 = s.loop ? bx + (bx - ax) * 0.5 : ax + (bx - ax) * 0.3;
  const cx2 = s.loop ? ax - (bx - ax) * 0.5 : ax + (bx - ax) * 0.7;
  noStroke();
  fill(s.c);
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
