// ============================================================
// 学習: 確率で置く走り書き
//
// 輝度マップを「どこに線を置くか」の確率に変換する。
// 明るい画素ほど高い確率で短い渦巻きを置き、暗い所にはほぼ置かない。
//
// キー操作
//   ↑ ↓  指数 expo（大きいほど明るい所だけに集まる）
//   ← →  試行回数（W*H / density）
//   e    輪郭パス（勾配の強い所に濃い線）の on/off
//   c    渦巻きの曲がりの強さ
//   r    乱数の種を変えて描き直す
// ============================================================

const SEPIAS = ["#8A5A2B", "#B8864E", "#6B4420"];
const INK = "#2E1F12";
const PAPER = [238, 231, 218];

let src, comp, out;
let W, H;
let expo = 2.4;
let density = 55;
let edgeOn = true;
let curlAmt = 0.55;
let placed = 0;
let edges = 0;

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
  status([
    "scribble",
    `expo ${nf(expo, 1, 1)}   [↑ ↓]`,
    `density ${density}  (tries ${floor((W * H) / density)})   [← →]`,
    `edge pass ${edgeOn ? "on" : "off"}   [e]`,
    `curl ${nf(curlAmt, 1, 2)}   [c]`,
    `placed ${placed} strokes + ${edges} edge strokes`,
    "reseed [r]",
  ]);
}

function bri(x, y) {
  x = floor(constrain(x, 0, W - 1));
  y = floor(constrain(y, 0, H - 1));
  return comp.pixels[(y * W + x) * 4];
}

// --- 本題 3: 勾配。隣の画素との輝度差の和。輪郭で大きくなる -------------
function edge(x, y) {
  return abs(bri(x + 2, y) - bri(x - 2, y)) + abs(bri(x, y + 2) - bri(x, y - 2));
}

function render() {
  const g = out;
  g.background(PAPER);
  g.noFill();
  g.strokeWeight(1);
  placed = 0;
  edges = 0;

  // --- 本題 1: 確率で採用する -------------------------------------------
  // ランダムな点を n 回引く。輝度 b（0〜1）の expo 乗が採用確率。
  // + 0.003 は暗い所にもごく薄く点が散るように。
  const n = floor((W * H) / density);
  for (let k = 0; k < n; k++) {
    const x = random(W);
    const y = random(H);
    const b = bri(x, y) / 255;
    if (random() > pow(b, expo) + 0.003) continue;
    g.stroke(random(SEPIAS) + "99");      // 末尾 "99" は alpha（16 進）
    curl(g, x, y, 10 + floor(random(16)));
    placed++;
  }

  // --- 本題 3: 輪郭パス。勾配が強い所ほど採用されやすい -----------------
  if (edgeOn) {
    for (let k = 0; k < n / 2; k++) {
      const x = random(W);
      const y = random(H);
      if (random() * 60 > edge(x, y)) continue;
      g.stroke(INK + "CC");
      curl(g, x, y, 6 + floor(random(8)));
      edges++;
    }
  }
}

// --- 本題 2: 短い渦巻き ----------------------------------------------
// 向き a を、一定の曲がり c と小さな揺れで毎段変えながら 3.5 px ずつ進む。
function curl(g, x, y, n) {
  let a = random(TAU);
  const c = random(-curlAmt, curlAmt);
  g.beginShape();
  for (let j = 0; j < n; j++) {
    g.vertex(x, y);
    a += c + random(-0.3, 0.3);
    x += cos(a) * 3.5;
    y += sin(a) * 3.5;
  }
  g.endShape();
}

function keyPressed() {
  if (keyCode === UP_ARROW) expo = min(6, expo + 0.2);
  else if (keyCode === DOWN_ARROW) expo = max(0.2, expo - 0.2);
  else if (keyCode === LEFT_ARROW) density = min(400, round(density * 1.25));
  else if (keyCode === RIGHT_ARROW) density = max(10, round(density / 1.25));
  else if (key === "e") edgeOn = !edgeOn;
  else if (key === "c") curlAmt = { 0: 0.55, 0.55: 1.2, 1.2: 0 }[curlAmt];
  else if (key === "r") randomSeed(floor(random(1e6)));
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
  g.translate(0, -R * 0.5, 0);
  g.rotateY(0.75);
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
