// ============================================================
// 学習: 帯ずらしとバースト状態
//
// 状態変数 burst が 0 より大きい間だけ、横帯を左右にずらして copy() する。
// 「時々壊れる」感じは全部この 1 個の整数が作っている。
//
// キー操作
//   b    今すぐバーストを起こす
//   ↑ ↓  発火確率
//   ← →  帯の最大ずれ幅
//   n    帯の最大本数（2 / 5 / 8）
// ============================================================

let frame;
let W, H;
let burst = 0;       // 残りバーストフレーム数。0 以下なら平常
let prob = 0.1;      // 平常時に毎フレーム発火する確率
let maxDx = 60;      // 帯のずれ幅の上限（px）
let maxBands = 5;    // 帯の本数の上限
let history = [];    // 直近 160 フレームの 1/0

function setup() {
  pixelDensity(1);
  createCanvas(windowWidth, windowHeight);
  textFont("monospace");
  frameRate(30);
  rebuild();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  rebuild();
}

function rebuild() {
  W = width;
  H = height;
  frame = createGraphics(W, H);
  frame.pixelDensity(1);
  frame.textFont("monospace");
}

function draw() {
  drawContent(frame);

  // --- 本題: 状態機械（これで全部） ------------------------------------
  if (burst <= 0 && random() < prob) burst = floor(random(3, 9)); // 発火: 3〜8 フレーム続く
  const active = burst > 0;
  burst--;                                                        // 減衰

  background(0);
  image(frame, 0, 0);
  if (active) slices();

  history.push(active ? 1 : 0);
  if (history.length > 160) history.shift();
  timeline();
  status([
    `slice burst   burst ${max(burst + 1, 0)}   [b]`,
    `prob ${nf(prob, 1, 2)}   [↑ ↓]`,
    `max dx ${maxDx}px   [← →]     max bands ${maxBands}   [n]`,
  ]);
}

// --- 本題 2: 帯ずらし ------------------------------------------------
// copy(元, 元x, 元y, 元w, 元h, 先x, 先y, 先w, 先h)。先の w,h を元と同じにする。
function slices() {
  const n = 2 + floor(random(maxBands - 1));
  for (let k = 0; k < n; k++) {
    const y = floor(random(H));
    const h = floor(random(4, 40));
    const dx = floor(random(-maxDx, maxDx));
    copy(frame, 0, y, W, h, dx, y, W, h);
  }
}

// 状態の可視化。赤 = バースト中だったフレーム
function timeline() {
  const x0 = 12;
  const w = (W - 24) / 160;
  noStroke();
  for (let i = 0; i < history.length; i++) {
    fill(history[i] ? color(220, 40, 40) : color(40));
    rect(x0 + i * w, H - 26, w - 1, 12);
  }
  fill(140);
  textSize(10);
  text("burst history (160 frames)", x0, H - 32);
}

// 素材: 縞と回る針と文字。帯ずれが分かるように横縞を多めに
function drawContent(g) {
  g.background(0);
  g.noStroke();
  for (let y = 0; y < H; y += 24) {
    g.fill(y % 48 === 0 ? 70 : 30);
    g.rect(0, y, W, 12);
  }
  g.fill(255);
  g.ellipse(W / 2, H / 2, H * 0.4);
  g.stroke(0);
  g.strokeWeight(4);
  const a = frameCount * 0.05;
  g.line(W / 2, H / 2, W / 2 + cos(a) * H * 0.18, H / 2 + sin(a) * H * 0.18);
  g.noStroke();
  g.fill(255);
  g.textSize(H * 0.08);
  g.textAlign(CENTER, CENTER);
  g.text("SLICE", W / 2, H * 0.14);
}

function keyPressed() {
  if (key === "b") burst = 8;
  else if (keyCode === UP_ARROW) prob = min(1, prob + 0.02);
  else if (keyCode === DOWN_ARROW) prob = max(0, prob - 0.02);
  else if (keyCode === RIGHT_ARROW) maxDx = min(300, maxDx + 10);
  else if (keyCode === LEFT_ARROW) maxDx = max(0, maxDx - 10);
  else if (key === "n") maxBands = { 2: 5, 5: 8, 8: 2 }[maxBands];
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
