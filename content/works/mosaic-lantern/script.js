const SKY_TOP = "#F8E4EE";
const SKY_BOTTOM = "#D6ECF2";
const GROUT = "#F1EAF0";
const BODY = ["#FF9DB7", "#93E5C3", "#FFE86E", "#FFC28C", "#BFA0FA", "#86CEF7"];
const CAP = "#8A78A8";
const ROPE = "#C7B5DA";
const EYE = "#33283F";
const ROWS = 2;

let seed;
let tile;
let cols;
let rows;
let g;
let bands = [];
let jitter = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  noStroke();
  seed = floor(random(1e6));
  build();
}

function build() {
  randomSeed(seed);
  noiseSeed(seed);
  tile = max(10, round(min(width, height) / 44));
  cols = ceil(width / tile);
  rows = ceil(height / tile);
  g = createGraphics(cols, rows);
  g.pixelDensity(1);
  jitter = [];
  for (let i = 0; i < cols * rows; i++) jitter.push(random(-9, 9));
  bands = [];
  for (let r = 0; r < ROWS; r++) {
    const depth = map(r, 0, ROWS - 1, 0.6, 1);
    const s = rows * 0.12 * depth;
    const gapX = s * 4.6;
    const baseY = rows * map(r, 0, ROWS - 1, 0.26, 0.62);
    const n = ceil(cols / gapX) + 2;
    const lanterns = [];
    for (let i = 0; i < n; i++) {
      lanterns.push({
        x: (i - 1) * gapX + random(-gapX * 0.2, gapX * 0.2),
        y: baseY + random(-s * 0.3, s * 0.3),
        s,
        col: color(random(BODY)),
        face: random() < 0.3,
      });
    }
    bands.push({ depth, lanterns });
  }
}

function draw() {
  const t = millis() * 0.001;
  drawScene(t);
  g.loadPixels();
  background(GROUT);
  const rad = tile * 0.2;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const n = j * cols + i;
      const k = n * 4;
      const jt = jitter[n];
      fill(g.pixels[k] + jt, g.pixels[k + 1] + jt, g.pixels[k + 2] + jt);
      rect(i * tile + 1, j * tile + 1, tile - 2, tile - 2, rad);
    }
  }
}

function drawScene(t) {
  g.noStroke();
  const top = color(SKY_TOP);
  const bottom = color(SKY_BOTTOM);
  for (let j = 0; j < rows; j++) {
    g.fill(lerpColor(top, bottom, j / rows));
    g.rect(0, j, cols, 1);
  }
  const sway = sin(t * 0.9) * rows * 0.012;
  const blink = t % 7 < 0.35;
  for (const band of bands) {
    const dx = sway * band.depth;
    g.stroke(ROPE);
    g.strokeWeight(1);
    g.noFill();
    g.beginShape();
    const pts = band.lanterns.map(l => [l.x + dx, l.y - l.s * 1.4]);
    g.curveVertex(...pts[0]);
    for (const p of pts) g.curveVertex(...p);
    g.curveVertex(...pts[pts.length - 1]);
    g.endShape();
    g.noStroke();
    for (const l of band.lanterns) drawLantern(l, dx, blink);
  }
}

function drawLantern(l, dx, blink) {
  const x = l.x + dx;
  const y = l.y;
  const s = l.s;
  const c = l.col;
  g.fill(red(c), green(c), blue(c), 45);
  g.ellipse(x, y, s * 2.9, s * 3.5);
  g.fill(c);
  g.ellipse(x, y, s * 2, s * 2.6);
  g.fill(lerpColor(c, color(CAP), 0.35));
  for (let i = -1; i <= 1; i++) {
    const yy = y + i * s * 0.62;
    const half = sqrt(max(0, 1 - sq((yy - y) / (s * 1.3)))) * s;
    g.rect(x - half, yy - 0.5, half * 2, 1);
  }
  g.fill(CAP);
  g.rect(x - s * 0.4, y - s * 1.3 - 1.5, s * 0.8, 1.5);
  g.rect(x - s * 0.4, y + s * 1.3, s * 0.8, 1.5);
  if (l.face) {
    g.fill(EYE);
    const h = blink ? s * 0.08 : s * 0.34;
    g.ellipse(x - s * 0.42, y - s * 0.2, s * 0.34, h);
    g.ellipse(x + s * 0.42, y - s * 0.2, s * 0.34, h);
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  build();
}
