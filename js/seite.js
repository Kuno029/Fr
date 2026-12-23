{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ramp = (p, a, b) => clamp((p - a) / (b - a));
const soft = (t) => t * t * (3 - 2 * t);
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
const small = matchMedia("(max-width:860px) and (min-height:521px)"), phone = matchMedia("(max-width:860px),(max-height:520px)");
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/* ---------- Sprache ---------- */
const DE = {};
$$("[data-t]").forEach((e) => (DE[e.dataset.t] = e.textContent));
let lang = "de";
try { const s = localStorage.getItem("dm_lang"); lang = s === "de" || s === "en" ? s : (navigator.language || "de").toLowerCase().startsWith("de") ? "de" : "en"; } catch (e) {}
let L = LIST[lang];
const quiz = { q: 0, a: [] };

const words = (el) => {
  const t = el.textContent; el.setAttribute("aria-label", t);
  el.innerHTML = t.split(" ").map((w, i) => `<span class="w" aria-hidden="true" style="--i:${i}"><i>${esc(w)}</i></span>`).join(" ");
};
function render() {
  L = LIST[lang]; document.documentElement.lang = lang;
  const T = lang === "en" ? EN : DE;
  $$("[data-t]").forEach((e) => { if (T[e.dataset.t]) { e.textContent = T[e.dataset.t]; e.removeAttribute("aria-label"); } });
  $$("[data-rise]").forEach(words);
  $("#vz").innerHTML = $("#vz").textContent.split(" ").map((w) => `<span>${esc(w)}</span>`).join(" ");
  $$("#lang button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.l === lang));
  $("#rows").innerHTML = L.rows.map((r) => `<li><h3>${esc(r[0])}</h3><p>${esc(r[1])}<b>${esc(r[2])}</b></p></li>`).join("");
  $("#cNo").innerHTML = L.no.map((x) => `<li>${esc(x)}</li>`).join("");
  $("#cYe").innerHTML = L.ye.map((x) => `<li>${esc(x)}</li>`).join("");
  $("#stp").innerHTML = L.steps.map((s, i) => `<div><small>${L.stepOf(i + 1)}</small><h3>${esc(s[0])}</h3><p>${esc(s[1])}</p></div>`).join("");
  const led = (r) => `<div><h3>${esc(r[0])}</h3><p>${esc(r[1])}</p></div>`;
  $("#led").innerHTML = L.offer.map(led).join("") + `<div class="x"><h3>${esc(L.extraTitle)}</h3></div>` + L.extra.map(led).join("");
  $("#qa").innerHTML = L.qa.map((q) => `<details><summary>${esc(q[0])}</summary><p>${esc(q[1])}</p></details>`).join("");
  const dl = (r) => `<dl>${r.map((x) => `<dt>${esc(x[0])}</dt><dd>${esc(x[1])}</dd>`).join("")}</dl>`;
  $("#cards").innerHTML = L.cards.map((c) => `<div class="cd"><header><b>${esc(c.app)}</b><span>${esc(c.r)}</span></header><h3>${esc(c.t)}</h3>${dl(c.rows)}<p class="ft">${esc(c.f)}</p></div>`).join("");
  $("#steps").innerHTML = L.cards.map((c) => `<div class="st"><h3>${esc(c.st)}</h3>${dl(c.s)}</div>`).join("");
  cards = $$(".cd"); twins = $$(".st"); rows = $$("#rows li"); steps = $$("#stp>div"); vis = $$("#vz span");
  drawQuiz(); buildShapes(); measure();
}
let cards = [], twins = [], rows = [], steps = [], vis = [];
$("#lang").onclick = (e) => { const l = e.target.dataset.l; if (!l || l === lang) return; lang = l; try { localStorage.setItem("dm_lang", l); } catch (x) {} render(); };

/* ---------- Verschwendungs-Check ---------- */
const P = [3, 10, 30, 75], H = [3, 7.5, 15, 25], R = [30, 45, 60, 85];
const total = () => Math.round(P[quiz.a[0]] * H[quiz.a[1]] * R[quiz.a[2]] * 46 / 100) * 100;
const euro = (n) => lang === "en" ? "€" + n.toLocaleString("en-US") : n.toLocaleString("de-DE") + "\u00a0€";
let sumRun = 0;
function drawQuiz(anim) {
  const { q } = quiz, fin = q > 3;
  $("#ql").textContent = fin ? L.done : L.qOf(q + 1);
  $("#prog i").style.transform = `scaleX(${q / 4})`;
  $("#qz").hidden = fin; $("#res").hidden = !fin;
  if (!fin) $("#qz").innerHTML = `<h3 tabindex="-1">${esc(L.qs[q][0])}</h3>` + L.qs[q][1].map((o, i) => `<button type="button" class="op" data-i="${i}">${esc(o)}</button>`).join("") + (q ? `<button type="button" class="bk">${L.back}</button>` : "");
  else {
    const n = total(), run = ++sumRun, t0 = performance.now(), el = $("#sum");
    if (!anim || calm) el.textContent = euro(n);
    else (function tick(t) { const k = clamp((t - t0) / 1600); el.textContent = euro(Math.round(n * (1 - (1 - k) ** 4) / 100) * 100); if (k < 1 && run === sumRun) requestAnimationFrame(tick); })(t0);
  }
}
$("#qz").onclick = (e) => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.className === "bk") quiz.q--; else { quiz.a[quiz.q] = +b.dataset.i; quiz.a.length = ++quiz.q; }
  drawQuiz(true); const h = $("#qz h3"); if (!$("#qz").hidden && h) h.focus({ preventScroll: true });
};
$("#again").onclick = () => { quiz.q = 0; quiz.a = []; $("#msg").textContent = ""; drawQuiz(); };
$("#frm").onsubmit = async (e) => {
  e.preventDefault(); const m = $("#msg");
  if (!CONFIG.formUrl) return void (m.textContent = L.notSent);
  const d = Object.fromEntries(new FormData(e.target)); L.qs.forEach((q, i) => (d["frage" + (i + 1)] = q[1][quiz.a[i]])); d.ergebnis = euro(total());
  try { const r = await fetch(CONFIG.formUrl, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(d) }); if (!r.ok) throw 0; m.textContent = L.sent; e.target.reset(); } catch (x) { m.textContent = L.fail; }
};

/* ---------- Video ---------- */
$("#play").onclick = () => { const v = $("#film video"); v.controls = true; $("#play").hidden = true; v.play().catch(() => {}); v.focus(); };

/* ---------- Punkte: eine Wolke, viele Formen (WebGL, ohne Bibliothek) ---------- */
const cv = $("#dots");
const gl = cv.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: "high-performance" });
const raw = atob(PORTRAIT), ALL = raw.length / 6, N = phone.matches ? Math.min(ALL, 26000) : ALL;
const S = {}, rim = {}, BINS = 90; let U = {}, prog;
const buf = (name, arr) => { S[name] ??= gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, S[name]); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW); };
if (gl) {
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, `
attribute vec4 a,b;attribute vec2 r;uniform vec3 pA,pB;uniform vec2 res,rot,mouse,rw,szs;uniform float t,time,dpr,dust;varying float vL,vA,vG;
void main(){
 float k=clamp((t-r.x*.42)/.58,0.,1.);k=k*k*k*(k*(k*6.-15.)+10.);
 vec2 qa=a.xy*pA.z+pA.xy+rot*(a.z-.5)*pA.z*.2*rw.x,qb=b.xy*pB.z+pB.xy+rot*(b.z-.5)*pB.z*.2*rw.y;
 vec2 p=mix(qa,qb,k),d=qb-qa;float mid=sin(3.14159*k);
 float an=r.y*6.2832+time*.12;
 p+=mid*min(1.,length(d)/50.)*(vec2(-d.y,d.x)*(r.y-.5)*.55+vec2(cos(an),sin(an))*min(res.y,900.)*.13*r.x);
 p+=vec2(sin(time*.5+r.y*40.),cos(time*.43+r.x*47.))*(.35+dust*9.);
 float ga=step(1.5,a.w),gb=step(1.5,b.w),la=a.w-2.*ga,lb=b.w-2.*gb;
 vL=mix(la,lb,k);vG=mix(ga,gb,k);
 float m=distance(p,mouse);float lit=exp(-m*m/(2.*15000.));vA=lit;
 vL*=1.+.55*lit;
 gl_Position=vec4(p.x/res.x*2.-1.,1.-p.y/res.y*2.,0.,1.);
 gl_PointSize=dpr*mix(szs.x,szs.y,k)*(.72+.75*min(vL,1.2))*(1.+.35*lit)+.35;
}`));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, `
precision mediump float;varying float vL,vA,vG;uniform float alpha;
void main(){float d=length(gl_PointCoord-.5);float s=smoothstep(.5,.22,d);
 vec3 c=mix(vec3(.957,.918,.933),vec3(.937,.69,.55),clamp(vG+vA*.75,0.,1.));
 float o=s*clamp(vL,0.,1.)*alpha;gl_FragColor=vec4(c*o,o);}`));
  gl.linkProgram(prog); gl.useProgram(prog);
  for (const n of ["pA", "pB", "res", "rot", "mouse", "rw", "szs", "t", "time", "dpr", "dust", "alpha"]) U[n] = gl.getUniformLocation(prog, n);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const rnd = new Float32Array(N * 2).map(Math.random); buf("rnd", rnd);
  gl.enableVertexAttribArray(gl.getAttribLocation(prog, "r")); gl.vertexAttribPointer(gl.getAttribLocation(prog, "r"), 2, gl.FLOAT, false, 0, 0);
  const po = new Float32Array(N * 4), du = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) {
    const c = (k) => raw.charCodeAt(i * 6 + k);
    po.set([(c(0) + c(1) * 256) / 65535 * 0.8, (c(2) + c(3) * 256) / 65535, c(4) / 255, c(5) / 255], i * 4);
    const l = Math.random(); du.set([Math.random() * 1.15 - 0.575, Math.random() * 1.15 - 0.575, 0.5, 0.09 + 0.6 * l ** 5 + (l > 0.995 ? 2.3 : 0)], i * 4);
  }
  buf("portrait", po); buf("dust", du); outline("portrait", po, 0.3, 0.58, 1);
} else document.documentElement.classList.add("nogl");

/* Umriss jeder Form: dort arbeiten die KI-Agenten */
function outline(name, arr, cx, cy, k) {
  const o = Array.from({ length: BINS }, () => [cx, cy, 0]);
  for (let i = 0; i < arr.length; i += 4) { if (arr[i + 3] < 0.12) continue; const x = arr[i] - cx, y = arr[i + 1] - cy, d = Math.hypot(x, y * k), b = ((Math.atan2(y * k, x) / 6.28319 + 1) % 1 * BINS) | 0; if (d > o[b][2]) o[b] = [arr[i], arr[i + 1], d]; }
  for (let n = 0; n < BINS; n++) for (let j = 1; !o[n][2] && j < BINS; j++) { const q = o[(n + j) % BINS]; if (q[2] && !q[3]) o[n] = [q[0], q[1], q[2], 1]; }
  rim[name] = o;
}
/* Formen werden auf eine unsichtbare Fläche gezeichnet und in Punkte zerlegt */
/* Rot = Helligkeit, Grün = Kupferton, Blau = feines Raster (kleine Schrift) */
const W1 = "#ff0000", G1 = "#ffff00", D1 = "#b00000", WF = "#ff00ff", GF = "#ffffff", F = (w, s) => `${w} ${s}px "Mona Sans",sans-serif`;
function sample(name, w, h, st, draw) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d", { willReadFrequently: true });
  x.lineJoin = x.lineCap = "round"; x.textBaseline = "middle"; draw(x);
  const d = x.getImageData(0, 0, w, h).data, px = [];
  for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) {
    const i = y * w + X; if (d[i * 4] < 70) continue;
    const g = d[i * 4 + 2] > 120 ? 2 : st; if (y % g === 0 && (X + (g > 2 && (y / g) % 2 ? g >> 1 : 0)) % g === 0) px.push(i);
  }
  for (let i = px.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [px[i], px[j]] = [px[j], px[i]]; }
  const o = new Float32Array(N * 4), full = px.length, jit = st * 0.12;
  for (let i = 0; i < N; i++) {
    const p = px[i % px.length], X = p % w, Y = p / w | 0, dim = i < full ? 1 : 0;
    o.set([(X + (Math.random() - 0.5) * jit - w / 2) / w, (Y + (Math.random() - 0.5) * jit - h / 2) / w, 0.5, dim * d[p * 4] / 255 * (0.8 + Math.random() * 0.2) + (d[p * 4 + 1] > 120 ? 2 : 0)], i * 4);
  }
  buf(name, o); S[name].asp = w / h; outline(name, o, 0, 0, w / h);
}
function buildShapes() {
  if (!gl) return; const d = L.draw, tall = small.matches;
  const mid = (x, t, X, Y) => { x.textAlign = "center"; x.fillText(t, X, Y); };
  sample("num", 1500, 380, tall ? 8 : 5, (x) => { x.font = F(560, 300); try { x.letterSpacing = "-14px"; } catch (e) {} const s = Math.min(1, 1440 / x.measureText(d.num).width); x.font = F(560, 300 * s); x.fillStyle = W1; mid(x, d.num, 750, 200); });
  const box = (x, X, Y, w, h, c = W1) => { x.strokeStyle = c; x.beginPath(); x.roundRect(X, Y, w, h, 16); x.stroke(); };
  const wh = tall ? [900, 900] : [1300, 1000];
  sample("win", ...wh, 4, (x) => {
    const at = tall ? [[20, 30], [470, 90], [40, 350], [490, 420], [250, 650]] : [[40, 60], [500, 20], [900, 180], [160, 520], [650, 560]];
    x.lineWidth = 6; at.forEach(([X, Y], i) => { const w = tall ? 390 : 380, h = tall ? 225 : 330; x.clearRect(X - 10, Y - 10, w + 20, h + 20); box(x, X, Y, w, h); x.fillStyle = WF; x.textAlign = "left"; x.font = F(520, 46); x.fillText(d.win[i], X + 26, Y + 45); x.fillStyle = W1; x.fillRect(X, Y + 80, w, 6); x.fillStyle = D1; for (let k = 0, y = Y + 112; y < Y + h - 20; k++, y += 34) x.fillRect(X + 26, y - (y % 4), (w - 52) * [0.9, 0.55, 0.75, 0.4, 0.82, 0.6][(k + i) % 6], 9); });
  });
  sample("flow", ...wh, 4, (x) => {
    const n = tall ? [[450, 80], [450, 300], [450, 560], [450, 800], [730, 430]] : [[150, 300], [500, 300], [845, 300], [1175, 300], [672, 700]];
    const line = (a, b, c) => { x.strokeStyle = c; x.lineWidth = 6; x.beginPath(); x.moveTo(...n[a]); if (a === 4 || b === 4) { const [p, q] = [n[a], n[b]]; tall ? x.bezierCurveTo(b === 4 ? q[0] : p[0], p[1], b === 4 ? q[0] : p[0], q[1], ...q) : x.bezierCurveTo(p[0], b === 4 ? q[1] : p[1], q[0], b === 4 ? q[1] : p[1], ...q); } else x.lineTo(...n[b]); x.stroke(); };
    line(0, 1, W1); line(1, 2, W1); line(2, 3, W1); line(1, 4, G1); line(4, 2, G1);
    n.forEach(([X, Y], i) => { x.font = F(520, tall ? 50 : 44); const w = x.measureText(d.flow[i]).width + 64, h = tall ? 100 : 104; x.clearRect(X - w / 2 - 6, Y - h / 2 - 6, w + 12, h + 12); x.lineWidth = 6; box(x, X - w / 2, Y - h / 2, w, h, i === 4 ? G1 : W1); x.fillStyle = i === 4 ? GF : WF; mid(x, d.flow[i], X, Y + 3); });
  });
  sample("chk", 1000, 900, 4, (x) => {
    d.chk.forEach((t, i) => { const y = 120 + i * 215; x.lineWidth = 7; box(x, 40, y - 62, 124, 124, D1); x.strokeStyle = G1; x.lineWidth = 17; x.beginPath(); x.moveTo(70, y + 4); x.lineTo(95, y + 30); x.lineTo(138, y - 28); x.stroke(); x.fillStyle = WF; x.textAlign = "left"; x.font = F(440, 66); const s = Math.min(1, 750 / x.measureText(t).width); x.font = F(440, 66 * s); x.fillText(t, 215, y + 4); if (i < 3) { x.fillStyle = D1; x.fillRect(215, y + 105 - ((y + 105) % 4), 745, 6); } });
  });
  sample("clock", 1000, 1000, 4, (x) => {
    for (let i = 0; i < 96; i++) { const a = i / 96 * 6.28319, b = i % 4 === 0, r = b ? 390 : 432; x.strokeStyle = b ? W1 : D1; x.lineWidth = b ? 9 : 5; x.beginPath(); x.moveTo(500 + Math.cos(a) * r, 500 + Math.sin(a) * r); x.lineTo(500 + Math.cos(a) * 470, 500 + Math.sin(a) * 470); x.stroke(); }
    x.fillStyle = W1; x.font = F(560, 210); try { x.letterSpacing = "-10px"; } catch (e) {} mid(x, "24/7", 495, 512);
  });
  last = "";
}

/* Wo jede Form sitzt: immer passend zu einem Element der Seite */
const vw = () => cv.clientWidth, vh = () => cv.clientHeight;
const fit = (id, sh) => { const r = $(id).getBoundingClientRect(), a = S[sh]?.asp || 1, s = Math.min(r.width, r.height * a); return [r.left + r.width / 2, r.top + r.height / 2, s]; };
const place = {
  hero: () => { const r = $("#aHero").getBoundingClientRect(), s = small.matches ? Math.min(r.height / 0.7, r.width / 0.5) : Math.min(r.height / 0.74, r.width / 0.52); return [r.left + r.width / 2 - 0.325 * s, r.bottom - s * (small.matches ? 0.96 : 0.985), s]; },
  dust: () => [vw() / 2, vh() / 2, Math.max(vw(), vh())],
  num: () => fit("#aNum", "num"), win: () => fit("#aStep", "win"), flow: () => fit("#aStep", "flow"), chk: () => { const f = fit("#aStep", "chk"); f[2] *= 0.86; return f; }, clock: () => { const f = fit("#aStep", "clock"); f[2] *= 0.94; return f; },
  photo: () => { const r = $("#ph").getBoundingClientRect(); return [r.left, r.top, r.height]; },
};
const shapeOf = { hero: "portrait", photo: "portrait" };
let keys = [], box = {}, last = "";
function measure() {
  const y0 = scrollY, h = innerHeight, top = (id) => $(id).getBoundingClientRect().top + y0;
  for (const id of ["#math", "#wie", "#vision", "#micha"]) box[id] = [top(id), $(id).offsetHeight - h];
  const m = (p) => box["#math"][0] + p * box["#math"][1], w = (p) => box["#wie"][0] + p * box["#wie"][1], i = (p) => box["#micha"][0] + p * box["#micha"][1];
  const tail = $("#video").getBoundingClientRect().top + y0;
  keys = [[-1, "hero", 1], [h * 0.12, "hero", 1], [m(0.12), "dust", 1], [m(0.3), "dust", 1], [m(0.62), "num", 1], [m(1) + h * 0.1, "num", 1], [m(1) + h * 0.95, "dust", 0],
    [w(0) - h * 0.75, "dust", 0], [w(0) - h * 0.5, "dust", 0.9], [w(0.1), "win", 1], [w(0.2), "win", 1], [w(0.36), "flow", 1], [w(0.46), "flow", 1], [w(0.61), "chk", 1], [w(0.71), "chk", 1], [w(0.86), "clock", 1], [w(1) + h * 0.7, "clock", 1], [w(1) + h, "dust", 0],
    [i(0) - h * 0.9, "dust", 0], [i(0) - h * 0.55, "dust", 0.9], [i(0.3), "photo", 1], [i(0.42), "photo", 1], [i(0.62), "photo", 0]];
}

/* ---------- Ablauf pro Bild ---------- */
const mouse = { x: -999, y: -999, tx: -999, ty: -999, rx: 0, ry: 0, seen: false };
addEventListener("pointermove", (e) => { if (e.pointerType !== "touch") { mouse.tx = e.clientX; mouse.ty = e.clientY; if (!mouse.seen) { mouse.x = e.clientX; mouse.y = e.clientY; } mouse.seen = true; } }, { passive: true });
let ys = scrollY, prev = performance.now(), born = prev, vel = 0, dprNow = 1;
function size() {
  dprNow = Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.round(vw() * dprNow); cv.height = Math.round(vh() * dprNow); if (gl) gl.viewport(0, 0, cv.width, cv.height);
  crew.width = cv.width; crew.height = cv.height;
  fx.width = Math.round(fx.clientWidth * dprNow); fx.height = Math.round(fx.clientHeight * dprNow);
}
let cur = null;
function dots(now) {
  cur = null; if (!gl) return;
  let k = keys.findIndex((x) => x[0] > ys); if (k < 1) k = keys.length - 1;
  const [ya, a, aa] = keys[k - 1], [yb, b, ab] = keys[k]; let t = clamp((ys - ya) / (yb - ya)), al = aa + (ab - aa) * t, A = a, B = b;
  const intro = calm ? 1 : clamp((now - born - 150) / 2600);
  if (intro < 1 && k === 1) { A = "dust"; B = "hero"; t = intro; }
  gl.clear(gl.COLOR_BUFFER_BIT); if (al < 0.004) return;
  cur = { A, B, t, al };
  const sa = shapeOf[A] || A, sb = shapeOf[B] || B, id = sa + sb;
  if (id !== last) { [["a", sa], ["b", sb]].forEach(([n, s]) => { const l = gl.getAttribLocation(prog, n); gl.bindBuffer(gl.ARRAY_BUFFER, S[s]); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 0, 0); }); last = id; }
  const pa = place[A](), pb = place[B](), mob = small.matches;
  const ps = (n, p) => n === "portrait" ? clamp(p[2] / (mob ? 520 : 760), 0.85, 1.9) : n === "dust" ? 1.7 : n === "num" ? clamp(p[2] / 1500 * (mob ? 8 : 5) * 0.62, 1.1, 2.7) : clamp(p[2] / 1000 * 2.7, 0.95, 1.7);
  const auto = !mouse.seen, tx = auto ? vw() * (0.5 + 0.34 * Math.sin(now / 2600)) : mouse.tx, ty = auto ? vh() * (0.36 + 0.16 * Math.cos(now / 3400)) : mouse.ty;
  if (auto && mouse.x < 0) { mouse.x = tx; mouse.y = ty; }
  mouse.x += (tx - mouse.x) * 0.09; mouse.y += (ty - mouse.y) * 0.09;
  const face = B === "photo" || A === "photo" ? 1 - (B === "photo" ? soft(t) : 1) : 1;
  gl.uniform3fv(U.pA, pa); gl.uniform3fv(U.pB, pb); gl.uniform2f(U.res, vw(), vh());
  gl.uniform2f(U.rot, clamp((mouse.x / vw() - 0.5) * 0.85, -0.5, 0.5) * face, clamp((mouse.y / vh() - 0.45) * 0.45, -0.3, 0.3) * face);
  gl.uniform2f(U.mouse, mouse.x, mouse.y); gl.uniform2f(U.rw, sa === "portrait" ? 1 : 0, sb === "portrait" ? 1 : 0); gl.uniform2f(U.szs, ps(sa, pa), ps(sb, pb));
  gl.uniform1f(U.t, t); gl.uniform1f(U.time, calm ? 0 : (now - born) / 1000); gl.uniform1f(U.dpr, dprNow); gl.uniform1f(U.alpha, al);
  gl.uniform1f(U.dust, (sa === "dust" ? 1 - t : 0) + (sb === "dust" ? t : 0));
  gl.drawArrays(gl.POINTS, 0, N);
}

/* ---------- KI-Agenten: kleine Helfer, die die Punkte an ihren Platz tragen ---------- */
const crew = $("#crew"), cc = crew.getContext("2d");
function sprite(body, dark, load, blink, eye) {
  const c = document.createElement("canvas"); c.width = c.height = 144; const x = c.getContext("2d"), cop = "#efb08c"; x.scale(1.5, 1.5); x.lineCap = "round";
  x.strokeStyle = body; x.lineWidth = 3.4; x.beginPath(); x.moveTo(48, 20); x.lineTo(48, 11); x.stroke();
  x.fillStyle = cop; x.beginPath(); x.arc(48, 9, 5, 0, 7); x.fill();
  x.fillStyle = body; x.beginPath(); x.roundRect(23, 19, 50, 34, 14); x.fill();
  x.fillStyle = dark; x.beginPath(); x.roundRect(29, 27, 38, 18, 9); x.fill();
  x.fillStyle = eye; if (blink) { x.fillRect(35, 35, 9, 2.4); x.fillRect(52, 35, 9, 2.4); } else { x.beginPath(); x.arc(39.5, 36, 4.3, 0, 7); x.arc(56.5, 36, 4.3, 0, 7); x.fill(); }
  x.fillStyle = body; x.beginPath(); x.roundRect(34, 56, 28, 18, [6, 6, 11, 11]); x.fill();
  x.strokeStyle = body; x.lineWidth = 4.4; x.beginPath(); x.moveTo(35, 60); load ? x.quadraticCurveTo(26, 70, 38, 81) : x.quadraticCurveTo(25, 64, 26, 75); x.moveTo(61, 60); load ? x.quadraticCurveTo(70, 70, 58, 81) : x.quadraticCurveTo(71, 64, 70, 75); x.stroke();
  if (load) { x.shadowColor = cop; x.shadowBlur = 14; x.fillStyle = cop; x.beginPath(); x.arc(48, 83, 8.5, 0, 7); x.fill(); x.fill(); }
  return c;
}
const set = (b, d, e) => [0, 1].map((l) => [0, 1].map((k) => sprite(b, d, l, k, e))), LIGHT = set("#f4edf0", "#2a1424", "#efb08c"), DARK = set("#45203a", "#fbf6f8", "#b4431f");
const bot = (c, S1, x, y, size, load, tilt, seed, now) => { const bl = (now / 1000 + seed * 9) % 3.7 < 0.13 ? 1 : 0; c.save(); c.translate(x, y); c.rotate(tilt); c.drawImage(S1[load ? 1 : 0][bl], -size / 2, -size * 0.86, size, size); c.restore(); };
/* Lieber wenige, die man gut erkennt. Die ersten drei tragen ein Schild. */
const CREW = phone.matches ? 13 : 24, ROLE = [0.97, 0.53, 0.76];
const TEAM = Array.from({ length: CREW }, (_, i) => ({ th: i < 3 ? ROLE[i] : (i - 2.5) / (CREW - 3), tag: i, s: (i * 0.618034) % 1, v: 0.085 + ((i * 0.37) % 1) * 0.05, R: 0.4 + ((i * 0.53) % 1) * 0.6, z: i < 3 ? 1 : (i * 0.71) % 1, dx: (i * 0.618034 + 0.1) % 1, dy: (i * 0.414 + 0.2) % 1 })).sort((a, b) => a.z - b.z);
function spot(s, a) {
  if (s === "dust") return [vw() * (0.05 + a.dx * 0.9), vh() * (0.14 + a.dy * 0.8), 0, 0, 0];
  const n = shapeOf[s] || s, P = place[s](), face = n === "portrait", th = face ? 0.44 + a.th * 0.62 : a.th; /* beim Porträt nur Schultern und Kopf, nie vor dem Gesicht */
  const q = rim[n]?.[Math.floor((th % 1) * BINS)]; if (!q) return [vw() / 2, vh() / 2, 0, 0, 0];
  return [P[0] + q[0] * P[2], P[1] + q[1] * P[2], Math.cos(th * 6.28319), Math.sin(th * 6.28319), 1];
}
function agents(now) {
  cc.setTransform(dprNow, 0, 0, dprNow, 0, 0); cc.clearRect(0, 0, vw(), vh()); if (!cur) return;
  const { A, B, t, al } = cur, time = calm ? 3 : (now - born) / 1000, mob = phone.matches, reach = mob ? 52 : 120;
  const show = (s) => (s === "dust" ? 0 : s === "photo" ? 0.9 : 1), base = al * (show(A) + (show(B) - show(A)) * t);
  for (const a of TEAM) {
    const pa = spot(A, a), pb = A === B ? pa : spot(B, a); let k = A === B ? 0 : clamp((t - a.s * 0.3) / 0.7); k = k * k * k * (k * (k * 6 - 15) + 10);
    const mid = Math.sin(3.14159 * k), dx = pb[0] - pa[0], dy = pb[1] - pa[1], ph = (time * a.v + a.s) % 1;
    const out = ph < 0.45 ? 1 - soft(ph / 0.45) : ph < 0.56 ? 0 : soft((ph - 0.56) / 0.44), on = pa[4] + (pb[4] - pa[4]) * k;
    const nx = pa[2] + (pb[2] - pa[2]) * k, ny = pa[3] + (pb[3] - pa[3]) * k, R = reach * a.R * out * on + (mob ? 13 : 20) * on;
    const x = pa[0] + dx * k - dy * mid * (a.s - 0.5) * 0.5 + nx * R - ny * Math.sin(ph * 6.28) * 14 + Math.sin(time * 0.6 + a.s * 30) * 5 * (2 - on);
    const y = pa[1] + dy * k + dx * mid * (a.s - 0.5) * 0.5 + ny * R + nx * Math.sin(ph * 6.28) * 14 + Math.sin(time * 1.7 + a.s * 40) * 3;
    if (x < -40 || x > vw() + 40 || y < -40 || y > vh() + 40) { a.x = x; continue; }
    const load = on < 0.5 || (k > 0.03 && k < 0.97) || ph < 0.5, size = (mob ? 25 : 34) + a.z * (mob ? 9 : 14), vx = a.x == null ? 0 : x - a.x; a.x = x; a.tl = (a.tl || 0) * 0.9 + clamp(vx * 0.12, -0.4, 0.4) * 0.1;
    const sky = ramp(y, mob ? 74 : 86, mob ? 98 : 122), va = base * (0.62 + 0.38 * a.z) * sky; if (va < 0.01) continue; cc.globalAlpha = va;
    if (on > 0.9 && ph > 0.45 && ph < 0.6) { const f = 1 - (ph - 0.45) / 0.15, g = 5 + (1 - f) * 16; cc.save(); cc.globalAlpha *= f * 0.8; cc.strokeStyle = "#efb08c"; cc.lineWidth = 1.4; cc.beginPath(); cc.arc(pa[0] + dx * k, pa[1] + dy * k, g, 0, 7); cc.stroke(); cc.restore(); }
    bot(cc, LIGHT, x, y, size, load, a.tl, a.s, now);
    const jobs = L.jobs[k < 0.5 ? A : B];
    const sc = k < 0.5 ? A : B, okMob = !mob || (sc === "hero" && !a.tag) || sc === "num" || sc === "clock";
    if (jobs && jobs[a.tag] && on > 0.95 && okMob) {
      const fs = mob ? 13 : 14, W = '"Mona Sans",sans-serif', name = lang === "en" ? "AI agent" : "KI-Agent";
      cc.font = `480 ${fs}px ${W}`; const w = Math.max(cc.measureText(jobs[a.tag]).width, fs * 4.4) + 20, h = fs * 2 + 20;
      let tx = nx >= 0 ? x + size * 0.5 : x - size * 0.5 - w, ty = y - size * 0.45 - h / 2;
      if (tx + w > vw() - 8 || tx < 8) { tx = clamp(x - w / 2, 8, vw() - w - 8); ty = y + size * 0.3; }
      cc.globalAlpha = base * sky * (1 - Math.min(1, mid * 3)); cc.textBaseline = "middle"; cc.fillStyle = "#2a1424"; cc.beginPath(); cc.roundRect(tx, ty, w, h, 9); cc.fill();
      cc.fillStyle = "#efb08c"; cc.font = `620 ${fs}px ${W}`; cc.fillText(name, tx + 10, ty + 10 + fs * 0.5); cc.fillStyle = "#f4edf0"; cc.font = `480 ${fs}px ${W}`; cc.fillText(jobs[a.tag], tx + 10, ty + 12 + fs * 1.5);
    }
  }
  cc.globalAlpha = 1;
}

/* Scanner: rechts Klick-Arbeit, an der Linie zerfällt sie, links bleibt der Ablauf */
const fx = $("#fx"), fc = fx.getContext("2d"); let bx = 0, wasOne = null; const sparks = [], lnE = $("#ln"), lnP = $("#ln p");
const hash = (a, b, c) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };
const TINT = ["#b4431f", "#d8622f", "#2a1c26", "#8a5a72", "#efb08c"];
function belt(dt) {
  const r = $("#belt").getBoundingClientRect(); if (r.bottom < -80 || r.top > innerHeight + 80 || !cards.length) return;
  const w = r.width, cw = cards[0].offsetWidth, ch = cards[0].offsetHeight, gap = small.matches ? 34 : 70, step = cw + gap, all = step * cards.length, band = small.matches ? 74 : 130, px = 4, one = w < 700;
  bx += calm ? 0 : one ? dt : dt * (46 + Math.min(420, Math.abs(vel) * 0.32));
  /* Handy: eine Karte nach der anderen, der Scanner fährt drüber, der Ablauf bleibt in Ruhe lesbar stehen */
  const T = 6.4, now1 = Math.floor(bx / T) % cards.length, tt = calm ? 4 : bx % T, sweep = ramp(tt, 1.3, 3), x0 = (w - cw) / 2, ln1 = x0 - 20 + soft(sweep) * (cw + 40);
  if (one !== wasOne) { wasOne = one; if (!one) { lnE.style.left = lnE.className = lnP.style.left = lnP.style.opacity = ""; } }
  if (one) { lnE.style.left = ln1 + "px"; lnE.className = sweep > 0 && sweep < 1 ? "" : "off"; lnP.style.left = w / 2 - ln1 + "px"; lnP.style.opacity = ramp(tt, 2.8, 3.2) * (1 - ramp(tt, 6, 6.3)); }
  fc.setTransform(dprNow, 0, 0, dprNow, 0, 0); fc.clearRect(0, 0, w, r.height);
  cards.forEach((c, i) => {
    let line = w / 2, x = 0;
    if (one) { const slide = 1 - (1 - ramp(tt, 0, 0.9)) ** 4, prevI = (now1 + cards.length - 1) % cards.length; if (i === now1) { x = x0 + (1 - slide) * w; line = tt < 1.3 ? -999 : ln1; } else if (i === prevI && bx > T && !calm) { x = x0 - slide * w; line = 9999; } else { x = 3 * w; line = -999; } }
    else { x = ((i * step - bx) % all + all) % all; if (x > all - step * 1.0 - Math.max(0, line - cw)) x -= all; x += line - cw * 0.45;
    if (x > line + all - step) x -= all; }
    const cut = clamp(line - x, 0, cw), s = twins[i];
    c.style.transform = s.style.transform = `translate3d(${x}px,0,0)`;
    const see = x < w && x + cw > 0; c.style.visibility = see && cut < cw ? "visible" : "hidden"; s.style.visibility = see && cut > 0 ? "visible" : "hidden";
    c.style.clipPath = `inset(0 0 0 ${cut}px)`; s.style.clipPath = `inset(0 ${cw - cut}px 0 0)`;
    if (cut <= -band || cut >= cw || x > line + band) return;
    const g0 = Math.floor(Math.max(0, line - x) / px), g1 = Math.min(Math.ceil((line + band - x) / px), Math.floor(cw / px));
    for (let gx = g0; gx < g1; gx++) { const sx = x + gx * px, q = 1 - (sx - line) / band; if (q <= 0) break; const pr = q ** 1.9;
      for (let gy = 0; gy < ch / px; gy++) { const n = hash(gx, gy, i); if (n < pr) { const v = hash(gy, gx, i + 9); fc.fillStyle = v < 0.2 ? TINT[(v * 25) | 0] : "#ebe4e7"; fc.fillRect(sx - 0.3, gy * px - 0.3, px + 0.6, px + 0.6); } } }
    if (cut > 0 && !calm) for (let k = 0; k < 3; k++) sparks.push({ x: line, y: Math.random() * ch, v: 40 + Math.random() * 190, l: 1, s: 1.5 + Math.random() * 2.5, c: TINT[Math.random() * 5 | 0], w: Math.random() * 6 });
  });
  for (let i = sparks.length - 1; i >= 0; i--) { const p = sparks[i]; p.l -= dt * 1.15; if (p.l <= 0) { sparks.splice(i, 1); continue; } p.x -= p.v * dt * p.l; p.y += Math.sin(p.w += dt * 3) * 9 * dt; fc.globalAlpha = p.l * p.l; fc.fillStyle = p.c; fc.fillRect(p.x, p.y, p.s, p.s); }
  fc.globalAlpha = 1;
  /* zwei Agenten schieben den Scanner, die anderen tragen die Punkte unten zum fertigen Ablauf */
  const li = one ? ln1 : w / 2, go = !one || (sweep > 0.02 && sweep < 0.98), tm = calm ? 0 : performance.now(), z = one ? 34 : 46;
  if (go) {
    [0.3, 0.66].forEach((f, i) => bot(fc, DARK, li - z * 0.42, ch * f + Math.sin(tm / 430 + i * 2.4) * 7, z, 0, 0.16, i * 0.4, tm));
    for (let i = 0; i < (one ? 1 : 3); i++) { const ph = (tm / 1000 * 0.16 + i * 0.36) % 1, f = ph < 0.6 ? soft(ph / 0.6) : 1 - soft((ph - 0.6) / 0.4); bot(fc, DARK, li - 6 - f * (one ? 120 : 250 + i * 50), ch - (one ? 14 : 18 + i * 28) + Math.sin(tm / 380 + i) * 3, z * 0.86, ph < 0.6 ? 1 : 0, ph < 0.6 ? -0.1 : 0.1, i * 0.3, tm); }
  }
}

const nav = $("#nav"), tones = $$("[data-tone]"), film = $("#film"), mA = $("#math .a"), mB = $$("#math .b span"), mBw = $("#math .b"), mC = $("#math .c"), bars = $$("#bar i"), pro = (id) => clamp((ys - box[id][0]) / box[id][1]);
let tone = "";
function scenes() {
  const h = innerHeight, near = (id) => ys > box[id][0] - h && ys < box[id][0] + box[id][1] + h;
  let tn = "dk"; for (const s of tones) { const r = s.getBoundingClientRect(); if (r.top <= 40 && r.bottom > 40) { tn = s.dataset.tone; break; } }
  if (tn !== tone) { tone = tn; nav.className = tn === "lt" ? "lt" : tn === "dk" ? "dk" : ""; if (tn === "pl") nav.style.background = "#45203a"; else nav.style.background = ""; }
  nav.classList.toggle("top", scrollY < h * 0.5);
  if (near("#math")) {
    const p = (ys - box["#math"][0]) / box["#math"][1], q = soft(ramp(p, -0.02, 0.1)) * (1 - soft(ramp(p, 0.24, 0.32)));
    mA.style.opacity = q; mA.style.transform = `translateY(${(1 - ramp(p, -0.05, 0.12)) * 40 - ramp(p, 0.24, 0.34) * 50}px)`;
    mBw.style.opacity = p > 0.3 ? 1 : 0; mB.forEach((e, i) => (e.style.opacity = soft(ramp(p, 0.33 + i * 0.055, 0.4 + i * 0.055))));
    const c = soft(ramp(p, 0.62, 0.72)); mC.style.opacity = c; mC.style.transform = `translateY(${(1 - c) * 26}px)`;
  }
  const f = film.getBoundingClientRect(); if (f.top < h && f.bottom > 0) film.style.setProperty("--p", calm ? 1 : soft(clamp((h * 0.98 - f.top) / (h * 0.72))));
  rows.forEach((e) => { const r = e.getBoundingClientRect(), c = r.top + r.height / 2; e.classList.toggle("on", c < h * 0.76 && c > h * 0.2); });
  if (near("#wie")) {
    const p = pro("#wie"), cuts = [0, 0.27, 0.53, 0.78, 1.01];
    steps.forEach((e, i) => { const a = i ? soft(ramp(p, cuts[i], cuts[i] + 0.045)) : 1, b = i < 3 ? 1 - soft(ramp(p, cuts[i + 1] - 0.045, cuts[i + 1])) : 1; e.style.opacity = a * b; e.style.transform = `translateY(${(1 - a) * 34 - (1 - b) * 34}px)`; e.style.visibility = a * b < 0.01 ? "hidden" : "visible"; });
    bars.forEach((e, i) => e.style.setProperty("--f", ramp(p, cuts[i], Math.min(1, cuts[i + 1]))));
  }
  if (near("#vision")) { const p = pro("#vision"), n = vis.length; vis.forEach((e, i) => (e.style.opacity = 0.17 + 0.83 * ramp(p * 1.32, i / n - 0.02, i / n + 0.07))); $("#vision .lead").style.setProperty("--e", soft(ramp(p, 0.8, 0.92))); }
  if (near("#micha")) { const p = (ys - box["#micha"][0]) / box["#micha"][1]; $("#ph img").style.setProperty("--o", gl ? soft(ramp(p, 0.4, 0.6)) : 1); const o = soft(ramp(p, 0.3, 0.5)); $("#mt").style.setProperty("--o", o); $("#mt").style.transform = `translateY(${(1 - o) * 34}px)`; }
}

let lenis = null;
if (window.Lenis && !calm && matchMedia("(pointer:fine)").matches) lenis = new Lenis({ lerp: 0.095, wheelMultiplier: 1 });
document.addEventListener("click", (e) => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const el = $(a.getAttribute("href")); if (!el) return; e.preventDefault(); const y = el.id === "top" ? 0 : el.getBoundingClientRect().top + scrollY + (el.id === "wie" ? innerHeight * 0.35 : 0) - (["video", "check", "angebot", "leistungen"].includes(el.id) ? 0 : 0); lenis ? lenis.scrollTo(y, { duration: 1.6 }) : scrollTo({ top: y, behavior: calm ? "auto" : "smooth" }); });
function frame(now) {
  const dt = Math.min(0.05, (now - prev) / 1000); prev = now; if (lenis) lenis.raf(now);
  const old = ys; ys += (scrollY - ys) * (calm ? 1 : 1 - Math.exp(-dt * (lenis ? 16 : 11))); if (Math.abs(scrollY - ys) < 0.05) ys = scrollY; vel += ((ys - old) / Math.max(dt, 0.001) - vel) * 0.12;
  scenes(); dots(now); agents(now); belt(dt);
  if (!window.STOP) requestAnimationFrame(frame);
}
const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && (e.target.classList.add("in"), io.unobserve(e.target))), { rootMargin: "0px 0px -12% 0px" });

const boot = (s) => {
  if (s?.quiz) Object.assign(quiz, s.quiz);
  render(); size(); $$("[data-rise],.up").forEach((e) => io.observe(e));
  s?.f?.forEach(([i, v]) => ($("#" + i).value = v));
  document.fonts.load('560 100px "Mona Sans"').then(() => { buildShapes(); measure(); }).catch(() => {});
  let wWas = innerWidth, hWas = innerHeight;
  addEventListener("resize", () => { if (innerWidth === wWas && Math.abs(innerHeight - hWas) < 130 && small.matches) return void size(); wWas = innerWidth; hWas = innerHeight; size(); measure(); });
  small.addEventListener("change", () => { buildShapes(); measure(); });
  new ResizeObserver(measure).observe($("main"));
  born = prev = performance.now(); requestAnimationFrame(frame);
};
window.DM = { frame, set: (y) => { scrollTo(0, y); ys = scrollY; }, box, get keys() { return keys; } };
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ quiz, f: ["f-name", "f-firma", "f-mail"].map((i) => [i, $("#" + i).value]) }));
hot?.ready ? hot.ready(boot) : boot(hot?.data);
}
