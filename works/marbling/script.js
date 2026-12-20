// ============================================================
// 学習: マーブリング
//
// 流れの地に滴を落とし、全体をひずませて、縁とひびを足す。
// 1〜4 のキーで、その段までの絵に戻せる。
//
// キー操作
//   1 2 3 4   段（地 / 滴 / ひずみ / 縁とひび）
//   r         乱数の種を変える
//   h         表示を隠す
// ============================================================

const LAYERS = ["ground", "drops", "warp", "detail"];
let seed = 3, layer = 4, showStatus = true, img, ms;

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
  const t0 = performance.now();
  seedField(seed);
  const drops = makeDrops();
  img = bake(width, height, (x, y, out) => marble(x, y, drops, layer, out));
  ms = performance.now() - t0;
  redraw();
}

function draw() {
  image(img, 0, 0, width, height);
  status([`layer ${layer} ${LAYERS[layer - 1]}   [1-4]`, `seed ${seed}   [r]`, `bake ${nf(ms, 1, 0)} ms`]);
}

function keyPressed() {
  if ("1234".includes(key)) layer = Number(key);
  else if (key === "r") seed++;
  else if (key === "h") { showStatus = !showStatus; redraw(); return false; }
  else return;
  rebuild();
  return false;
}

// --- マーブル ----------------------------------------------------------
const INDIGO = [48, 62, 98], CLAY = [208, 138, 92], CREAM = [246, 236, 214];
const ROSE = [228, 178, 156], UMBER = [112, 62, 50];

// 地の色。flow の値が上がる順に並べる
const RAMP = [
  [-0.50, [84, 124, 112]], [-0.28, [122, 156, 138]], [-0.17, [176, 196, 170]], [-0.09, [226, 226, 200]],
  [0.04, [206, 216, 190]], [0.12, [150, 178, 156]], [0.17, [228, 226, 202]], [0.30, [196, 208, 182]],
  [0.36, ROSE], [0.42, [232, 228, 206]], [0.60, CREAM],
];

// 落とす順に並べる。後の滴ほど前の滴を押しのける
function makeDrops() {
  const drops = [];
  const add = (x, y, r, c) => drops.push({ x, y, r, c });
  const around = (s) => [randomGaussian(0, s * 1.25), randomGaussian(0, s)];
  for (let i = 0; i < 7; i++) add(...around(0.24), random(0.07, 0.16), INDIGO);
  for (let i = 0; i < 4; i++) add(...around(0.34), random(0.04, 0.09), CREAM);
  for (let i = 0; i < 13; i++) add(...around(0.3), random(0.025, 0.1), CLAY);
  for (let i = 0; i < 7; i++) add(...around(0.3), random(0.02, 0.06), INDIGO);
  for (let i = 0; i < 13; i++) {
    const [x, y] = around(0.32);
    const c = random([INDIGO, INDIGO, CLAY, CREAM]);
    for (let j = 0; j < 9; j++) {
      add(x + randomGaussian(0, 0.035), y + randomGaussian(0, 0.035), 0.002 + 0.016 * random() ** 2, c);
    }
  }
  return drops;
}

// 流れの値。fbm の座標を fbm でずらす（domain warping）
function flow(x, y) {
  const a = fbm(x * 1.7 + 3.1, y * 1.7, 4), b = fbm(x * 1.7, y * 1.7 + 8.7, 4);
  const c = fbm(x * 2.2 + a * 3.2, y * 2.2 + b * 3.2, 5);
  return c * 1.15 + 0.09 * Math.sin((c + a) * 26);
}

function ground(x, y, out) {
  const v = flow(x, y);
  let i = 1;
  while (i < RAMP.length - 1 && v > RAMP[i][0]) i++;
  const [v0, c0] = RAMP[i - 1], [v1, c1] = RAMP[i];
  const t = Math.min(1, Math.max(0, (v - v0) / (v1 - v0)));
  put(out, c0);
  mix(out, c1, t * t * (3 - 2 * t));
}

// layer 1: 地だけ / 2: 滴 / 3: ひずみ / 4: 縁とひび
function marble(x, y, drops, layer, out) {
  const px = x, py = y;
  if (layer >= 3) {
    const u = fbm(px * 2.6 + 5, py * 2.6, 2), v = fbm(px * 2.6, py * 2.6 + 5, 2);
    x += u * 0.16 + perlin(px * 9, py * 9) * 0.02 + fbm(px * 24, py * 24, 3) * 0.012;
    y += v * 0.16 + perlin(px * 9 + 40, py * 9) * 0.02 + fbm(px * 24 + 9, py * 24, 3) * 0.012;
  }
  if (layer >= 2) {
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      const dx = x - d.x, dy = y - d.y;
      const s = dx * dx + dy * dy, r2 = d.r * d.r;
      if (s < r2) {
        put(out, d.c);
        if (layer >= 4) finish(d, d.r - Math.sqrt(s), px, py, out);
        return;
      }
      // 遠くの小さい滴は押す量が 0.05 px 未満なので飛ばす
      if (s > r2 * 2000) continue;
      const k = Math.sqrt(1 - r2 / s);
      x = d.x + dx * k;
      y = d.y + dy * k;
    }
  }
  ground(x, y, out);
}

// 滴の内側だけの仕上げ。edge は縁からの距離
function finish(d, edge, px, py, out) {
  if (d.c === CLAY && d.r > 0.012) {
    const rim = 0.0008 + 0.006 * Math.max(0, perlin(px * 7, py * 7));
    const crack = Math.abs(fbm(px * 9 + 20, py * 9, 4));
    const where = perlin(px * 5 + 60, py * 5);
    if (edge < rim) mix(out, UMBER, 0.8);
    else if (crack < 0.05 * where * where * where + 0.008 * where) mix(out, UMBER, 0.75);
    else mix(out, ROSE, Math.max(0, perlin(px * 6, py * 6 + 30)) * 0.35);
  } else if (d.c === CREAM && edge < 0.0016) {
    put(out, CLAY);
  } else if (d.c === INDIGO && d.r > 0.05 && perlin(px * 26, py * 40 + 7) > 0.74) {
    put(out, CREAM);
  }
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
