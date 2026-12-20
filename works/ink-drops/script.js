// ============================================================
// 学習: 墨流しの滴
//
// 水面に滴を落とすと、前にあったインクは外へ押しのけられる。
// 画素ごとに滴を新しい順に「巻き戻す」と、押しのける前の位置がわかる。
//
// キー操作
//   g    地（縞 / 無地）
//   m    落とし方（散らす / 同じ場所に重ねる）
//   r    乱数の種を変える
//   h    表示を隠す
// ============================================================

const GROUND = [244, 236, 214], STRIPE = [214, 196, 160];
const INKS = [[222, 62, 40], [24, 150, 140], [244, 190, 60], [40, 52, 96]];
const TOTAL = 26, MS_PER_DROP = 270;

let drops, img, start;
let seed = 4, stripes = true, scattered = true, showStatus = true;

function setup() {
  pixelDensity(1);
  createCanvas(windowWidth, windowHeight);
  restart();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  restart();
}

function restart() {
  randomSeed(seed);
  drops = Array.from({ length: TOTAL }, (_, i) => ({
    x: scattered ? random(-0.6, 0.6) : random(-0.03, 0.03),
    y: scattered ? random(-0.36, 0.36) : random(-0.03, 0.03),
    r: scattered ? random(0.05, 0.16) : 0.09,
    c: INKS[i % INKS.length],
  }));
  start = millis();
  loop();
}

function draw() {
  const t = (millis() - start) / MS_PER_DROP;
  const done = t >= TOTAL;
  // 落ちている途中の滴は半径を 0 から育てる。面積が一定の速さで増えるように sqrt をとる
  const live = drops.slice(0, ceil(t)).map((d, i) => ({ ...d, r: d.r * sqrt(min(1, t - i)) }));
  // 動いている間は粗く、落とし終わったら細かく描く
  render(live, done ? 1.6e6 : 3e5);
  image(img, 0, 0, width, height);
  status([
    `drops ${live.length} / ${TOTAL}`,
    `ground ${stripes ? "stripes" : "plain"}   [g]`,
    `mode ${scattered ? "scatter" : "same spot"}   [m]`,
    `seed ${seed}   [r]`,
  ]);
  if (done) noLoop();
}

function render(live, pixelCount) {
  const q = min(2, sqrt(pixelCount / (width * height)));
  const w = floor(width * q), h = floor(height * q);
  if (!img || img.width !== w || img.height !== h) img = createImage(w, h);
  const unit = min(img.width, img.height);
  img.loadPixels();
  for (let j = 0, k = 0; j < img.height; j++) {
    for (let i = 0; i < img.width; i++, k += 4) {
      const c = colorAt((i - img.width / 2) / unit, (j - img.height / 2) / unit, live);
      img.pixels[k] = c[0];
      img.pixels[k + 1] = c[1];
      img.pixels[k + 2] = c[2];
      img.pixels[k + 3] = 255;
    }
  }
  img.updatePixels();
}

// --- 本題: 新しい滴から順に巻き戻す ------------------------------------
// 半径 r の滴は、中心から距離 d の点を sqrt(d² + r²) へ押し出す。
// 逆に、いま距離 s にある点は sqrt(s² - r²) から来た。s < r なら滴そのもの。
function colorAt(x, y, live) {
  for (let i = live.length - 1; i >= 0; i--) {
    const d = live[i];
    const dx = x - d.x, dy = y - d.y;
    const s = dx * dx + dy * dy, r2 = d.r * d.r;
    if (s < r2) return d.c;
    const k = Math.sqrt(1 - r2 / s);
    x = d.x + dx * k;
    y = d.y + dy * k;
  }
  return stripes && Math.floor(x * 24) & 1 ? STRIPE : GROUND;
}

function keyPressed() {
  if (key === "g") stripes = !stripes;
  else if (key === "m") scattered = !scattered;
  else if (key === "r") seed++;
  else if (key === "h") { showStatus = !showStatus; redraw(); return false; }
  else return;
  restart();
  return false;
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
