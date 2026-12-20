// ============================================================
// 学習: HUD タイル（切り抜き＋座標ラベル＋線）
//
// 「解析している風」の正体は 3 点セット:
//   元画像から get() で切り抜いた小さなタイル / 座標の文字 / サンプル点から箱への線
//
// キー操作
//   ↑ ↓  部品の数
//   f    ちらつきの on/off
//   l    凡例への線の on/off
//   t    タイルへの色乗せの on/off
//   r    部品の位置を引き直す
// ============================================================

const TINTS = ["#5EF08A", "#A8FFC2", "#2FBF63", "#D9FFE4"];
const HEX = "0123456789ABCDEF";

let src, comp, bg;
let W, H;
let els = [];
let count = 7;
let flicker = true;
let links = true;
let tints = true;
let legend;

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
  bg = createGraphics(W, H);
  comp.pixelDensity(1);
  bg.pixelDensity(1);
  legend = { x: W - 118, y: 16, w: 96, h: 48 };
  makeSource();
  makeBg();
  buildHud();
}

function draw() {
  image(bg, 0, 0);
  drawHud();
  status([
    `hud tiles   count ${count}   [↑ ↓]`,
    `flicker ${flicker ? "on" : "off"} [f]   links ${links ? "on" : "off"} [l]   tint ${tints ? "on" : "off"} [t]`,
    "reshuffle [r]",
  ]);
}

function bri(x, y) {
  x = floor(constrain(x, 0, W - 1));
  y = floor(constrain(y, 0, H - 1));
  return comp.pixels[(y * W + x) * 4];
}

// --- 本題 1: 部品を決める（場面の開始時に 1 回） --------------------------
function buildHud() {
  els = [];
  for (let k = 0; k < count; k++) {
    // 真っ黒な背景を引かないように、明るい点が出るまで引き直す
    let sx = 0;
    let sy = 0;
    for (let tries = 0; tries < 60; tries++) {
      sx = floor(random(W));
      sy = floor(random(H));
      if (bri(sx, sy) > 30) break;
    }
    const s = random([20, 28, 36]);
    // ここが肝: タイルは本物の切り抜き。座標ラベルと絵が本当に対応している
    const tile = comp.get(sx - s / 2, sy - s / 2, s, s);
    els.push({
      sx, sy, s, tile,
      tx: constrain(sx + random(-130, 130), 10, W - s - 10),   // 箱の位置はサンプル点から少しずらす
      ty: constrain(sy + random(-110, 110), 30, H - s - 30),
      tint: random() < 0.35 ? random(TINTS) : null,
      link: random() < 0.3,
      label: `x:${sx} y:${sy}`,
      sub: hexWord(),
    });
  }
}

// 意味のない 16 進文字列。見る側が勝手に意味を感じる
function hexWord() {
  let s = "0x";
  for (let i = 0; i < 4; i++) s += HEX[floor(random(16))];
  return s;
}

// --- 本題 2: 毎フレーム描く ---------------------------------------------
function drawHud() {
  const fg = 235;
  textSize(9);
  strokeWeight(1);
  for (const e of els) {
    if (flicker && random() < 0.08) continue;      // 8% の確率でこのフレームだけ描かない
    if (flicker && random() < 0.05) e.sub = hexWord(); // 5% の確率で数字を振り直す
    stroke(fg, 150);
    line(e.sx - 5, e.sy, e.sx + 5, e.sy);          // サンプル点の十字
    line(e.sx, e.sy - 5, e.sx, e.sy + 5);
    line(e.sx, e.sy, e.tx, e.ty + e.s);            // サンプル点 → 箱の左下
    if (links && e.link) line(e.tx + e.s, e.ty, legend.x, legend.y + legend.h); // 箱 → 凡例
    image(e.tile, e.tx, e.ty, e.s, e.s);
    if (tints && e.tint) {
      noStroke();
      fill(e.tint + "99");
      rect(e.tx, e.ty, e.s, e.s);
    }
    noFill();
    stroke(fg, 220);
    rect(e.tx, e.ty, e.s, e.s);
    noStroke();
    fill(fg);
    text(e.label, e.tx, e.ty - 4);
    text(e.sub, e.tx, e.ty + e.s + 11);
  }
  // 凡例。枠と 2 行の文字と色の棒 4 本。中身は空っぽ
  const l = legend;
  noFill();
  stroke(fg, 200);
  rect(l.x, l.y, l.w, l.h);
  noStroke();
  fill(fg);
  text(`SEQ ${nf(frameCount % 1000, 3)}`, l.x + 5, l.y + 12);
  text(`TILES ${nf(els.length, 3)}`, l.x + 5, l.y + 23);
  const cols = ["#FF3B30", "#34C759", "#3A8DFF", "#FFFFFF"];
  for (let i = 0; i < 4; i++) {
    fill(cols[i]);
    rect(l.x + 5 + i * 22, l.y + 32, 18, 3);
  }
}

function keyPressed() {
  if (keyCode === UP_ARROW) { count = min(16, count + 1); buildHud(); }
  else if (keyCode === DOWN_ARROW) { count = max(1, count - 1); buildHud(); }
  else if (key === "f") flicker = !flicker;
  else if (key === "l") links = !links;
  else if (key === "t") tints = !tints;
  else if (key === "r") buildHud();
  else return;
  return false;
}

// 背景: threshold の二値化を暗くしたもの。HUD が目立つように
function makeBg() {
  bg.loadPixels();
  for (let p = 0; p < W * H; p++) {
    const v = comp.pixels[p * 4] > 60 ? 70 : 8;
    const q = p * 4;
    bg.pixels[q] = v; bg.pixels[q + 1] = v; bg.pixels[q + 2] = v; bg.pixels[q + 3] = 255;
  }
  bg.updatePixels();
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
  g.translate(0, -R * 0.5, 0);
  g.rotateY(0.35);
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
