// ============================================================
// 学習: 切り紙の山並み（技法を重ねる）
//
// しわの紙 → 影つきの切り紙 → マーブル → 全体のしわ、の順に重ねる。
// 1〜4 のキーで、その段までの絵に戻せる。
//
// キー操作
//   1 2 3 4   段
//   r         乱数の種を変える
//   h         表示を隠す
// ============================================================

const STEPS = ["paper", "cut", "marble", "creases"];

// 遠い山から手前の山へ。tones は明るい順、base は稜線の高さ（画面の高さが 1）
const HILLS = [
  { base: 0.36, tones: [[236, 232, 220], [206, 214, 210], [168, 186, 188], [226, 204, 190]] },
  { base: 0.47, tones: [[226, 226, 204], [176, 194, 172], [122, 152, 138], [232, 200, 158]] },
  { base: 0.6, tones: [[244, 218, 178], [222, 164, 112], [184, 112, 78], [240, 232, 214]] },
  { base: 0.74, tones: [[222, 168, 158], [158, 84, 92], [104, 48, 66], [236, 214, 196]] },
  { base: 0.88, tones: [[150, 158, 178], [66, 78, 112], [34, 40, 68], [214, 190, 170]] },
];
const SHEET = 0.6;

let seed = 3, step = 4, showStatus = true;
let paper, creases, sun;

function setup() {
  createCanvas(windowWidth, windowHeight);
  noLoop();
  rebuild();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  rebuild();
}

function rebuild() {
  seedField(seed);
  const sheets = makePaper(11);
  paper = bake(width, height, (x, y, out) => {
    put(out, [246, 238, 224]);
    mix(out, [226, 206, 200], constrain(0.5 - y * 1.2 + fbm(x * 2, y * 2, 3) * 0.5, 0, 1));
    const k = 1 + (paperLight(x, y, sheets) - 0.5) * 0.35;
    for (let i = 0; i < 3; i++) out[i] *= k;
  });
  // 最後に全体へ掛ける層。平らな面は白のまま残す
  creases = bake(width, height, (x, y, out) => {
    const v = 255 - Math.max(0, 0.5 - paperLight(x, y, sheets)) * 120;
    put(out, [v, v, v]);
  });
  sun = random(0.25, 0.75);
  HILLS.forEach((hill, i) => {
    hill.ridge = makeRidge(hill.base);
    const drops = makeDrops();
    // 山ごとにノイズの別の場所を読ませる
    hill.img = bake(width, height * SHEET, (x, y, out) => marble(x, y, drops, hill.tones, i * 20, out));
  });
  redraw();
}

function draw() {
  image(paper, 0, 0, width, height);
  if (step >= 2) {
    paste(() => circle(sun * width, height * 0.27, height * 0.3), [252, 246, 234]);
    for (const hill of HILLS) {
      paste(() => ridgeShape(hill.ridge), hill.tones[1]);
      if (step < 3) continue;
      push();
      clip(() => ridgeShape(hill.ridge));
      image(hill.img, 0, (hill.base - 0.16) * height, width, height * SHEET);
      pop();
    }
  }
  if (step >= 4) {
    blendMode(MULTIPLY);
    image(creases, 0, 0, width, height);
    blendMode(BLEND);
  }
  status([`step ${step} ${STEPS[step - 1]}   [1-4]`, `seed ${seed}   [r]`]);
}

// 影を落として、紙が 1 枚上に乗っているように見せる
function paste(shape, c) {
  push();
  noStroke();
  fill(c);
  drawingContext.shadowColor = "rgba(50, 30, 40, 0.45)";
  drawingContext.shadowBlur = height * 0.025 * pixelDensity();
  drawingContext.shadowOffsetY = -height * 0.004 * pixelDensity();
  shape();
  pop();
}

// --- 稜線 ------------------------------------------------------------------
// 左から右へ頂点を置き、弧で結ぶ。下にたるむ弧が続くと、つなぎ目が峰になる
function makeRidge(base) {
  const pts = [];
  for (let x = -0.1; x < 1.2; x += random(0.07, 0.17)) {
    pts.push({
      x: x * width, y: (base + random(-0.09, 0.05)) * height,
      bend: random() < 0.75 ? random(-0.3, -0.12) : random(0.12, 0.28),
    });
  }
  return pts;
}

// 弧の制御点。辺の中点を、法線に沿って bend × 辺の長さだけ動かす
function controlOf(p, q) {
  return { x: (p.x + q.x) / 2 + (q.y - p.y) * p.bend, y: (p.y + q.y) / 2 - (q.x - p.x) * p.bend };
}

function ridgeShape(pts) {
  beginShape();
  vertex(pts[0].x, height * 1.1);
  vertex(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    const c = controlOf(pts[i - 1], pts[i]);
    quadraticVertex(c.x, c.y, pts[i].x, pts[i].y);
  }
  vertex(pts[pts.length - 1].x, height * 1.1);
  endShape(CLOSE);
}

// --- マーブル --------------------------------------------------------------
// 滴の色 c は tones の番号。横長の紙に広く散らす
function makeDrops() {
  const drops = [];
  const add = (x, y, r, c) => drops.push({ x, y, r, c });
  const spot = () => [random(-1.1, 1.1), random(-0.5, 0.5)];
  for (let i = 0; i < 12; i++) add(...spot(), random(0.06, 0.16), random([0, 2, 2]));
  for (let i = 0; i < 16; i++) add(...spot(), random(0.03, 0.1), random([1, 2, 3]));
  for (let i = 0; i < 9; i++) {
    const [x, y] = spot(), c = random([0, 2, 3]);
    for (let j = 0; j < 7; j++) {
      add(x + randomGaussian(0, 0.05), y + randomGaussian(0, 0.03), 0.003 + 0.014 * random() ** 2, c);
    }
  }
  return drops;
}

function marble(x, y, drops, tones, shift, out) {
  const px = x + shift, py = y;
  x += fbm(px * 2.2, py * 3, 2) * 0.26 + fbm(px * 22, py * 22, 3) * 0.008;
  y += fbm(px * 2.2 + 40, py * 3, 2) * 0.16 + fbm(px * 22 + 9, py * 22, 3) * 0.008;
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i];
    const dx = x - d.x, dy = y - d.y;
    const s = dx * dx + dy * dy, r2 = d.r * d.r;
    if (s < r2) return put(out, tones[d.c]);
    // 遠くの小さい滴は押す量が 0.05 px 未満なので飛ばす
    if (s > r2 * 2000) continue;
    const k = Math.sqrt(1 - r2 / s);
    x = d.x + dx * k;
    y = d.y + dy * k;
  }
  // 地は横に伸びた縞。地層のように見せる
  const a = fbm((x + shift) * 1.3, y * 3, 3);
  const v = Math.sin((y * 5 + a * 4) * 5) * 0.5 + 0.5;
  put(out, tones[1]);
  mix(out, tones[0], Math.max(0, v * 2 - 1));
  mix(out, tones[2], Math.max(0, 1 - v * 5) * 0.8);
  if (Math.abs(v - 0.72) < 0.05) mix(out, tones[3], 0.8);
}

function keyPressed() {
  if ("1234".includes(key)) step = Number(key);
  else if (key === "r") { seed++; rebuild(); }
  else if (key === "h") showStatus = !showStatus;
  else return;
  redraw();
  return false;
}

// --- 紙のしわ --------------------------------------------------------------
// 1 枚の紙を count 回折る。折り線は「いま紙がある場所」を必ず通るように選ぶ
function makeSheet(count, amp) {
  const a = random(TWO_PI);
  const sheet = { folds: [], mx: cos(a) * amp, my: sin(a) * amp };
  for (let i = 0; i < count; i++) {
    const b = random(TWO_PI), nx = cos(b), ny = sin(b);
    const [x, y] = foldPoint(random(-0.8, 0.8), random(-0.5, 0.5), sheet.folds);
    sheet.folds.push({ nx, ny, o: x * nx + y * ny });
  }
  return sheet;
}

// 折り線の向こう側にある点を、線対称の位置へ折り返す
function foldPoint(x, y, folds) {
  for (let i = 0; i < folds.length; i++) {
    const f = folds[i];
    const over = x * f.nx + y * f.ny - f.o;
    if (over > 0) { x -= 2 * over * f.nx; y -= 2 * over * f.ny; }
  }
  return [x, y];
}

// 粗い折りほど高く、細かい折りほど低くする
function makePaper(count) {
  return [makeSheet(ceil(count * 0.35), 0.34), makeSheet(ceil(count * 0.7), 0.22), makeSheet(count, 0.12)];
}

// 折り返した座標を一方向の坂に乗せると、平らな面が折り目でつながった高さになる
function paperHeight(x, y, sheets) {
  const u = x + perlin(x * 3, y * 3 + 50) * 0.05, v = y + perlin(x * 3 + 50, y * 3) * 0.05;
  let h = fbm(x * 2, y * 2 + 90, 2) * 0.12;
  for (const s of sheets) {
    const [a, b] = foldPoint(u, v, s.folds);
    h += a * s.mx + b * s.my;
  }
  return h;
}

// 左上からの光。隣との高さの差がそのまま明暗になる。0.5 が平らな面
function paperLight(x, y, sheets) {
  const e = 0.0015;
  const h = paperHeight(x, y, sheets);
  const hx = (paperHeight(x + e, y, sheets) - h) / e, hy = (paperHeight(x, y + e, sheets) - h) / e;
  return 0.5 + (hx * 0.6 + hy * 0.8) / Math.sqrt(1 + hx * hx + hy * hy) * 0.5;
}
// --- ノイズ ----------------------------------------------------------
// p5 の noise() は値ノイズなので、広げると格子の癖が出る。勾配ノイズを自前で持つ。
let perm;
function seedField(s) {
  randomSeed(s);
  const p = shuffle([...Array(256).keys()]);
  perm = Uint8Array.from({ length: 512 }, (_, i) => p[i & 255]);
}

function slope(h, x, y) {
  const u = h & 4 ? x : y, v = h & 4 ? y : x;
  return (h & 1 ? -u : u) + (h & 2 ? -v : v) * 0.5;
}

// おおよそ -1..1
function perlin(x, y) {
  const fx = Math.floor(x), fy = Math.floor(y);
  const X = fx & 255, Y = fy & 255;
  x -= fx; y -= fy;
  const u = x * x * x * (x * (x * 6 - 15) + 10);
  const v = y * y * y * (y * (y * 6 - 15) + 10);
  const a = perm[X] + Y, b = perm[X + 1] + Y;
  const p = slope(perm[a], x, y), q = slope(perm[b], x - 1, y);
  const r = slope(perm[a + 1], x, y - 1), s = slope(perm[b + 1], x - 1, y - 1);
  const top = p + u * (q - p), bottom = r + u * (s - r);
  return (top + v * (bottom - top)) * 1.4;
}

function fbm(x, y, octaves) {
  let sum = 0, amp = 0.5;
  for (let i = 0; i < octaves; i++) {
    sum += perlin(x, y) * amp;
    x = x * 2.03 + 17.1; y = y * 2.03 + 9.2;
    amp *= 0.5;
  }
  return sum;
}
// --- 画素ごとに色を決めて画像に焼く ------------------------------------
// f(x, y, out) の x, y は「中心が 0、短辺が 1」の座標。out に RGB を書く。
// 表示の 2 倍（上限 160 万画素）で焼いて縮めるので、境目が滑らかになる。
function bake(w, h, f) {
  const q = Math.min(2, Math.sqrt(1.6e6 / (w * h)));
  const img = createImage(Math.round(w * q), Math.round(h * q));
  const unit = Math.min(img.width, img.height);
  const out = [0, 0, 0];
  img.loadPixels();
  for (let j = 0, k = 0; j < img.height; j++) {
    for (let i = 0; i < img.width; i++, k += 4) {
      f((i - img.width / 2) / unit, (j - img.height / 2) / unit, out);
      img.pixels[k] = out[0];
      img.pixels[k + 1] = out[1];
      img.pixels[k + 2] = out[2];
      img.pixels[k + 3] = 255;
    }
  }
  img.updatePixels();
  return img;
}

function put(out, c) {
  out[0] = c[0]; out[1] = c[1]; out[2] = c[2];
}

function mix(out, c, t) {
  out[0] += (c[0] - out[0]) * t;
  out[1] += (c[1] - out[1]) * t;
  out[2] += (c[2] - out[2]) * t;
}

function status(lines) {
  if (!showStatus) return;
  push();
  textFont("monospace");
  textSize(12);
  textAlign(LEFT, TOP);
  noStroke();
  const w = max(...lines.map((t) => textWidth(t))) + 12;
  fill(0, 170);
  rect(8, 8, w, lines.length * 15 + 8);
  fill(235);
  lines.forEach((t, i) => text(t, 14, 12 + i * 15));
  pop();
}
