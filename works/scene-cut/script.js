// ============================================================
// 学習: 場面カットとバッファ使い回し
//
// 「場面」オブジェクトを一定フレームごとに作り直す。
// 場面の開始時に重い描画（3 枚のバリアント）を済ませ、
// 毎フレームはそのうち 1 枚を選んで表示するだけ。
//
// キー操作
//   space  今すぐ次の場面へ
//   ↑ ↓    場面の長さの上限
//   ← →    バリアント保持の上限フレーム数
//   p      ちらつきを止める
// ============================================================

const MODES = ["fill", "outline", "dots"];
const PAPER = [238, 231, 218];

let variants = [];
let W, H;
let scene = null;
let sceneEnd = 0;
let lastMode = "";
let sceneNo = 0;
let maxLen = 140;
let maxHold = 8;
let paused = false;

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

// --- 本題 4: バッファは最初に 3 枚だけ作る --------------------------------
// p5 1.11.13 では p5.Graphics.remove() が例外を投げるので、作り捨てはリークになる。
// 場面ごとに clear() して描き直す。
function rebuild() {
  W = width;
  H = height;
  variants = [0, 1, 2].map(() => {
    const g = createGraphics(W, H);
    g.pixelDensity(1);
    return g;
  });
  scene = null;
  sceneEnd = 0;
  lastMode = "";
}

// --- 本題 1: 毎フレームは「期限が来たら作り直す」と「1 枚選んで表示」だけ ------
function draw() {
  if (frameCount >= sceneEnd) nextScene();
  background(scene.bg);
  image(pickVariant(), 0, 0);
  timeline();
  const left = sceneEnd - frameCount;
  status([
    `scene cut   scene #${sceneNo}   mode ${scene.mode}   next [space]`,
    `frames left ${left} / ${scene.len}     max len ${maxLen}   [↑ ↓]`,
    `variant ${scene.current}  hold left ${scene.hold}     max hold ${maxHold}   [← →]`,
    `flicker ${paused ? "paused" : "on"}   [p]`,
  ]);
}

// --- 本題 2: 場面を組む -------------------------------------------------
// モードは直前と違う物を選ぶ（同じ絵が続くとカットに見えない）。
// 重い描画はここで全部済ませる。
function nextScene() {
  let mode = random(MODES);
  while (mode === lastMode) mode = random(MODES);
  lastMode = mode;
  const seed = random(1000);
  variants.forEach((g, i) => renderVariant(g, mode, i, seed));
  const len = floor(random(40, maxLen));
  scene = {
    mode,
    seed,
    len,
    start: frameCount,
    bg: mode === "dots" ? PAPER : [4, 5, 8],
    hold: 0,       // pickVariant が使う状態。グローバルに散らさず場面に持たせる
    current: 0,
  };
  sceneEnd = frameCount + len;
  sceneNo++;
}

// --- 本題 3: 数コマずつ切り替える -----------------------------------------
// hold が 0 になったら次のバリアントを乱択し、2〜maxHold フレーム保持する。
function pickVariant() {
  const s = scene;
  if (paused) return variants[0];
  if (s.hold <= 0) {
    s.current = floor(random(variants.length));
    s.hold = floor(random(2, maxHold + 1));
  }
  s.hold--;
  return variants[s.current];
}

// バリアント: 同じ塊を 3 つの大きさで。ここを threshold の 3 枚などに差し替える
function renderVariant(g, mode, i, seed) {
  g.clear();
  const rf = 0.85 + i * 0.1;
  const pts = [];
  for (let a = 0; a < TAU; a += 0.06) {
    const r = H * 0.3 * rf * (0.75 + 0.5 * noise(cos(a) + 1 + seed, sin(a) + 1 + seed));
    pts.push([W / 2 + cos(a) * r, H * 0.52 + sin(a) * r]);
  }
  if (mode === "fill") {
    g.noStroke();
    g.fill(242);
    g.beginShape();
    for (const [x, y] of pts) g.vertex(x, y);
    g.endShape(CLOSE);
  } else if (mode === "outline") {
    g.noFill();
    g.stroke(242);
    g.strokeWeight(1 + i);
    g.beginShape();
    for (const [x, y] of pts) g.vertex(x, y);
    g.endShape(CLOSE);
  } else {
    g.noStroke();
    g.fill(62, 44, 28);
    for (const [x, y] of pts) g.ellipse(x + random(-3, 3), y + random(-3, 3), 3 + i);
  }
}

// 場面の進み具合と、今どのバリアントを出しているか
function timeline() {
  const p = (frameCount - scene.start) / scene.len;
  const dark = scene.mode === "dots";
  noStroke();
  fill(dark ? 0 : 255, 60);
  rect(12, H - 22, W - 24, 6);
  fill(dark ? 0 : 255, 200);
  rect(12, H - 22, (W - 24) * p, 6);
  for (let i = 0; i < 3; i++) {
    fill(dark ? 0 : 255, i === scene.current ? 230 : 60);
    rect(12 + i * 16, H - 40, 12, 10);
  }
}

function keyPressed() {
  if (key === " ") sceneEnd = frameCount;
  else if (keyCode === UP_ARROW) maxLen = min(600, maxLen + 20);
  else if (keyCode === DOWN_ARROW) maxLen = max(60, maxLen - 20);
  else if (keyCode === RIGHT_ARROW) maxHold = min(30, maxHold + 1);
  else if (keyCode === LEFT_ARROW) maxHold = max(1, maxHold - 1);
  else if (key === "p") paused = !paused;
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
