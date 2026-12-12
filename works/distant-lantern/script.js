const BG = "#0E111F";
const FOG = "#4A5378";
const GLOW = ["#FFB65C", "#FF8A5C", "#FFD98E", "#F7A0A0", "#FFC978"];
const ROWS = 9;
const GRAIN_FRAMES = 3;
const GRAIN = 20;

let seed;
let rows = [];
let hero;
let fogTex;
let grains = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  seed = floor(random(1e6));
  reset();
}

function reset() {
  randomSeed(seed);
  noiseSeed(seed);
  rows = [];
  for (let r = 0; r < ROWS; r++) {
    const d = pow(map(r, 0, ROWS - 1, 0.02, 0.72), 1.0);
    const baseY = height * map(pow(d, 0.8), 0, 1, 0.26, 0.78);
    const gap = 44 + 170 * pow(d, 1.4);
    const size = 7 + 48 * pow(d, 1.5);
    const blur = (1 - d) * 4.5;
    const n = ceil(width / gap) + 3;
    const lanterns = [];
    for (let i = 0; i < n; i++) {
      const l = {
        x: (i - 1.5) * gap + random(-gap * 0.22, gap * 0.22),
        y: baseY + random(-22, 22) * (0.3 + d),
        size: size * random(0.9, 1.1),
        col: color(random(GLOW)),
        phase: random(TAU),
        d, blur,
      };
      l.sprite = makeSprite(l);
      lanterns.push(l);
    }
    rows.push({ d, blur, lanterns });
  }
  hero = {
    x: width * 0.72,
    y: height * 0.52,
    size: min(width, height) * 0.21,
    col: color(GLOW[0]),
    phase: random(TAU),
    d: 1, blur: 0,
  };
  hero.sprite = makeSprite(hero);
  buildFog();
  buildGrain();
}

function makeSprite(l) {
  const s = l.size;
  const pad = ceil(s * 0.9 + l.blur * 4);
  const g = createGraphics(pad * 2, pad * 2);
  g.drawingContext.filter = l.blur > 0 ? `blur(${l.blur}px)` : "none";
  g.translate(pad, pad);
  const fade = pow(1 - l.d, 1.1) * 0.92;
  const body = lerpColor(l.col, color(FOG), fade);
  g.noStroke();
  g.fill(body);
  g.ellipse(0, 0, s, s * 1.3);
  if (s > 14) {
    g.stroke(0, 0, 0, 55 * (1 - fade));
    g.strokeWeight(max(1, s * 0.012));
    const ribs = s > 60 ? 7 : 3;
    for (let i = -ribs; i <= ribs; i++) {
      const yy = (i / (ribs + 1)) * s * 0.6;
      const half = sqrt(max(0, 1 - sq(yy / (s * 0.65)))) * s * 0.5;
      g.line(-half, yy, half, yy);
    }
    g.noStroke();
    g.fill(lerpColor(color(40, 30, 45), color(FOG), fade));
    g.rect(-s * 0.2, -s * 0.66 - s * 0.03, s * 0.4, s * 0.07, s * 0.02);
    g.rect(-s * 0.2, s * 0.62, s * 0.4, s * 0.07, s * 0.02);
    g.stroke(255, 255, 255, 70 * (1 - fade));
    g.strokeWeight(max(1, s * 0.01));
    g.line(0, -s * 0.69, 0, -s * 0.88);
  }
  return g;
}

function buildFog() {
  const sc = 4;
  const w = ceil(width * 2 / sc), h = ceil(height / sc);
  fogTex = createGraphics(w, h);
  fogTex.pixelDensity(1);
  fogTex.loadPixels();
  const fc = color(FOG);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const n = noise(x * 0.012, y * 0.02) * 0.6 + noise(x * 0.04, y * 0.07) * 0.4;
      const band = 1 - abs(y / h - 0.55) * 1.6;
      const a = constrain((n - 0.35) * 1.6, 0, 1) * constrain(band, 0, 1) * 110;
      const i = (y * w + x) * 4;
      fogTex.pixels[i] = red(fc);
      fogTex.pixels[i + 1] = green(fc);
      fogTex.pixels[i + 2] = blue(fc);
      fogTex.pixels[i + 3] = a;
    }
  }
  fogTex.updatePixels();
}

function buildGrain() {
  randomSeed(seed + 1);
  grains = [];
  for (let f = 0; f < GRAIN_FRAMES; f++) {
    const g = createGraphics(width, height);
    g.pixelDensity(1);
    g.loadPixels();
    for (let i = 0; i < g.pixels.length; i += 4) {
      const v = constrain(128 + randomGaussian(0, GRAIN), 0, 255);
      g.pixels[i] = g.pixels[i + 1] = g.pixels[i + 2] = v;
      g.pixels[i + 3] = 255;
    }
    g.updatePixels();
    grains.push(g);
  }
}

function swayX(l, t) {
  return sin(t * 0.6 + l.phase) * 5 * (0.3 + l.d);
}

function drawRope(row, t) {
  const fade = pow(1 - row.d, 1.3);
  stroke(255, 255, 255, 4 + 20 * (1 - fade));
  strokeWeight(0.6 + 1.2 * row.d);
  noFill();
  const pts = row.lanterns.map(l => [l.x + swayX(l, t), l.y - l.size * 0.85]);
  beginShape();
  curveVertex(...pts[0]);
  for (const p of pts) curveVertex(...p);
  curveVertex(...pts[pts.length - 1]);
  endShape();
}

function drawLantern(l, t) {
  const x = l.x + swayX(l, t);
  const flicker = 0.75 + 0.25 * noise(t * 1.4 + l.phase * 10);
  const fade = pow(1 - l.d, 1.1);
  blendMode(ADD);
  glow(x, l.y, l.size * (2.2 + 1.5 * fade), lerpColor(l.col, color("#FF7A1A"), 0.3), (0.04 + 0.7 * l.d * l.d) * flicker);
  blendMode(BLEND);
  image(l.sprite, x - l.sprite.width / 2, l.y - l.sprite.height / 2);
}

function veil(alpha) {
  const c = color(FOG);
  noStroke();
  fill(red(c), green(c), blue(c), alpha * 255);
  rect(0, 0, width, height);
}

function draw() {
  background(BG);
  const t = millis() * 0.001;
  const fc = color(FOG);
  noStroke();
  for (let y = 0; y < height; y += 4) {
    const k = constrain((y / height - 0.15) / 0.6, 0, 1);
    fill(lerpColor(color(BG), fc, k * 0.45));
    rect(0, y, width, 4);
  }
  for (const row of rows) {
    drawRope(row, t);
    for (const l of row.lanterns) drawLantern(l, t);
    veil(0.075 * (1 - row.d));
  }
  const off = (t * 6) % (fogTex.width * 4 / 2);
  tint(255, 190);
  image(fogTex, -off, 0, fogTex.width * 4, height);
  image(fogTex, -off + fogTex.width * 4 / 2 * 2, 0, fogTex.width * 4, height);
  noTint();
  drawLantern(hero, t);
  blendMode(ADD);
  glow(hero.x + swayX(hero, t), hero.y, hero.size * 0.9, color("#FFF1C8"), 0.35);
  blendMode(OVERLAY);
  image(grains[frameCount % GRAIN_FRAMES], 0, 0, width, height);
  blendMode(BLEND);
}

function glow(x, y, r, c, alpha) {
  const ctx = drawingContext;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  const rgb = `${red(c)},${green(c)},${blue(c)}`;
  g.addColorStop(0,    `rgba(${rgb},${alpha})`);
  g.addColorStop(0.18, `rgba(${rgb},${alpha * 0.45})`);
  g.addColorStop(0.45, `rgba(${rgb},${alpha * 0.1})`);
  g.addColorStop(1,    `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  reset();
}
