// ============================================================
// 学習: noise の折れ線で計測器風の波形
//
// 上の 1 本: 時間 t を毎フレーム進める（参照）
// 下の 2 本: hold フレームごとにしか進めない → 「保持してから跳ぶ」
//
// キー操作
//   ↑ ↓  振幅
//   ← →  hold（1〜8）
//   [ ]  横方向の周波数
//   d    頂点の間隔（2 / 6 / 12 px）
//   s    スパイクの on/off
//   r    乱数の種を変える
// ============================================================

let W, H;
let amp = 50;
let hold = 2;
let freq = 0.21;
let dx = 6;
let speed = 0.37;
let spike = true;
let seeds = [];

function setup() {
  pixelDensity(1);
  createCanvas(windowWidth, windowHeight);
  textFont("monospace");
  frameRate(30);
  reseed();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

function reseed() {
  seeds = [random(1000), random(1000), random(1000)];
}

function draw() {
  W = width;
  H = height;
  background(6, 7, 11);
  for (let i = 0; i < 3; i++) {
    const y = H * (0.25 + 0.25 * i);
    const h = i === 0 ? 1 : hold;
    // --- 本題: 時間の進め方 ---
    // floor(frameCount / h) は h フレームの間同じ値になる。
    // だから h 枚は同じ波形が「保持」され、次のフレームで「跳ぶ」。
    const t = floor(frameCount / h) * speed;
    wave(y, seeds[i], t);
    noStroke();
    fill(140);
    textSize(10);
    text(i === 0 ? "hold 1 (reference)" : `hold ${h}`, 12, y - amp - 8);
  }
  status([
    "noise waves",
    `amp ${amp}   [↑ ↓]`,
    `hold ${hold} frames   [← →]`,
    `freq ${nf(freq, 1, 2)}   [ [ ] ]     dx ${dx}px   [d]`,
    `spike ${spike ? "on" : "off"}   [s]     reseed [r]`,
  ]);
}

// 折れ線 1 本。noise(x, t) の 2 次元目が時間。
// 1 次元で noise(x + t) にすると波が横に流れてしまい、計測器に見えない。
function wave(y, seed, t) {
  stroke(60);
  line(0, y, W, y);                           // 基線（薄く）
  stroke(225, 170);
  strokeWeight(1);
  noFill();
  beginShape();
  for (let x = 0; x <= W; x += dx) {
    let v = (noise(x * freq + seed, t) - 0.5) * 2 * amp;
    // スパイク: 別の低周波 noise が 0.7 を超えた区間だけ振幅 2.2 倍
    if (spike && noise(x * 0.05 + seed, t * 2) > 0.7) v *= 2.2;
    vertex(x, y + v);
  }
  endShape();
}

function keyPressed() {
  if (keyCode === UP_ARROW) amp = min(200, amp + 5);
  else if (keyCode === DOWN_ARROW) amp = max(5, amp - 5);
  else if (keyCode === RIGHT_ARROW) hold = min(8, hold + 1);
  else if (keyCode === LEFT_ARROW) hold = max(1, hold - 1);
  else if (key === "[") freq = max(0.01, freq / 1.3);
  else if (key === "]") freq = min(2, freq * 1.3);
  else if (key === "d") dx = { 2: 6, 6: 12, 12: 2 }[dx];
  else if (key === "s") spike = !spike;
  else if (key === "r") reseed();
  else return;
  return false;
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
