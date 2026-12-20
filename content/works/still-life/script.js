// ============================================================
// 学習: 静物の素材とノイズ焼き込み
//
// 左: WEBGL で描いたそのままの静物
// 右: ノイズと粒子を焼き込んだ輝度マップ（threshold・scribble・hud-tiles の入力になる）
//
// キー操作
//   ← →  静物の向き（yaw）
//   ↑ ↓  ノイズの強さ（0〜2）
//   [ ]  ノイズの周波数（小さいほど大きなむら）
//   g    粒子（画素ごとの乱数）の on/off
//   r    乱数の種を変える
// ============================================================

let src;          // WEBGL のオフスクリーン。静物はここに描く
let raw, rough;   // 左右の表示用 2D バッファ
let W, H;
let yaw = 0.75;
let noiseAmt = 1.0;
let noiseFreq = 0.018;
let grainOn = true;

function setup() {
  pixelDensity(1);
  createCanvas(windowWidth, windowHeight);
  textFont("monospace");
  // WEBGL の createGraphics は作るたびに GL コンテキストを 1 つ消費する。
  // p5 1.11 では remove() が例外を投げて解放できないので、1 回だけ作って使い回す。
  src = createGraphics(floor(windowHeight * 0.9), floor(windowHeight * 1.05), WEBGL);
  src.pixelDensity(1);
  rebuild();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  rebuild();
}

function rebuild() {
  W = width;
  H = height;
  raw = createGraphics(floor(W / 2), H);
  rough = createGraphics(floor(W / 2), H);
  raw.pixelDensity(1);
  rough.pixelDensity(1);
  render();
}

function render() {
  const img = renderStillLife(src, yaw);
  place(raw, img);
  place(rough, img);
  rough.loadPixels();
  roughen(rough, noiseAmt, noiseFreq, grainOn ? 14 : 0);
}

function draw() {
  background(0);
  image(raw, 0, 0);
  image(rough, W / 2, 0);
  stroke(90);
  line(W / 2, 0, W / 2, H);
  status([
    "still life",
    `yaw ${nf(yaw, 1, 2)}   [← →]`,
    `noise amount ${nf(noiseAmt, 1, 1)}   [↑ ↓]`,
    `noise freq ${nf(noiseFreq, 1, 3)}   [ [ ] ]`,
    `grain ${grainOn ? "on" : "off"}   [g]`,
    "reseed [r]",
  ]);
}

// --- 静物を 1 枚描いて p5.Image で返す -------------------------------
// 花瓶（円柱・球・トーラス）＋果実（球）＋箱（直方体）を台に載せただけ。
// 光は左上からの強い 1 灯と、反対側の弱い 1 灯。specularMaterial は使わない
// （輝度マップにしたとき白い点が別の模様に見えてしまう）。
function renderStillLife(g, yaw) {
  const R = g.height / 3.7;
  g.push();                       // translate/rotate を次回に持ち越さない
  g.background(0);
  g.noStroke();
  g.ambientLight(30);
  g.directionalLight(255, 255, 255, -0.6, 0.45, -0.65);
  g.directionalLight(45, 45, 45, 0.9, -0.1, -0.3);
  g.translate(0, R * 0.2, 0);
  g.rotateY(yaw);
  g.fill(200);
  // 花瓶: 胴（円柱）＋肩（潰した球）＋首（細い円柱）＋口（横にしたトーラス）
  g.push(); g.translate(-R * 0.55, R * 0.1, 0);
  g.push(); g.translate(0, R * 0.2, 0); g.cylinder(R * 0.42, R * 1.1, 32, 1); g.pop();
  g.push(); g.translate(0, -R * 0.25, 0); g.ellipsoid(R * 0.42, R * 0.22, R * 0.42, 32, 16); g.pop();
  g.push(); g.translate(0, -R * 0.6, 0); g.cylinder(R * 0.16, R * 0.7, 24, 1); g.pop();
  g.push(); g.translate(0, -R * 0.95, 0); g.rotateX(HALF_PI); g.torus(R * 0.2, R * 0.05, 24, 12); g.pop();
  g.pop();
  g.push(); g.translate(R * 0.55, R * 0.6, R * 0.45); g.sphere(R * 0.32, 32, 24); g.pop();                 // 果実
  g.push(); g.translate(R * 0.75, R * 0.45, -R * 0.7); g.rotateY(0.6); g.box(R * 0.7, R * 0.95, R * 0.5); g.pop(); // 箱
  g.fill(150);
  g.push(); g.translate(0, R * 0.95, 0); g.box(R * 3.2, R * 0.08, R * 2.2); g.pop();                       // 台
  g.pop();
  return g.get();
}

// --- 画像を 2D バッファに収めて置く -----------------------------------
function place(g, img) {
  g.background(0);
  const sc = min((g.height * 0.82) / img.height, (g.width * 0.95) / img.width);
  const w = img.width * sc;
  const h = img.height * sc;
  g.image(img, g.width / 2 - w / 2, g.height * 0.56 - h / 2, w, h);
}

// --- ノイズと粒子を焼き込む（ここが本題） -------------------------------
// g.pixels は [R,G,B,A, R,G,B,A, ...] の 1 本の配列。(x, y) の R は (y*w + x)*4 番目。
// 静物は灰色なので R だけ見れば輝度になる。
//   amt   ノイズの強さ。0 なら b*1、1 なら b*(0.55+n) で元の式と同じ
//   freq  noise() に渡す座標の倍率。小さいほどむらが大きい
//   grain 画素ごとの一様乱数の幅。これが縁のぎざぎざと点々を作る
function roughen(g, amt, freq, grain) {
  const px = g.pixels;
  const w = g.width;
  const h = g.height;
  noiseDetail(3, 0.55);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const q = (y * w + x) * 4;
      const b = px[q];
      if (b === 0) continue;                       // 背景は触らない
      const n = noise(x * freq, y * freq);         // 0〜1 の滑らかなむら
      let v = b * (1 - amt * 0.45 + amt * n);      // むらを掛ける
      v = (v - 25) * 1.35;                         // コントラストを上げる
      v += random(-grain, grain);                  // 粒子
      v = constrain(v, 0, 255);
      px[q] = v;
      px[q + 1] = v;
      px[q + 2] = v;
    }
  }
  g.updatePixels();
  noiseDetail(4, 0.5);
}

function keyPressed() {
  if (keyCode === LEFT_ARROW) yaw -= 0.15;
  else if (keyCode === RIGHT_ARROW) yaw += 0.15;
  else if (keyCode === UP_ARROW) noiseAmt = min(2, noiseAmt + 0.1);
  else if (keyCode === DOWN_ARROW) noiseAmt = max(0, noiseAmt - 0.1);
  else if (key === "[") noiseFreq = max(0.002, noiseFreq * 0.8);
  else if (key === "]") noiseFreq = min(0.2, noiseFreq * 1.25);
  else if (key === "g") grainOn = !grainOn;
  else if (key === "r") { randomSeed(floor(random(1e6))); noiseSeed(floor(random(1e6))); }
  else return;
  render();
  return false;
}

// --- 画面左上の状態表示（全学習で共通の小道具） -------------------------
function status(lines) {
  push();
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
