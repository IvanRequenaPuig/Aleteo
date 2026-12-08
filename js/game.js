const $ = s => document.querySelector(s);
const cv = $("#game"), c = cv.getContext("2d"), panel = $("#panel");
c.scale(2, 2);
const W = 360, H = 640, FLOOR = 570, BX = 90, R = 13, PW = 62;
const SKINS = [["Mango","#ffb330",0],["Arándano","#5b8cff",0],["Fresa","#ff5d73",0],["Menta","#3ed6a0",10],["Uva","#a46bff",20],["Sombra","#4a4766",30]];
const THEMES = {
  atardecer: ["#5b4b9e", "#ff9e7a", "#7a4f8f", "#2f9c95"],
  dia: ["#56bdf0", "#d9f6ff", "#6fbf8f", "#e8685d"],
  noche: ["#0e0c2c", "#3b347a", "#252154", "#8a63d2"]
};
const defaults = { color: "#ffb330", hat: "ninguno", eye: "normal", theme: "atardecer", level: "normal",
  music: .5, sfx: .7, best: { facil: 0, normal: 0, dificil: 0 }, top: [], games: 0, total: 0 };
let save = structuredClone(defaults);
try { Object.assign(save, JSON.parse(localStorage.getItem("aleteo"))); } catch {}
const store = () => { try { localStorage.setItem("aleteo", JSON.stringify(save)); } catch {} };
Object.assign(Sound.vol, { music: save.music, sfx: save.sfx });

let state = "menu", y, vy, pipes, score, dist = 0, last = 0, acc = 0;
const record = () => Math.max(...Object.values(save.best));
function reset() { y = 290; vy = 0; pipes = []; score = 0; }
function ui(html) { document.body.dataset.state = state; panel.innerHTML = html; $("#pause").hidden = state !== "play"; }
const card = (title, body) => ui(`<div class="card"><h2>${title}</h2>${body}<button data-a="menu">Volver al menú</button></div>`);
const select = (k, name, list) => `<label>${name}<select data-k="${k}">${list.map(v => `<option ${save[k] === v ? "selected" : ""}>${v}</option>`).join("")}</select></label>`;
const range = (k, name) => `<label>${name}<input type="range" min="0" max="1" step=".1" data-k="${k}" value="${save[k]}"></label>`;
const screens = {
  menu() { state = "menu"; reset(); const b = (a, i, t) => `<button data-a="${a}"><i>${i}</i>${t}</button>`;
    ui(`<div class="home"><canvas id="hero" width="520" height="380"></canvas><h1>Aleteo</h1><p class="sub">Vuela entre los tubos</p>
      <button class="main" data-a="ready">▶ Jugar</button><nav>${b("skins", "🎨", "Personalizar")}${b("options", "⚙️", "Opciones")}${b("records", "🏆", "Récords")}
      ${b("awards", "⭐", "Logros")}${b("help", "❓", "Cómo jugar")}${b("full", "⛶", "Pantalla completa")}</nav>
      <p class="best">Mejor puntuación <b>${record()}</b></p></div><footer>HTML5 Canvas, JavaScript, Web Audio API y Python</footer>`); },
  awards() { const list = [["Primer vuelo", "Juega una partida", save.games >= 1], ["Despegue", "Consigue 10 puntos", record() >= 10],
      ["Piloto experto", "Consigue 30 puntos", record() >= 30], ["Sin miedo", "10 puntos en difícil", save.best.dificil >= 10],
      ["Constancia", "Juega 25 partidas", save.games >= 25], ["Centenario", "Supera 100 tubos en total", save.total >= 100]];
    card("Logros", list.map(([n, d, ok]) => `<div class="award ${ok ? "got" : ""}"><i>${ok ? "⭐" : "🔒"}</i><span><b>${n}</b><br>${d}</span></div>`).join("")); },
  ready() { state = "ready"; reset(); ui(""); },
  skins() {
    card("Tu ave", `<canvas id="prev" width="200" height="110" style="height:100px;object-fit:contain"></canvas>
      <div class="row">${SKINS.map(([n, col, need]) => `<button data-skin="${col}" class="${save.color === col ? "on" : ""}" ${record() < need ? "disabled" : ""}>${n}${record() < need ? ` (${need} pts)` : ""}</button>`).join("")}</div>
      <label>Color libre<input type="color" data-k="color" value="${save.color}"></label>
      ${select("hat", "Accesorio", ["ninguno", "corona", "gorra", "flor"])}${select("eye", "Ojos", ["normal", "gafas", "dormido"])}`);
    const p = $("#prev").getContext("2d"); p.translate(100, 70); p.scale(2.6, 2.6); bird(p, 0);
  },
  options() { card("Opciones", select("level", "Dificultad", Object.keys(CONFIG.levels)) + select("theme", "Escenario", Object.keys(THEMES)) +
    range("music", "Música") + range("sfx", "Efectos") + `<button data-a="full">Pantalla completa</button><button data-a="wipe">Borrar progreso</button>`); },
  records() { card("Récords", `<ol style="text-align:left;padding-left:30px">${save.top.map(t => `<li>${t.s} puntos (${t.l})</li>`).join("") || "Juega tu primera partida para aparecer aquí."}</ol>
    <p>Partidas: ${save.games}. Tubos superados: ${save.total}.</p>`); },
  help() { card("Cómo jugar", `<p>Toca, haz clic o pulsa espacio para aletear. Pasa entre los tubos sin tocarlos ni caer al suelo.</p>
    <p>Pausa con la tecla P. Medallas: bronce 10, plata 20, oro 30, platino 40.</p>`); },
  pause() { state = "pause"; ui(`<div class="card"><h2>Pausa</h2><button class="main" data-a="resume">Continuar</button><button data-a="menu">Salir al menú</button></div>`); },
  resume() { state = "count"; let n = 3; const tick = () => { if (state !== "count") return;
      if (!n) { state = "play"; return ui(""); } ui(`<div class="count">${n--}</div>`); setTimeout(tick, 600); }; tick(); },
  over() {
    const medal = ["", "bronce", "plata", "oro", "platino"][Math.min(4, score / 10 | 0)];
    ui(`<div class="card"><h2>Fin de la partida</h2><p style="font-size:3rem;font-weight:700">${score}</p>
      <p>Mejor en ${save.level}: ${save.best[save.level]}</p>${medal ? `<p>Medalla de ${medal}</p>` : ""}
      <button class="main" data-a="ready">Jugar otra vez</button><button data-a="share">Compartir puntuación</button><button data-a="menu">Menú</button></div>`);
  },
  full() { document.fullscreenElement ? document.exitFullscreen() : $("#app").requestFullscreen?.(); },
  share() { const text = `He hecho ${score} puntos en Aleteo ${location.href}`;
    navigator.share ? navigator.share({ text }).catch(() => {}) : navigator.clipboard?.writeText(text).then(() => { $('[data-a="share"]').textContent = "Copiado"; }); },
  wipe() { const b = $('[data-a="wipe"]'); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "Pulsa otra vez para borrar"; return; }
    save = structuredClone(defaults); Object.assign(Sound.vol, { music: .5, sfx: .7 }); store(); screens.menu(); }
};
panel.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  Sound.start();
  if (b.dataset.skin) { save.color = b.dataset.skin; store(); screens.skins(); }
  else screens[b.dataset.a]();
});
panel.addEventListener("change", e => {
  const k = e.target.dataset.k; if (!k) return;
  save[k] = e.target.type === "range" ? +e.target.value : e.target.value;
  if (k in Sound.vol) Sound.vol[k] = save[k];
  store(); if (["color", "hat", "eye"].includes(k)) screens.skins();
});

function flap() {
  if (state === "ready") { state = "play"; ui(""); }
  if (state !== "play") return;
  Sound.start(); vy = CONFIG.flap; Sound.flap();
}
cv.addEventListener("pointerdown", e => { e.preventDefault(); flap(); });
$("#pause").onclick = () => screens.pause();
addEventListener("keydown", e => {
  if (e.code === "KeyP" || e.code === "Escape") state === "play" ? screens.pause() : state === "pause" && screens.resume();
  if ((e.code === "Space" || e.code === "ArrowUp") && (state === "play" || state === "ready")) { e.preventDefault(); if (!e.repeat) flap(); }
});
document.addEventListener("visibilitychange", () => document.hidden && (state === "play" || state === "count") && screens.pause());

function die() {
  state = "dead"; Sound.hit(); $("#pause").hidden = true;
  save.games++; save.total += score;
  save.best[save.level] = Math.max(save.best[save.level], score);
  if (score) save.top = [...save.top, { s: score, l: save.level }].sort((a, b) => b.s - a.s).slice(0, 5);
  store(); setTimeout(screens.over, 600);
}
function update(dt) {
  const L = CONFIG.levels[save.level];
  if (state === "menu" || state === "ready") { dist += 60 * dt; y = (state === "menu" ? 220 : 290) + Math.sin(performance.now() / 250) * 7; return; }
  if (state !== "play") return;
  dist += L.speed * dt; vy += CONFIG.gravity * dt; y = Math.max(R, y + vy * dt);
  if (!pipes.length || pipes.at(-1).x < W - L.spacing) pipes.push({ x: W + 20, mid: 140 + Math.random() * 290 });
  for (const p of pipes) {
    p.x -= L.speed * dt;
    if (!p.done && p.x + PW < BX) { p.done = true; score++; Sound.point(); }
    if (BX + R > p.x && BX - R < p.x + PW && (y - R < p.mid - L.gap / 2 || y + R > p.mid + L.gap / 2)) return die();
  }
  pipes = pipes.filter(p => p.x > -PW - 10);
  if (y + R >= FLOOR) die();
}

function oval(g, x, y, rx, ry, fill) { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); g.stroke(); }
// Ave original: búho redondo con penachos
function shape(g, fill, points) { g.fillStyle = fill; g.beginPath(); points.forEach(p => g.lineTo(...p)); g.closePath(); g.fill(); g.stroke(); }
function bird(g, angle) {
  g.save(); g.rotate(angle); g.strokeStyle = "#26215c"; g.lineWidth = 1.2; g.lineJoin = g.lineCap = "round";
  for (const s of [-1, 1]) shape(g, save.color, [[s * 5, -13], [s * 14, -19], [s * 13, -6]]);
  oval(g, 0, 0, 16, 15, save.color);
  g.save(); g.strokeStyle = "transparent";
  oval(g, 2, 8, 9, 6, "#fff3e0");
  oval(g, -7, -9, 4, 2, "#ffffff55");
  g.restore();
  const flapY = Math.sin(performance.now() / 110) * 2;
  g.fillStyle = save.color; g.beginPath(); g.moveTo(-14, -1); g.quadraticCurveTo(-22, 6 + flapY, -11, 10); g.quadraticCurveTo(-7, 4, -14, -1); g.fill(); g.stroke();
  for (const x of [-3, 8]) {
    if (save.eye === "dormido") { g.beginPath(); g.arc(x, -4, 3.5, 0, Math.PI); g.stroke(); continue; }
    oval(g, x, -3, 5.2, 5.5, "#fff");
    oval(g, x + .8, -2.8, 2.6, 2.8, "#26215c");
    g.fillStyle = "#fff"; g.beginPath(); g.arc(x + 1.8, -4, 1, 0, 7); g.fill();
    if (save.eye === "gafas") { g.beginPath(); g.arc(x, -3, 6, 0, 7); g.stroke(); }
  }
  shape(g, "#ff9f43", [[.5, 2], [4.5, 2], [2.5, 6]]);
  if (save.hat === "corona") shape(g, "#ffd84a", [[-7, -13], [-8, -23], [-3.5, -18], [0, -25], [3.5, -18], [8, -23], [7, -13]]);
  if (save.hat === "gorra") { oval(g, 10, -13, 7, 1.8, "#3b347a"); g.fillStyle = "#3b347a"; g.beginPath(); g.ellipse(0, -13, 10, 8, 0, Math.PI, 0); g.closePath(); g.fill(); g.stroke(); }
  if (save.hat === "flor") { for (let i = 0; i < 5; i++) oval(g, -7 + Math.cos(i * 1.26) * 3.5, -14 + Math.sin(i * 1.26) * 3.5, 2.8, 2.8, "#ff9ccf"); oval(g, -7, -14, 2, 2, "#ffd84a"); }
  g.restore();
}
function draw() {
  const [top, low, hill, tube] = THEMES[save.theme], L = CONFIG.levels[save.level];
  const sky = c.createLinearGradient(0, 0, 0, FLOOR); sky.addColorStop(0, top); sky.addColorStop(1, low);
  c.fillStyle = sky; c.fillRect(0, 0, W, H);
  c.strokeStyle = "#26215c"; c.lineWidth = 3;
  c.fillStyle = "#fff3c4"; c.beginPath(); c.arc(280, 110, 34, 0, 7); c.fill();
  c.fillStyle = hill;
  for (let i = 0; i < 5; i++) { const x = i * 170 - (dist * .2) % 340; c.beginPath(); c.ellipse(x, FLOOR, 130, 90 + (i % 2) * 30, 0, Math.PI, 0); c.fill(); }
  for (const p of pipes) {
    const up = p.mid - L.gap / 2, down = p.mid + L.gap / 2;
    for (const [a, b, lip] of [[-5, up, up - 22], [down, FLOOR, down]]) {
      c.fillStyle = tube; c.fillRect(p.x + 4, a, PW - 8, b - a); c.strokeRect(p.x + 4, a, PW - 8, b - a);
      c.fillRect(p.x, lip, PW, 22); c.strokeRect(p.x, lip, PW, 22);
      c.fillStyle = "#ffffff44"; c.fillRect(p.x + 12, a, 8, b - a);
    }
  }
  c.fillStyle = "#f3c984"; c.fillRect(0, FLOOR, W, H - FLOOR);
  c.fillStyle = "#c98f5a";
  for (let x = -(dist % 40); x < W; x += 40) c.fillRect(x, FLOOR, 20, 14);
  if (state !== "menu") {
    c.save(); c.translate(BX, y);
    bird(c, Math.max(-.4, Math.min(1.3, vy / 500))); c.restore();
  }
  c.textAlign = "center"; c.fillStyle = "#fffaf0"; c.strokeStyle = "#26215c";
  if (state === "play" || state === "ready") { c.font = "700 52px Fredoka, sans-serif"; c.lineWidth = 7; c.strokeText(score, 180, 90); c.fillText(score, 180, 90); }
  if (state === "ready") { c.font = "600 22px Fredoka, sans-serif"; c.fillText("Toca o pulsa espacio", 180, 380); }
}
function loop(t) {
  acc += Math.min(.1, (t - last) / 1000 || 0); last = t;
  while (acc >= 1 / 120) { update(1 / 120); acc -= 1 / 120; }
  draw(); requestAnimationFrame(loop);
}
screens.menu(); requestAnimationFrame(loop);
