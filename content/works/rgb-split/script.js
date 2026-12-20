// ============================================================
// 学習: RGB ずれ（tint 版と multiply 版）
//
// 同じ見た目を 2 つの方法で作って、1 フレームの処理時間を比べる。
//   tint 版:     tint(255,0,0) + image()
//   multiply 版: 作業バッファに MULTIPLY で真っ赤な rect → R だけ残る → ADD で重ねる
//
// 計測（p5 1.11.13、1024×768、30 フレーム平均、GPU 同期込み）
//   none 0.36 ms / multiply 0.79 ms / tint 2.00 ms
// 作った当初は「2D の tint は JS の画素ループで数 fps に落ちる」と思い込んでいたが、
// 1.11 の tint は内部で luminosity → color → multiply → destination-in の
// canvas 合成でできていて（p5.Renderer2D._getTintedImageCanvas）、画素ループではない。
// 自前の channel() は合成 2 回で済むぶん 2.5 倍ほど軽いが、どちらも 30 fps には余裕。
// 学び: 遅いと思ったら計測する。
//
// キー操作
//   m    方式を切り替える（none → tint → multiply）
//   ↑ ↓  ずれ幅
//   t    3 方式の処理時間を計測して表示
// ============================================================

let frame, chan;
let W, H;
let method = "multiply";
let shift = 6;
let fpsAvg = 30;
let timing = null;

function setup() {
  pixelDensity(1);
  createCanvas(windowWidth, windowHeight);
  textFont("monospace");
  frameRate(60);
  rebuild();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  rebuild();
}

function rebuild() {
  W = width;
  H = height;
  frame = createGraphics(W, H);   // 完成した絵をいったんここに描く
  chan = createGraphics(W, H);    // 1 成分だけ残すための作業バッファ
  frame.pixelDensity(1);
  chan.pixelDensity(1);
  frame.textFont("monospace");
}

function draw() {
  drawContent(frame);
  background(0);
  if (method === "none") {
    image(frame, 0, 0);
  } else if (method === "tint") {
    // p5 に任せる版。内部では tintCanvas に合成 4〜5 回
    blendMode(ADD);
    tint(255, 0, 0); image(frame, shift, 0);
    tint(0, 255, 0); image(frame, 0, 0);
    tint(0, 0, 255); image(frame, -shift, 0);
    noTint();
    blendMode(BLEND);
  } else {
    // --- 本題: 成分ごとに取り出して ADD で重ねる ---
    // ぴったり重なった所は R+G+B で元の色に戻り、ずれた縁だけ色が分かれる
    blendMode(ADD);
    image(channel([255, 0, 0]), shift, 0);
    image(channel([0, 255, 0]), 0, 0);
    image(channel([0, 0, 255]), -shift, 0);
    blendMode(BLEND);
  }
  fpsAvg = lerp(fpsAvg, frameRate(), 0.05);
  const lines = [
    `rgb split   method ${method}   [m]`,
    `shift ${shift}px   [↑ ↓]`,
    `fps ${nf(fpsAvg, 2, 1)}  (タブが裏だと落ちる。比較は [t] の同期計測で)`,
  ];
  if (timing) {
    lines.push(`measured: none ${nf(timing.none, 1, 2)} / tint ${nf(timing.tint, 1, 2)} / multiply ${nf(timing.multiply, 1, 2)} ms/frame`);
  } else {
    lines.push("measure [t]");
  }
  status(lines);
}

// --- 本題: multiply で 1 成分だけ残す --------------------------------
// (R,G,B) × (255,0,0) / 255 = (R,0,0)。G と B は 0 になり R だけ残る。
// 全部 canvas の合成モードなので GPU が処理する。
function channel(c) {
  chan.blendMode(BLEND);
  chan.image(frame, 0, 0);
  chan.blendMode(MULTIPLY);
  chan.noStroke();
  chan.fill(c);
  chan.rect(0, 0, W, H);
  return chan;
}

// --- 計測: redraw() を同期で 30 回回し、getImageData で GPU の完了を待つ ------
// rAF の fps は裏タブや他の負荷で変わるので、比較はこちらで見る。
function measure() {
  const out = {};
  const keep = method;
  for (const m of ["none", "tint", "multiply"]) {
    method = m;
    redraw();
    drawingContext.getImageData(0, 0, 1, 1);
    const t0 = performance.now();
    for (let i = 0; i < 30; i++) redraw();
    drawingContext.getImageData(0, 0, 1, 1);
    out[m] = (performance.now() - t0) / 30;
  }
  method = keep;
  return out;
}

// 素材: 動きのある白い図形と文字
function drawContent(g) {
  g.background(0);
  g.noStroke();
  g.fill(255);
  const cx = W / 2 + sin(frameCount * 0.03) * W * 0.25;
  g.ellipse(cx, H * 0.48, H * 0.42);
  g.rect(W * 0.1, H * 0.82, W * 0.8, 5);
  g.textSize(H * 0.09);
  g.textAlign(CENTER, CENTER);
  g.text("RGB SPLIT", W / 2, H * 0.15);
  g.stroke(255, 120);
  g.strokeWeight(1);
  for (let i = 0; i < 6; i++) {
    const y = H * 0.3 + i * 12;
    g.line(W * 0.05, y, W * 0.3, y);
    g.line(W * 0.7, y, W * 0.95, y);
  }
}

function keyPressed() {
  if (key === "m") method = { none: "tint", tint: "multiply", multiply: "none" }[method];
  else if (keyCode === UP_ARROW) shift = min(60, shift + 2);
  else if (keyCode === DOWN_ARROW) shift = max(0, shift - 2);
  else if (key === "t") timing = measure();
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
