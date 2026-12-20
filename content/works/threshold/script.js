// ============================================================
// 学習: しきい値処理 3 種（二値化・3 段ポスター・等高線）
//
// 入力は 1 枚の輝度マップ comp。全モードの入口は bri(x, y) だけ。
//
// キー操作
//   1 2 3  silhouette / poster / contour
//   ↑ ↓    主しきい値（contour では線の間隔）
//   ← →    副パラメータ（モードごとに違う。画面の表示を見る）
//   s      poster の赤の横ずれ（0 / 3 / 8）
//   r      静物の向きを変えて素材を作り直す
// ============================================================

const OCHRE = [214, 150, 48];
const YAWS = [0, 0.75, -0.75, 1.5708, -1.5708, 0.35];

let src, comp, out;
let W, H;
let mode = "poster";
let t1 = 60;        // 主しきい値（silhouette: 白黒の境、poster: 赤の境）
let hi = 140;       // poster: 白の境
let speck = 0.006;  // silhouette: 点々の率
let amp = 40;       // contour: 振幅
let gap = 6;        // contour: 線の間隔
let shift = 3;      // poster: 赤の横ずれ
let yaw = 0.75;

function setup() {
  pixelDensity(1);
  createCanvas(windowWidth, windowHeight);
  textFont("monospace");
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
  comp = createGraphics(W, H);
  out = createGraphics(W, H);
  comp.pixelDensity(1);
  out.pixelDensity(1);
  makeSource();
  render();
}

function draw() {
  image(out, 0, 0);
  const sub = {
    silhouette: `speckle ${nf(speck, 1, 3)}   [← →]`,
    poster: `hi ${hi}   [← →]    red shift ${shift}px   [s]`,
    contour: `amp ${amp}   [← →]`,
  }[mode];
  status([
    `threshold   mode ${mode}   [1 2 3]`,
    mode === "contour" ? `gap ${gap}px   [↑ ↓]` : `t ${t1}   [↑ ↓]`,
    sub,
    "new source [r]",
  ]);
}

// --- 本題 1: 輝度を読む ----------------------------------------------
// comp.pixels は [R,G,B,A,...] の 1 本の配列。(x,y) の R は (y*W + x)*4 番目。
function bri(x, y) {
  x = floor(constrain(x, 0, W - 1));
  y = floor(constrain(y, 0, H - 1));
  return comp.pixels[(y * W + x) * 4];
}

function render() {
  out.clear();
  if (mode === "silhouette") silhouette(out, t1, speck);
  if (mode === "poster") poster(out, t1, hi, shift);
  if (mode === "contour") contour(out, amp, gap);
}

// --- 本題 2: 二値化 ---------------------------------------------------
// しきい値 t より明るければ白、でなければ黒。
// 白の中に少し黒点、黒の中に少し白点を混ぜると「ビデオのノイズ」に見える。
function silhouette(g, t, speck) {
  g.loadPixels();
  for (let p = 0; p < W * H; p++) {
    const b = comp.pixels[p * 4];
    let v = b > t ? 242 : 5;
    if (b > t && random() < speck) v = 40;
    if (b <= t && random() < speck / 3) v = 200;
    const q = p * 4;
    g.pixels[q] = v;
    g.pixels[q + 1] = v;
    g.pixels[q + 2] = v;
    g.pixels[q + 3] = 255;
  }
  g.updatePixels();
}

// --- 本題 3: 3 段ポスター ---------------------------------------------
// しきい値を 2 つにして 暗い / 中 / 明るい の 3 段。中を赤、明るいを白。
// 赤の判定だけ shift px 左の輝度を見るので、赤と白の境目がずれて版ずれ風になる。
function poster(g, lo, hi, shift) {
  g.loadPixels();
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const b = bri(x, y);
      const br = bri(x - shift, y);
      let c = [10, 6, 8];
      if (br > lo) c = OCHRE;
      if (b > hi) c = [240, 236, 230];
      const q = (y * W + x) * 4;
      g.pixels[q] = c[0];
      g.pixels[q + 1] = c[1];
      g.pixels[q + 2] = c[2];
      g.pixels[q + 3] = 255;
    }
  }
  g.updatePixels();
}

// --- 本題 4: 等高線 ---------------------------------------------------
// 画素は書き換えない。gap px おきの横線を、輝度ぶん上に持ち上げる。
// 暗い所の線は薄くして、静物の外は背景に沈める。
function contour(g, amp, gap) {
  g.background(6, 7, 11);
  g.noFill();
  g.strokeWeight(1.3);
  for (let y = 0; y < H + amp; y += gap) {
    g.beginShape();
    for (let x = 0; x <= W; x += 3) {
      const b = bri(x, y);
      g.stroke(245, 248, 252, b > 6 ? 255 : 28);
      g.vertex(x, y - (b / 255) * amp + random(-0.6, 0.6));
    }
    g.endShape();
  }
}

function keyPressed() {
  if (key === "1") mode = "silhouette";
  else if (key === "2") mode = "poster";
  else if (key === "3") mode = "contour";
  else if (keyCode === UP_ARROW) { if (mode === "contour") gap = min(24, gap + 1); else t1 = min(250, t1 + 5); }
  else if (keyCode === DOWN_ARROW) { if (mode === "contour") gap = max(2, gap - 1); else t1 = max(5, t1 - 5); }
  else if (keyCode === RIGHT_ARROW) {
    if (mode === "silhouette") speck = min(0.2, speck * 1.5);
    if (mode === "poster") hi = min(250, hi + 5);
    if (mode === "contour") amp = min(200, amp + 5);
  } else if (keyCode === LEFT_ARROW) {
    if (mode === "silhouette") speck = max(0, speck / 1.5);
    if (mode === "poster") hi = max(0, hi - 5);
    if (mode === "contour") amp = max(0, amp - 5);
  }
  else if (key === "s") shift = { 0: 3, 3: 8, 8: 0 }[shift];
  else if (key === "r") { yaw = random(YAWS); makeSource(); }
  else return;
  render();
  return false;
}

// --- 素材: still-life を 1 関数に縮めたもの。本題ではない ---------------------
function makeSource() {
  const g = src;
  const R = g.height / 3.7;
  g.push();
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
  const img = g.get();
  comp.background(0);
  const sc = min((H * 0.82) / img.height, (W * 0.95) / img.width);
  comp.image(img, W / 2 - (img.width * sc) / 2, H * 0.56 - (img.height * sc) / 2, img.width * sc, img.height * sc);
  comp.loadPixels();
  noiseDetail(3, 0.55);
  const px = comp.pixels;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const q = (y * W + x) * 4;
      if (px[q] === 0) continue;
      const n = noise(x * 0.018, y * 0.018);
      const v = constrain((px[q] * (0.55 + n) - 25) * 1.35 + random(-14, 14), 0, 255);
      px[q] = v; px[q + 1] = v; px[q + 2] = v;
    }
  }
  comp.updatePixels();
  comp.loadPixels();
  noiseDetail(4, 0.5);
}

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
