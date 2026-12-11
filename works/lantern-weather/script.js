const PALETTE = ["#1F2A44", "#E07A5F", "#F2CC8F", "#81B29A", "#3D405B", "#F4F1DE", "#D9A5B3", "#6D8EA0"];
const BG = "#F6F3EA";
const NUM = 320;
const HILLS = 4;

let seed;
let hills;
let lanterns = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  seed = floor(random(1e6));
  reset();
}

function reset() {
  randomSeed(seed);
  noiseSeed(seed);
  lanterns = [];
  for (let i = 0; i < NUM * 0.1; i++) lanterns.push(newLantern(random(2.0, 3.0), 4));
  for (let i = 0; i < NUM * 0.2; i++) lanterns.push(newLantern(random(0.8, 2.0), 1.2));
  for (let i = 0; i < NUM * 0.7; i++) lanterns.push(newLantern(random(0.4, 0.8), 0));
  hills = createGraphics(width, height);
  buildHills(hills);
}

function newLantern(depth, blur) {
  const sinking = random() < 0.06;
  const l = {
    depth,
    blur,
    size: random(12, 26) * depth,
    speed: map(depth, 0.4, 3.0, 0.4, 1.8) * (sinking ? 0.6 : -1),
    x: random(-50, width + 50),
    y: random(-100, height + 100),
    col1: color(random(PALETTE)),
    col2: color(random(PALETTE)),
    angle: random(-0.25, 0.25),
    spin: random(-0.003, 0.003),
    windSeed: random(1000),
    sinking,
  };
  l.sprite = makeSprite(l);
  return l;
}

function respawn(l) {
  l.x = random(-50, width + 50);
  l.y = l.sinking ? -random(50, 400) : height + random(50, 400);
  l.angle = random(-0.25, 0.25);
}

function updateLantern(l) {
  l.y += l.speed;
  l.x += (noise(frameCount * 0.003, l.windSeed) - 0.5) * l.depth * 1.2;
  l.angle += l.spin;
  if (l.y > height + 150 || l.y < -150 || l.x < -150 || l.x > width + 150) respawn(l);
}

function makeSprite(l) {
  const pad = ceil(l.size * 1.3 + l.blur * 4);
  const g = createGraphics(pad * 2, pad * 2);
  g.drawingContext.filter = l.blur > 0 ? `blur(${l.blur}px)` : "none";
  g.translate(pad, pad);
  drawLantern(g, l.size, l.col1, l.col2);
  return g;
}

function drawLantern(g, s, c1, c2) {
  g.noStroke();
  g.fill(c1);
  g.ellipse(0, 0, s, s * 1.3);
  g.stroke(c2);
  g.strokeWeight(max(1, s * 0.05));
  for (let i = -2; i <= 2; i++) {
    const yy = i * s * 0.22;
    const half = sqrt(max(0, 1 - sq(yy / (s * 0.65)))) * s * 0.5;
    g.line(-half, yy, half, yy);
  }
  g.noStroke();
  g.fill(c2);
  g.rect(-s * 0.22, -s * 0.74, s * 0.44, s * 0.12, s * 0.03);
  g.rect(-s * 0.22, s * 0.62, s * 0.44, s * 0.12, s * 0.03);
  g.stroke(c2);
  g.strokeWeight(max(1, s * 0.05));
  g.line(0, -s * 0.74, 0, -s * 1.0);
  g.line(0, s * 0.74, 0, s * 1.05);
}

function buildHills(g) {
  const ctx = g.drawingContext;
  g.noStroke();
  for (let h = 0; h < HILLS; h++) {
    const base = height * map(h, 0, HILLS - 1, 0.6, 0.9);
    const amp = height * random(0.1, 0.2);
    const freq = random(0.001, 0.003);
    const off = random(1000);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-10, height + 10);
    for (let x = -10; x <= width + 10; x += 6) {
      const n = noise(x * freq + off) * 0.7 + noise(x * freq * 3 + off) * 0.3;
      ctx.lineTo(x, base - amp * n);
    }
    ctx.lineTo(width + 10, height + 10);
    ctx.closePath();
    ctx.clip();
    g.push();
    if (random() < 0.5) {
      g.translate(width / 2, height / 2);
      g.rotate(random(-0.6, 0.6));
      g.translate(-width, -height);
    }
    let x = 0;
    while (x < width * 2) {
      const w = random(8, 36);
      g.fill(random(PALETTE));
      g.rect(x, 0, w + 1, height * 2);
      x += w;
    }
    g.pop();
    ctx.restore();
  }
}

function draw() {
  background(BG);
  for (const l of lanterns) {
    updateLantern(l);
    push();
    translate(l.x, l.y);
    rotate(l.angle);
    image(l.sprite, -l.sprite.width / 2, -l.sprite.height / 2);
    pop();
  }
  image(hills, 0, 0);
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  reset();
}
