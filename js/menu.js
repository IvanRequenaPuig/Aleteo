// Fondo animado a pantalla completa y ave del menú principal
const bg = document.querySelector("#bg"), b = bg.getContext("2d");
const stars = Array.from({ length: 70 }, () => [Math.random(), Math.random() * .6, Math.random() * 2 + .5]);
function resize() { bg.width = innerWidth; bg.height = innerHeight; }
addEventListener("resize", resize); resize();
bg.addEventListener("pointerdown", flap);
function scene(t) {
  const [top, low, hill, tube] = THEMES[save.theme], w = bg.width, h = bg.height, move = t / 1000;
  const sky = b.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, "#17143a"); sky.addColorStop(.45, top); sky.addColorStop(1, low);
  b.fillStyle = sky; b.fillRect(0, 0, w, h);
  b.fillStyle = "#fff";
  for (const [x, y, r] of stars) { b.globalAlpha = .35 + Math.sin(move * 2 + x * 40) * .3; b.beginPath(); b.arc(x * w, y * h, r, 0, 7); b.fill(); }
  b.globalAlpha = 1; b.fillStyle = "#fff3c4"; b.shadowColor = "#ffd98a"; b.shadowBlur = 60;
  b.beginPath(); b.arc(w * .82, h * .18, 55, 0, 7); b.fill(); b.shadowBlur = 0;
  b.fillStyle = tube; b.globalAlpha = .55;
  for (let i = 0, n = Math.ceil(w / 300) + 1; i < n; i++) {
    const x = i * 300 - (move * 35) % 300, up = h * (.12 + (i % 3) * .06), down = h * (.72 - (i % 2) * .08);
    b.fillRect(x, 0, 64, up); b.fillRect(x - 6, up - 22, 76, 22);
    b.fillRect(x, down, 64, h - down); b.fillRect(x - 6, down, 76, 22);
  }
  b.globalAlpha = 1;
  [[hill, 15, h * .2, .7], ["#2b2358", 30, h * .11, 1]].forEach(([color, speed, size, alpha]) => {
    b.fillStyle = color; b.globalAlpha = alpha;
    for (let x = -(move * speed) % 320; x < w + 320; x += 320) { b.beginPath(); b.ellipse(x, h, 220, size, 0, Math.PI, 0); b.fill(); }
  });
  b.globalAlpha = 1;
  const hero = document.querySelector("#hero");
  if (hero) {
    const g = hero.getContext("2d"); g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, 260, 190);
    g.save(); g.translate(130, 115 + Math.sin(move * 3) * 7); g.scale(3.8, 3.8); bird(g, Math.sin(move * 3) * .08); g.restore();
  }
  requestAnimationFrame(scene);
}
requestAnimationFrame(scene);
