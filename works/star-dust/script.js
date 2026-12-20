// ============================================================
// 学習: 星屑の夜空
//
// 「帯の強さ」band(x, y) を 1 つ作り、地の色と星の密度の両方に使う。
//
// キー操作
//   b    表示（band だけ / 地の色 / 星まで）
//   ↑ ↓  星の数
//   r    乱数の種を変える
//   h    表示を隠す
// ============================================================

const VIEWS = ["band", "color", "stars"];
let seed = 5, view = 2, count = 7000, showStatus = true, img;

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
  img = bake(width, height, view === 0
    ? (x, y, out) => put(out, Array(3).fill(band(x, y) * 255))
    : skyColor);
  redraw();
}

function draw() {
  image(img, 0, 0, width, height);
  randomSeed(seed);
  if (view === 2) drawStars(width, height, count);
  status([`view ${VIEWS[view]}   [b]`, `stars ${count}   [↑ ↓]`, `seed ${seed}   [r]`]);
}

function keyPressed() {
  if (key === "b") { view = (view + 1) % 3; rebuild(); }
  else if (key === "r") { seed++; rebuild(); }
  else if (keyCode === UP_ARROW) count = min(20000, count + 1000);
  else if (keyCode === DOWN_ARROW) count = max(500, count - 1000);
  else if (key === "h") showStatus = !showStatus;
  else return;
  redraw();
  return false;
}

// --- 夜空 ----------------------------------------------------------------
// 帯の強さ 0..1。右上から左下へ斜めに走る線からの距離をノイズで崩す
function band(x, y) {
  const d = (x * 0.94 + y * 0.34 - 0.24) + fbm(x * 2 + 4, y * 2, 4) * 0.5;
  return Math.exp(-d * d * 6);
}

function skyColor(x, y, out) {
  const b = band(x, y);
  const cloud = fbm(x * 4, y * 4 + 12, 5);
  put(out, [9, 12, 48]);
  mix(out, [34, 36, 205], Math.min(1, b * 0.95 + 0.12));
  mix(out, [150, 130, 235], Math.max(0, b - 0.55) * Math.max(0, cloud + 0.12) * 2.6);
  mix(out, [5, 6, 45], Math.max(0, -cloud - 0.04) * 1.5);
  const grain = perlin(x * 420, y * 420) * 16;
  out[0] += grain * 0.6; out[1] += grain * 0.6; out[2] += grain;
}

// 細かい青白い星と、少なくて大きい黄色い星の 2 種類を別々に撒く
function drawStars(w, h, count) {
  const unit = min(w, h);
  const scatter = (n, paint) => {
    for (let i = 0; i < n;) {
      const x = random(w), y = random(h);
      const b = band((x - w / 2) / unit, (y - h / 2) / unit);
      if (random() > 0.22 + b * 0.78) continue;
      paint(x, y, unit / 640);
      i++;
    }
  };
  noStroke();
  scatter(count, (x, y, s) => {
    fill(random(150, 225), random(170, 230), 255, random(70, 230));
    const d = s * (0.8 + 1.3 * random() ** 3);
    ellipse(x, y, d, d * random(1, 1.9));
  });
  scatter(count * 0.13, (x, y, s) => {
    fill(255, random(235, 250), random(120, 190), random(170, 255));
    const d = s * (1.7 + 2.4 * random() ** 4);
    ellipse(x, y, d, d * random(1, 1.7));
  });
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
