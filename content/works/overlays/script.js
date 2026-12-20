// ============================================================
// 学習: 画面全体のオーバーレイ
//
// 絵の上に重ねる 5 つの層。全部「合成モードを選んで四角か画像を重ねる」だけ。
//   1 走査線  2 ビネット  3 青緑ウォッシュ(SCREEN)  4 点々  5 反転フラッシュ(DIFFERENCE)
//
// キー操作
//   1〜5  各層の on/off
//   ← →  ウォッシュの側
//   ↑ ↓  走査線の間隔
//   f    今すぐ 1 フレーム反転
// ============================================================

let frame, scan, vig, washL;
let W, H;
const on = { scan: true, vig: true, wash: true, speck: true, flash: true };
let washSide = -1;      // -1 左から / 1 右から
let scanGap = 3;
let flashProb = 0.02;
let forceFlash = false;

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
  buildLayers();
}

// --- 本題 1: 焼いておく層 ----------------------------------------------
// 毎フレーム線を引くと 300 本近くになるので、起動時に 1 枚へ描いておき image() 1 回で済ます。
function buildLayers() {
  scan = createGraphics(W, H);
  scan.pixelDensity(1);
  scan.stroke(0, 70);
  for (let y = 0; y < H; y += scanGap) scan.line(0, y, W, y);

  // p5 にグラデーションは無いので drawingContext（生の canvas API）を使う
  vig = createGraphics(W, H);
  vig.pixelDensity(1);
  let ctx = vig.drawingContext;
  let gr = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.85);
  gr.addColorStop(0, "rgba(0,0,0,0)");
  gr.addColorStop(1, "rgba(0,0,0,0.55)");
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, W, H);

  washL = createGraphics(W, H);
  washL.pixelDensity(1);
  ctx = washL.drawingContext;
  gr = ctx.createLinearGradient(0, 0, W * 0.45, 0);
  gr.addColorStop(0, "rgba(20,150,160,0.75)");
  gr.addColorStop(1, "rgba(20,150,160,0)");
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, W, H);
}

function draw() {
  drawContent(frame);
  background(0);
  image(frame, 0, 0);

  // --- 本題 2: 層を重ねる --------------------------------------------
  if (on.wash) {
    // SCREEN は暗い所を持ち上げ、明るい所はそのまま。黒背景だけ青緑に染まる
    blendMode(SCREEN);
    push();
    if (washSide > 0) { translate(W, 0); scale(-1, 1); }  // 右側に出すなら左右反転して描く
    image(washL, 0, 0);
    pop();
    blendMode(BLEND);
  }
  if (on.speck) {
    strokeWeight(1);
    for (let k = 0; k < 140; k++) { const x = random(W), y = random(H); stroke(255, 180); line(x, y, x + random(1, 8), y); }
    for (let k = 0; k < 50; k++) { const x = random(W), y = random(H); stroke(0, 200); line(x, y, x + random(2, 12), y); }
  }
  if (on.scan) image(scan, 0, 0);
  if (on.vig) image(vig, 0, 0);
  if (on.flash && (forceFlash || random() < flashProb)) {
    // 白との差分 = 色の反転。filter(INVERT) は画素ループで遅いが、これは合成モードなので速い
    blendMode(DIFFERENCE);
    noStroke();
    fill(255);
    rect(0, 0, W, H);
    blendMode(BLEND);
    forceFlash = false;
  }

  const f = (k) => (on[k] ? "on " : "off");
  status([
    "overlays",
    `1 scanlines ${f("scan")}  gap ${scanGap}px [↑ ↓]`,
    `2 vignette  ${f("vig")}`,
    `3 wash      ${f("wash")}  side ${washSide < 0 ? "left" : "right"} [← →]`,
    `4 speckles  ${f("speck")}`,
    `5 flash     ${f("flash")}  force [f]`,
  ]);
}

// 素材: noise で揺れる白い塊と文字
function drawContent(g) {
  g.background(0);
  g.noStroke();
  g.fill(255);
  g.beginShape();
  for (let a = 0; a < TAU; a += 0.08) {
    const r = H * 0.28 * (0.8 + 0.4 * noise(cos(a) + 1, sin(a) + 1, frameCount * 0.01));
    g.vertex(W / 2 + cos(a) * r, H * 0.52 + sin(a) * r);
  }
  g.endShape(CLOSE);
  g.textSize(H * 0.08);
  g.textAlign(CENTER, CENTER);
  g.text("OVERLAY", W / 2, H * 0.14);
}

function keyPressed() {
  if (key === "1") on.scan = !on.scan;
  else if (key === "2") on.vig = !on.vig;
  else if (key === "3") on.wash = !on.wash;
  else if (key === "4") on.speck = !on.speck;
  else if (key === "5") on.flash = !on.flash;
  else if (keyCode === LEFT_ARROW) washSide = -1;
  else if (keyCode === RIGHT_ARROW) washSide = 1;
  else if (keyCode === UP_ARROW) { scanGap = min(8, scanGap + 1); buildLayers(); }
  else if (keyCode === DOWN_ARROW) { scanGap = max(2, scanGap - 1); buildLayers(); }
  else if (key === "f") forceFlash = true;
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
