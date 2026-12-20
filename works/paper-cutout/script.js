// ============================================================
// 学習: 切り抜きの輪郭
//
// 頂点を弧で結んだ輪郭を作り、clip() で中の模様をくり抜く。
//
// キー操作
//   ← →   頂点の数
//   ↑ ↓   弧の反り
//   g     骨組み（頂点と制御点）の表示
//   r     乱数の種を変える
//   h     表示を隠す
// ============================================================

const BACK = [26, 32, 92];
const STRIPES = [[255, 214, 40], [255, 96, 48], [250, 244, 214], [40, 200, 170]];
let seed = 8, count = 10, bendScale = 1, showBones = false, showStatus = true;

function setup() {
  createCanvas(windowWidth, windowHeight);
  noLoop();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

function draw() {
  randomSeed(seed);
  const pts = makeOutline(count, bendScale);
  const s = min(width, height) * 1.2;
  background(BACK);
  push();
  translate(width / 2, height / 2);
  // --- 本題: 輪郭を clip に渡してから、四角いままの模様を描く ---
  push();
  clip(() => outlineShape(pts, s));
  drawStripes(s);
  pop();
  if (showBones) drawBones(pts, s);
  pop();
  status([
    `points ${count}   [← →]`,
    `bend x${nf(bendScale, 1, 1)}   [↑ ↓]`,
    `bones ${showBones ? "on" : "off"}   [g]`,
    `seed ${seed}   [r]`,
  ]);
}

function drawStripes(s) {
  noStroke();
  rotate(-0.5);
  const w = s * 0.045;
  for (let i = -16; i < 16; i++) {
    fill(STRIPES[(i + 16) % STRIPES.length]);
    rect(i * w, -s, w + 1, s * 2);
  }
}

function drawBones(pts, s) {
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length], c = controlOf(p, q);
    stroke(255, 170);
    line(p.x * s, p.y * s, c.x * s, c.y * s);
    line(c.x * s, c.y * s, q.x * s, q.y * s);
    noStroke();
    fill(255);
    circle(p.x * s, p.y * s, 9);
    fill(255, 60, 120);
    circle(c.x * s, c.y * s, 7);
  });
}

function keyPressed() {
  if (keyCode === LEFT_ARROW) count = max(4, count - 1);
  else if (keyCode === RIGHT_ARROW) count = min(20, count + 1);
  else if (keyCode === UP_ARROW) bendScale = min(2, bendScale + 0.2);
  else if (keyCode === DOWN_ARROW) bendScale = max(-2, bendScale - 0.2);
  else if (key === "g") showBones = !showBones;
  else if (key === "r") seed++;
  else if (key === "h") showStatus = !showStatus;
  else return;
  redraw();
  return false;
}

// --- 切り抜きの輪郭 ------------------------------------------------------
// 頂点を中心のまわりにばらつかせて並べ、隣どうしを 1 本の弧で結ぶ。
// bend が負なら内側に反り、両隣が反った頂点はトゲになる。
function makeOutline(n, bendScale) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = ((i + random(-0.28, 0.28)) / n) * TWO_PI;
    const r = random(0.25, 0.4);
    pts.push({
      x: cos(a) * r * 1.12, y: sin(a) * r * 0.95,
      bend: (random() < 0.72 ? random(-0.5, -0.22) : random(0.15, 0.35)) * bendScale,
    });
  }
  return pts;
}

// 弧の制御点。辺の中点を、外向きの法線に沿って bend × 辺の長さだけ動かす
function controlOf(p, q) {
  return { x: (p.x + q.x) / 2 + (q.y - p.y) * p.bend, y: (p.y + q.y) / 2 - (q.x - p.x) * p.bend };
}

function outlineShape(pts, s) {
  beginShape();
  vertex(pts[0].x * s, pts[0].y * s);
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length], c = controlOf(p, q);
    quadraticVertex(c.x * s, c.y * s, q.x * s, q.y * s);
  });
  endShape(CLOSE);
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
