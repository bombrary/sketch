// ============================================================
// 学習: くしゃくしゃの紙
//
// 折り目で傾きが急に変わる高さの場を作り、隣との高さの差を明暗にする。
// 高さの場は「紙を何度も折って、開く」を座標の折り返しで計算したもの。
//
// キー操作
//   v    表示（高さ / 陰影 / 色に乗せる）
//   ← →  折り目の数
//   r    乱数の種を変える
//   h    表示を隠す
// ============================================================

const VIEWS = ["height", "light", "on color"];
let seed = 2, view = 1, count = 12, showStatus = true, img;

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
  const sheets = makePaper(count), middle = paperHeight(0, 0, sheets);
  img = bake(width, height, (x, y, out) => {
    if (view === 0) return put(out, Array(3).fill(128 + (paperHeight(x, y, sheets) - middle) * 420));
    const light = paperLight(x, y, sheets);
    if (view === 1) return put(out, Array(3).fill(light * 300 + 25));
    put(out, [40, 44, 150]);
    mix(out, light > 0.5 ? [200, 200, 255] : [0, 0, 12], Math.min(1, Math.abs(light - 0.5) * 1.8));
  });
  redraw();
}

function draw() {
  image(img, 0, 0, width, height);
  status([`view ${VIEWS[view]}   [v]`, `folds ${count}   [← →]`, `seed ${seed}   [r]`]);
}

function keyPressed() {
  if (key === "v") view = (view + 1) % 3;
  else if (key === "r") seed++;
  else if (keyCode === LEFT_ARROW) count = max(0, count - 2);
  else if (keyCode === RIGHT_ARROW) count = min(30, count + 2);
  else if (key === "h") { showStatus = !showStatus; redraw(); return false; }
  else return;
  rebuild();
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
