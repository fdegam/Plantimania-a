// Vegetación decorativa a puntillismo para la cabecera: ramas de sauce y brotes
// dibujados en gris en un canvas oculto y traducidos a puntos de tinta oliva.
// Se pinta en dos capas (detrás y delante del título) para que las hojas lo crucen.
import {mulberry, U} from "./engine/random.js";

// Puntos del dibujo: se calculan una vez por tamaño y tema.
function dotsFor(build, opts, W, H) {
  const off = document.createElement("canvas"); off.width = W; off.height = H;
  const o = off.getContext("2d"); o.fillStyle = "#fff"; o.fillRect(0, 0, W, H);
  build(o, W, H);
  const px = o.getImageData(0, 0, W, H).data, R = mulberry(opts.seed || 7), S = mulberry((opts.seed || 7) * 31 + 1);
  const n = Math.round(W * H * (opts.density || 0.55)), dots = [];
  const ox = W * 0.35, oy = H * 0.9, maxD = Math.hypot(Math.max(ox, W - ox), Math.max(oy, H - oy)) || 1;
  for (let k = 0; k < n; k++) {
    const x = R() * W, y = R() * H, i = ((y | 0) * W + (x | 0)) * 4, dk = 1 - px[i] / 255;
    if (dk < 0.05 || R() > dk * 1.15) continue;
    const r = (opts.r || 0.62) * (0.7 + dk * 0.55) * (0.8 + R() * 0.4);
    dots.push({x, y, r, dark: dk > 0.62, s: S(), d: Math.hypot(x - ox, y - oy) / maxD});
  }
  return {W, H, dots, ox, oy, maxD, opts};
}

// Pinta todos los puntos de un color con un solo trazado.
function paintDots(g, dots, opts, dark) {
  g.fillStyle = dark ? opts.dark : opts.mid;
  g.beginPath();
  for (const q of dots) if (q.dark === dark) { g.moveTo(q.x + q.r, q.y); g.arc(q.x, q.y, q.r, 0, 6.283); }
  g.fill();
}

function paintStatic(g, S) {
  paintDots(g, S.dots, S.opts, false);
  paintDots(g, S.dots, S.opts, true);
}

export function leafShape(o, x, y, ang, L, w, curv) {
  const ca = Math.cos(ang), sa = Math.sin(ang), P = (u, v) => [x + ca * u - sa * v, y + sa * u + ca * v];
  // cuerpo con degradado (un lado en sombra)
  const a = P(0, 0), b = P(L, curv * L), gL = o.createLinearGradient(...P(L * .5, -w), ...P(L * .5, w));
  gL.addColorStop(0, "rgb(95,95,95)"); gL.addColorStop(.42, "rgb(150,150,150)"); gL.addColorStop(.55, "rgb(70,70,70)"); gL.addColorStop(1, "rgb(25,25,25)");
  o.beginPath(); o.moveTo(...a);
  o.bezierCurveTo(...P(L * .25, -w), ...P(L * .7, -w * .8 + curv * L * .5), ...b);
  o.bezierCurveTo(...P(L * .7, w * .8 + curv * L * .5), ...P(L * .25, w), ...a);
  o.fillStyle = gL; o.fill(); o.lineWidth = 1.3; o.strokeStyle = "rgb(25,25,25)"; o.stroke();
  o.beginPath(); o.moveTo(...a); o.quadraticCurveTo(...P(L * .5, curv * L * .35), ...b); o.lineWidth = 1; o.strokeStyle = "rgb(40,40,40)"; o.stroke();
  for (let t = .18; t < .9; t += .11) {
    const q = P(L * t, curv * L * t * t);
    for (const sg of [-1, 1]) {
      const e = P(L * (t + .09), curv * L * t * t + sg * w * .7 * (1 - t * .6));
      o.beginPath(); o.moveTo(...q); o.lineTo(...e); o.lineWidth = .6; o.strokeStyle = "rgb(90,90,90)"; o.stroke();
    }
  }
}

export function willow(o, x0, y0, len, ang, R, filter) {
  const pts = [];
  for (let i = 0; i <= 40; i++) { const t = i / 40; pts.push([x0 + Math.cos(ang) * len * t + Math.sin(t * 3) * len * .06, y0 + Math.sin(ang) * len * t + t * t * len * .12]); }
  if (filter(-1)) { o.beginPath(); pts.forEach((p, i) => i ? o.lineTo(...p) : o.moveTo(...p)); o.lineWidth = 2.4; o.strokeStyle = "rgb(40,40,40)"; o.stroke(); }
  for (let i = 3; i < 40; i += 1.5) {
    const p = pts[Math.floor(i)];
    if (!filter(Math.floor(i * 2))) continue;
    const side = i % 4 ? 1 : -1, L = len * U(R, .2, .3) * (1 - i / 90), a = ang + side * U(R, .35, .85) + .35;
    leafShape(o, p[0], p[1], a, L, L * .16, U(R, -.12, .12));
  }
}

export function sprig(o, x0, y0, len, ang, R, filter) {
  const pts = [];
  for (let i = 0; i <= 24; i++) { const t = i / 24; pts.push([x0 + Math.cos(ang) * len * t, y0 + Math.sin(ang) * len * t + Math.sin(t * 2.4) * len * .05]); }
  if (filter(-1)) { o.beginPath(); pts.forEach((p, i) => i ? o.lineTo(...p) : o.moveTo(...p)); o.lineWidth = 1.8; o.strokeStyle = "rgb(40,40,40)"; o.stroke(); }
  for (let i = 2; i < 24; i++) {
    if (!filter(i)) continue;
    const p = pts[i], L = len * .11 * (1 - i / 34);
    for (const sg of [-1, 1]) leafShape(o, p[0], p[1], ang + sg * .75, L, L * .32, sg * .08);
  }
}

const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

const FORM_MS = 2600;
let formedOnce = false;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const easeIO = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Dibuja una capa: si se forma, la capa estática se revela con un frente radial desde la base
// y los puntos del frente van sueltos (con deriva y halo), igual que en la animación de EFEDEGAM.
function present(S, form, dpr) {
  const cv = S.cv, g = cv.getContext("2d");
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, S.W, S.H);
  const stat = document.createElement("canvas"); stat.width = S.W * dpr; stat.height = S.H * dpr;
  const sg = stat.getContext("2d"); sg.setTransform(dpr, 0, 0, dpr, 0, 0); paintStatic(sg, S);
  S.stat = stat; S.dpr = dpr;
  if (!form) { g.drawImage(stat, 0, 0, S.W, S.H); return; }
  S.mask = document.createElement("canvas"); S.mask.width = stat.width; S.mask.height = stat.height;
  drawForm(S, 0, 0);
}

function drawForm(S, p, ms) {
  const g = S.cv.getContext("2d"), mg = S.mask.getContext("2d"), dpr = S.dpr;
  // máscara: lo que ya ha llegado, con borde suave
  mg.setTransform(1, 0, 0, 1, 0, 0); mg.globalCompositeOperation = "source-over";
  mg.clearRect(0, 0, S.mask.width, S.mask.height); mg.drawImage(S.stat, 0, 0);
  mg.globalCompositeOperation = "destination-in";
  mg.setTransform(dpr, 0, 0, dpr, 0, 0);
  const R = Math.max(0.0001, p * 1.08), soft = 0.07;
  const gr = mg.createRadialGradient(S.ox, S.oy, 0, S.ox, S.oy, S.maxD);
  gr.addColorStop(0, "rgba(0,0,0,1)");
  gr.addColorStop(Math.max(0, Math.min(1, R - soft)), "rgba(0,0,0,1)");
  gr.addColorStop(Math.min(1, R), "rgba(0,0,0,0)");
  gr.addColorStop(1, "rgba(0,0,0,0)");
  mg.fillStyle = gr; mg.fillRect(0, 0, S.W, S.H);
  mg.globalCompositeOperation = "source-over";
  // frame: visible, con la máscara
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, S.cv.width, S.cv.height); g.drawImage(S.mask, 0, 0);
  // frente: puntos recién llegados, sueltos y con halo
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const band = 0.06, o = S.opts;
  g.beginPath(); g.fillStyle = o.mid; g.globalAlpha = 0.22;
  for (const q of S.dots) {
    const ahead = R - q.d;
    if (ahead < -band || ahead > band * 0.4) continue;
    const settle = Math.min(1, Math.max(0, ahead / band));       // 1 en el frente, 0 ya asentado
    const dx = Math.sin(ms * 0.004 + q.s * 40) * 5 * settle, dy = Math.cos(ms * 0.0037 + q.s * 31) * 4 * settle;
    g.moveTo(q.x + dx + q.r * 2.8, q.y + dy); g.arc(q.x + dx, q.y + dy, q.r * 2.8, 0, 6.283);
  }
  g.fill(); g.globalAlpha = 1;
  g.beginPath(); g.fillStyle = o.dark;
  for (const q of S.dots) {
    const ahead = R - q.d;
    if (ahead < -band || ahead > band * 0.4) continue;
    const settle = Math.min(1, Math.max(0, ahead / band));
    const dx = Math.sin(ms * 0.004 + q.s * 40) * 5 * settle, dy = Math.cos(ms * 0.0037 + q.s * 31) * 4 * settle;
    const r = q.r * (1 + 0.5 * settle);
    g.moveTo(q.x + dx + r, q.y + dy); g.arc(q.x + dx, q.y + dy, r, 0, 6.283);
  }
  g.fill();
}

let generation = 0; // una sola animación viva: un repintado la cancela
function animateForm(sets) {
  const t0 = performance.now(), my = generation;
  const step = now => {
    if (my !== generation) return;
    const t = Math.min(1, (now - t0) / FORM_MS);
    const p = easeIO(t), ms = now - t0;
    for (const S of sets) drawForm(S, p, ms);
    if (t < 1) requestAnimationFrame(step);
    else for (const S of sets) { const g = S.cv.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, S.cv.width, S.cv.height); g.drawImage(S.stat, 0, 0); }
  };
  requestAnimationFrame(step);
}

export function heroScene(back, front) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = back.clientWidth, H = back.clientHeight;
  if (!W || !H) return;
  const make = (cv, layer) => {
    cv.width = W * dpr; cv.height = H * dpr;
    const S = dotsFor((o, w, h) => {
      const R = mulberry(41);
      const F = i => { if (i < 0) return layer === "back"; const hh = mulberry(i * 97 + 5)(); return layer === "front" ? hh < .38 : hh >= .38; };
      willow(o, w * .58, -h * .2, h * 1.35, 1.05, R, F);
      willow(o, w * .6, -h * .1, h * 1.0, 1.55, mulberry(77), F);
      sprig(o, w * .2, h * 1.08, h * .95, -1.25, mulberry(12), F);
      sprig(o, w * .8, h * 1.12, h * .8, -1.9, mulberry(19), F);
    }, {seed: layer === "front" ? 3 : 9, density: .26, mid: css("--hero-mid"), dark: css("--hero-dark"), r: 1.0}, W, H);
    S.cv = cv; S.W = W; S.H = H;
    return S;
  };
  const sets = [make(back, "back"), make(front, "front")];
  const form = !formedOnce && !reduced.matches;
  formedOnce = true;
  generation++;
  for (const S of sets) present(S, form, dpr);
  if (form) animateForm(sets);
}
