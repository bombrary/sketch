const PAPER = "#D8BE86";
const INK = "#2A1E14";
const PIGMENTS = ["#9E3A22", "#24518A", "#3B7458", "#C2912E"];
const STAVES = 4;
const SPEED = 45;
const ADV = { 0.5: 0.62, 1: 1, 1.5: 1.3, 2: 1.7, 3: 2.3 };

let staves = [];
let gap;
let scroll = 0;
let paper;

function setup() {
  createCanvas(windowWidth, windowHeight);
  build();
}

function build() {
  gap = constrain(min(width, height) * 0.022, 7, 18);
  scroll = 0;
  staves = [];
  makePaper();
  const span = 11 * gap;
  const top = height / 2 - ((STAVES - 1) * span + 4 * gap) / 2;
  for (let i = 0; i < STAVES; i++) {
    const style = { w: random(0.1, 0.18), round: random() < 0.5, slant: random(-0.25, 0.25) };
    const alphabet = [];
    for (let k = 0; k < 7; k++) alphabet.push(makeGlyph(style, floor(k / 2.5)));
    alphabet.sort((a, b) => a.parts.length - b.parts.length);
    staves.push({
      i,
      y: top + i * span,
      style,
      alphabet,
      clef: makeGlyph({ w: style.w * 1.3, round: style.round, slant: style.slant }, 3),
      marks: [],
      links: [],
      bars: [],
      cursor: gap * 6,
      step: floor(random(1, 8)),
      beat: 0,
      link: null,
    });
  }
}

function makeGlyph(style, extra) {
  const parts = [];
  const heads = ["disc", "diamond", "square", "tri", "ring", "bar", "cross"];
  parts.push({ k: random(heads), x: 0, y: 0, s: random(0.75, 1.15) });
  const stem = random() < 0.72;
  const up = random() < 0.5 ? -1 : 1;
  const h = random(2, 3.6);
  if (stem) {
    parts.push({ k: "stem", x: random([-0.5, 0.5]) * (style.round ? 0.9 : 1), y: 0, h: h * up });
    const n = floor(random(1, 3 + (extra || 0)));
    for (let d = 0; d < n; d++) {
      const yy = h * up * random(0.4, 1);
      const deco = random(["hook", "flag", "tick", "cross", "dot", "ring", "zig", "cap"]);
      parts.push({ k: deco, x: parts[1].x, y: -yy, s: random(0.5, 1), dir: random([-1, 1]), up });
    }
  } else {
    const n = floor(random(1, 3 + (extra || 0)));
    for (let d = 0; d < n; d++) {
      parts.push({ k: random(["dot", "dots", "ring", "tick", "zig", "under", "over"]), x: random(-1.2, 1.2), y: random(-1.2, 1.2), s: random(0.4, 0.9), dir: random([-1, 1]), up: 1 });
    }
  }
  if (random() < 0.3) parts.push({ k: "dots", x: 1.1, y: 0, s: 0.4, n: floor(random(1, 4)) });
  return { parts, mirror: random() < 0.2 };
}

function draw() {
  const dt = min(deltaTime, 100) * 0.001;
  scroll += SPEED * dt;
  image(paper, 0, 0, width, height);
  for (const st of staves) {
    fillStaff(st);
    drawStaff(st);
  }
}

function fillStaff(st) {
  while (st.cursor - scroll < width + gap * 12) {
    if (st.beat >= 4) {
      st.bars.push({ x: st.cursor, kind: random() < 0.15 ? 2 : 1 });
      st.cursor += gap * 2.2;
      st.beat -= 4;
    }
    const left = 4 - st.beat;
    const menu = [
      [0.5, 1, () => addMark(st, 1)],
      [0.18, 2, () => addMark(st, 2)],
      [0.06, 3, () => addMark(st, 3)],
      [0.3, 1, () => addLink(st, [addMark(st, 0.5), addMark(st, 0.5)])],
      [0.14, 2, () => addLink(st, [addMark(st, 0.5), addMark(st, 0.5), addMark(st, 0.5), addMark(st, 0.5)])],
      [0.12, 2, () => addLink(st, [addMark(st, 1.5), addMark(st, 0.5)])],
      [0.1, 1, () => addStack(st, 1)],
      [0.1, 1, () => addGapMark(st, 1)],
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

function addMark(st, dur) {
  st.step = constrain(st.step + random([-3, -2, -1, -1, 0, 1, 1, 2, 3]), -2, 10);
  const scale = (dur >= 2 ? 1.25 : 1) * (0.6 + pow(random(), 3) * 2.8);
  const lo = scale > 1.6 ? 3 : 0;
  const hi = scale < 0.9 ? 4 : 7;
  const m = {
    x: st.cursor,
    step: st.step,
    glyph: random() < 0.12 ? makeGlyph(st.style, scale > 1.6 ? 2 : 0) : st.alphabet[floor(random(lo, hi))],
    scale,
    wt: random(0.7, 1.6),
    accent: random() < 0.18 ? random(["^", "v", "o", "~", "|"]) : null,
    color: random() < 0.14 ? random(PIGMENTS) : INK,
    stack: null,
  };
  st.marks.push(m);
  st.cursor += gap * 5.5 * ADV[dur];
  st.beat += dur;
  return m;
}

function addStack(st, dur) {
  const m = addMark(st, dur);
  m.stack = [];
  const n = floor(random(1, 3));
  for (let k = 0; k < n; k++) m.stack.push({ step: m.step + (k + 1) * random([2, 3, 4]), glyph: random(st.alphabet) });
}

function addGapMark(st, dur) {
  st.bars.push({ x: st.cursor + gap * 1.5, kind: 3, shape: floor(random(4)) });
  st.cursor += gap * 5.5 * ADV[dur];
  st.beat += dur;
}

function addLink(st, marks) {
  let sum = 0;
  for (const m of marks) sum += m.step;
  const up = sum / marks.length < 4;
  st.links.push({ marks, up, kind: floor(random(3)), n: floor(random(1, 3)) });
}

function noteY(st, step) {
  return st.y + 4 * gap - step * gap * 0.5;
}

function drawStaff(st) {
  stroke(INK);
  strokeWeight(max(1, gap * 0.08));
  for (let i = 0; i < 5; i++) line(0, st.y + i * gap, width, st.y + i * gap);
  for (const b of st.bars) drawBar(st, b);
  for (const l of st.links) drawLink(st, l);
  for (const m of st.marks) drawMark(st, m);
  image(paper, 0, st.y - gap * 3, gap * 5, gap * 10, 0, st.y - gap * 3, gap * 5, gap * 10);
  stroke(INK);
  strokeWeight(max(1, gap * 0.08));
  for (let i = 0; i < 5; i++) line(gap * 1.2, st.y + i * gap, gap * 5, st.y + i * gap);
  drawGlyph(st.clef, gap * 3, st.y + 2 * gap, gap * 1.5, INK, st.style, 1.1);
  st.marks = st.marks.filter(m => m.x - scroll > -gap * 10);
  st.bars = st.bars.filter(b => b.x - scroll > -gap * 10);
  st.links = st.links.filter(l => l.marks[l.marks.length - 1].x - scroll > -gap * 10);
}

function drawBar(st, b) {
  const x = b.x - scroll;
  const g = gap;
  stroke(INK);
  if (b.kind === 1) {
    strokeWeight(max(1, g * 0.14));
    line(x, st.y, x, st.y + 4 * g);
  } else if (b.kind === 2) {
    strokeWeight(max(1, g * 0.12));
    line(x - g * 0.3, st.y, x - g * 0.3, st.y + 4 * g);
    strokeWeight(max(1, g * 0.3));
    line(x + g * 0.25, st.y, x + g * 0.25, st.y + 4 * g);
  } else {
    strokeWeight(max(1, g * 0.12));
    const y = st.y + 2 * g;
    if (b.shape === 0) {
      noFill();
      rect(x - g * 0.6, y - g * 0.5, g * 1.2, g, g * 0.2);
    } else if (b.shape === 1) {
      line(x - g * 0.7, y - g * 0.7, x + g * 0.7, y + g * 0.7);
      line(x - g * 0.7, y + g * 0.7, x + g * 0.7, y - g * 0.7);
    } else if (b.shape === 2) {
      noFill();
      beginShape();
      for (let k = 0; k <= 8; k++) vertex(x - g * 0.8 + k * g * 0.2, y + (k % 2 ? -g * 0.4 : g * 0.4));
      endShape();
    } else {
      noStroke();
      fill(INK);
      for (let k = 0; k < 3; k++) circle(x, y - g + k * g, g * 0.28);
    }
  }
}

function drawLink(st, l) {
  const g = gap;
  const dir = l.up ? -1 : 1;
  const first = l.marks[0];
  const last = l.marks[l.marks.length - 1];
  const x0 = first.x - scroll - g * 0.3;
  const x1 = last.x - scroll + g * 0.3;
  let ext = 0;
  for (const m of l.marks) ext = max(ext, l.up ? (4 - m.step) : (m.step - 4));
  const y = noteY(st, 4) + dir * g * (2.2 + max(0, ext) * 0.5);
  stroke(INK);
  strokeWeight(max(1, g * 0.12));
  noFill();
  if (l.kind === 0) {
    for (let k = 0; k < l.n; k++) line(x0, y + dir * k * g * 0.4, x1, y + dir * k * g * 0.4);
    line(x0, y, x0, y - dir * g * 0.6);
    line(x1, y, x1, y - dir * g * 0.6);
  } else if (l.kind === 1) {
    beginShape();
    for (let x = x0; x <= x1; x += g * 0.35) vertex(x, y + dir * (((x - x0) / (g * 0.35)) % 2 ? g * 0.3 : 0));
    endShape();
  } else {
    bezier(x0, y - dir * g * 0.5, x0, y + dir * g * 0.8, x1, y + dir * g * 0.8, x1, y - dir * g * 0.5);
    noStroke();
    fill(INK);
    circle((x0 + x1) / 2, y + dir * g * 0.55, g * 0.3);
  }
  for (const m of l.marks) {
    const mx = m.x - scroll;
    strokeWeight(max(1, g * 0.08));
    stroke(INK);
    noFill();
    line(mx, y, mx, y - dir * g * 0.4);
  }
}

function drawMark(st, m) {
  const x = m.x - scroll;
  const y = noteY(st, m.step);
  const c = m.color;
  stroke(c);
  strokeWeight(max(1, gap * 0.1));
  for (let s = 10; s <= m.step; s += 2) line(x - gap, noteY(st, s), x + gap, noteY(st, s));
  for (let s = -2; s >= m.step; s -= 2) line(x - gap, noteY(st, s), x + gap, noteY(st, s));
  drawGlyph(m.glyph, x, y, gap * 0.62 * m.scale, c, st.style, m.wt);
  if (m.stack) for (const s of m.stack) drawGlyph(s.glyph, x, noteY(st, s.step), gap * 0.62, c, st.style, m.wt);
  if (m.accent) drawAccent(m.accent, x, st.y - gap * 1.6 - (m.step > 8 ? gap : 0), c);
}

function drawAccent(kind, x, y, c) {
  const g = gap;
  stroke(c);
  strokeWeight(max(1, g * 0.12));
  noFill();
  if (kind === "^") {
    line(x - g * 0.4, y + g * 0.3, x, y - g * 0.3);
    line(x, y - g * 0.3, x + g * 0.4, y + g * 0.3);
  } else if (kind === "v") {
    line(x - g * 0.4, y - g * 0.3, x, y + g * 0.3);
    line(x, y + g * 0.3, x + g * 0.4, y - g * 0.3);
  } else if (kind === "o") {
    circle(x, y, g * 0.5);
  } else if (kind === "~") {
    bezier(x - g * 0.6, y, x - g * 0.2, y - g * 0.6, x + g * 0.2, y + g * 0.6, x + g * 0.6, y);
  } else {
    line(x, y - g * 0.4, x, y + g * 0.4);
    line(x - g * 0.3, y + g * 0.4, x + g * 0.3, y + g * 0.4);
  }
}

function drawGlyph(gl, x, y, u, c, style, wt) {
  const ctx = drawingContext;
  ctx.save();
  ctx.translate(x, y);
  ctx.transform(1, 0, style.slant, 1, 0, 0);
  if (gl.mirror) ctx.scale(-1, 1);
  ctx.strokeStyle = c;
  ctx.fillStyle = c;
  ctx.lineCap = style.round ? "round" : "butt";
  ctx.lineJoin = style.round ? "round" : "miter";
  const w = max(1, u * style.w * 1.6 * (wt || 1));
  for (const p of gl.parts) drawPart(ctx, p, u, w);
  ctx.restore();
}

function drawPart(ctx, p, u, w) {
  const px = p.x * u;
  const py = p.y * u;
  const s = (p.s || 1) * u;
  ctx.lineWidth = w;
  ctx.beginPath();
  switch (p.k) {
    case "disc":
      ctx.ellipse(px, py, s * 1.05, s * 0.78, -0.35, 0, TWO_PI);
      ctx.fill();
      break;
    case "diamond":
      ctx.moveTo(px, py - s);
      ctx.lineTo(px + s * 0.8, py);
      ctx.lineTo(px, py + s);
      ctx.lineTo(px - s * 0.8, py);
      ctx.closePath();
      ctx.fill();
      break;
    case "square":
      ctx.rect(px - s * 0.75, py - s * 0.75, s * 1.5, s * 1.5);
      ctx.fill();
      break;
    case "tri":
      ctx.moveTo(px, py - s * 0.95);
      ctx.lineTo(px + s * 0.9, py + s * 0.7);
      ctx.lineTo(px - s * 0.9, py + s * 0.7);
      ctx.closePath();
      ctx.fill();
      break;
    case "ring":
      ctx.lineWidth = w * 1.2;
      ctx.ellipse(px, py, s * 0.85, s * 0.85, 0, 0, TWO_PI);
      ctx.stroke();
      break;
    case "bar":
      ctx.rect(px - s * 1.1, py - s * 0.35, s * 2.2, s * 0.7);
      ctx.fill();
      break;
    case "cross":
      ctx.lineWidth = w * 1.3;
      ctx.moveTo(px - s * 0.8, py - s * 0.8);
      ctx.lineTo(px + s * 0.8, py + s * 0.8);
      ctx.moveTo(px - s * 0.8, py + s * 0.8);
      ctx.lineTo(px + s * 0.8, py - s * 0.8);
      ctx.stroke();
      break;
    case "stem":
      ctx.lineWidth = w;
      ctx.moveTo(px, py);
      ctx.lineTo(px, py - p.h * u);
      ctx.stroke();
      break;
    case "hook":
      ctx.arc(px + p.dir * s * 0.9, py, s * 0.9, p.dir > 0 ? PI : 0, p.dir > 0 ? PI + HALF_PI * p.up : HALF_PI * -p.up, p.dir > 0 ? p.up < 0 : p.up > 0);
      ctx.stroke();
      break;
    case "flag":
      ctx.moveTo(px, py);
      ctx.bezierCurveTo(px + p.dir * s * 1.6, py + s * 0.4 * -p.up, px + p.dir * s * 0.4, py + s * 1.4 * -p.up, px + p.dir * s * 1.2, py + s * 2.2 * -p.up);
      ctx.stroke();
      break;
    case "tick":
      ctx.moveTo(px - s * 0.9, py);
      ctx.lineTo(px + s * 0.9, py);
      ctx.stroke();
      break;
    case "cap":
      ctx.moveTo(px - s * 0.8, py);
      ctx.lineTo(px + s * 0.8, py);
      ctx.moveTo(px - s * 0.8, py - p.up * s * 0.45);
      ctx.lineTo(px + s * 0.8, py - p.up * s * 0.45);
      ctx.stroke();
      break;
    case "dot":
      ctx.arc(px + p.dir * s * 0.9, py, s * 0.3, 0, TWO_PI);
      ctx.fill();
      break;
    case "dots":
      for (let k = 0; k < (p.n || 2); k++) {
        ctx.moveTo(px + k * s * 0.9 + s * 0.3, py);
        ctx.arc(px + k * s * 0.9, py, s * 0.3, 0, TWO_PI);
      }
      ctx.fill();
      break;
    case "zig":
      ctx.moveTo(px - s, py);
      ctx.lineTo(px - s * 0.5, py - s * 0.5);
      ctx.lineTo(px, py);
      ctx.lineTo(px + s * 0.5, py - s * 0.5);
      ctx.lineTo(px + s, py);
      ctx.stroke();
      break;
    case "under":
      ctx.moveTo(px - s, py + s * 1.4);
      ctx.lineTo(px + s, py + s * 1.4);
      ctx.stroke();
      break;
    case "over":
      ctx.arc(px, py - s * 1.3, s * 0.7, PI, TWO_PI);
      ctx.stroke();
      break;
    default:
      break;
  }
}

function makePaper() {
  paper = createGraphics(width, height);
  paper.pixelDensity(1);
  paper.background(PAPER);
  paper.noStroke();
  const n = ceil(height / 3);
  for (let i = 0; i < n; i++) {
    const y = i * 3 + random(-1, 1);
    paper.fill(random() < 0.5 ? 255 : 60, random(6, 22));
    paper.rect(0, y, width, random(1, 3));
  }
  const m = ceil(width / 4);
  for (let i = 0; i < m; i++) {
    const x = i * 4 + random(-1, 1);
    paper.fill(random() < 0.5 ? 255 : 60, random(3, 12));
    paper.rect(x, 0, random(1, 3), height);
  }
  for (let i = 0; i < 30; i++) {
    const cx = random(width);
    const cy = random(height);
    for (let k = 0; k < 6; k++) {
      paper.fill(90, 50, 20, random(3, 7));
      paper.ellipse(cx + random(-60, 60), cy + random(-30, 30), random(60, 240), random(30, 130));
    }
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  build();
}
