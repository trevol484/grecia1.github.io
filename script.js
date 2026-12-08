// ====== PERSONALIZA AQUÍ ======
const CONFIG = { titulo: 'PARA GRECIA' };
// ==============================

const cv = document.getElementById('lienzo');
const ctx = cv.getContext('2d');
const RAMPA = ' .:-=+*#%@';
const LUZ = norm3([-0.4, 0.55, 0.73]);
const DOSPI = Math.PI * 2;
const AU = 2.399963; // ángulo áureo

let W, H, fs, cw, ch, cols, rows, S, SO, depth, cellPt, cellB;

/* ---------- utilidades ---------- */
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function norm3(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0]/l, v[1]/l, v[2]/l]; }
function cross(a, b) { return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]; }
function comb(...t) { const r = [0, 0, 0]; for (const [s, v] of t) { r[0] += s*v[0]; r[1] += s*v[1]; r[2] += s*v[2]; } return r; }
function base(n) {
  const ref = Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const u = norm3(cross(ref, n));
  return [u, cross(n, u)];
}
const tri = x => Math.abs((((x % 2) + 2) % 2) - 1);
const pt = (p, n, c, tono) => ({ x:p[0], y:p[1], z:p[2], nx:n[0], ny:n[1], nz:n[2], h:c[0], s:c[1], l:c[2], tono });

/* =====================================================================
   RAMO: hortensias + lirios
   ===================================================================== */
function construirRamo() {
  const rand = mulberry32(21);
  const P = [];
  const add = (p, n, c, tono) => P.push(pt(p, n, c, tono));

  function hortensia(c, n, rad, col) {
    const [u, v] = base(n);
    const cen = comb([1, c], [-rad * 0.3, n]);
    const NF = 56, fr = rad * 0.21;
    for (let j = 0; j < NF; j++) {
      const cz = 1 - ((j + 0.5) / NF) * 1.05, sz = Math.sqrt(Math.max(0, 1 - cz * cz)), a = j * AU;
      const m = comb([sz * Math.cos(a), u], [sz * Math.sin(a), v], [cz, n]);
      const pc = comb([1, cen], [rad, m]);
      const [tu, tv] = base(m);
      const rot = rand() * Math.PI / 2;
      const cc = [col[0] + (rand() - 0.5) * 16, col[1], col[2] + (rand() - 0.5) * 10];
      const var_ = 0.75 + 0.25 * Math.sin(j * 1.7);
      for (let q = 0; q < 4; q++) {
        const aq = rot + q * Math.PI / 2;
        const d = comb([Math.cos(aq), tu], [Math.sin(aq), tv]);
        const lat = comb([-Math.sin(aq), tu], [Math.cos(aq), tv]);
        for (let k = 1; k <= 3; k++) {
          const s = fr * k / 3, w = fr * 0.42 * Math.sin(Math.PI * (k / 3) * 0.85 + 0.25);
          const bp = comb([1, pc], [s, d], [fr * 0.18 * (1 - k / 3), m]);
          const nn = norm3(comb([1, m], [0.6, d]));
          const tono = (0.45 + 0.55 * k / 3) * var_;
          if (k === 1) add(bp, nn, cc, tono);
          else { add(comb([1, bp], [w, lat]), nn, cc, tono); add(comb([1, bp], [-w, lat]), nn, cc, tono); }
        }
      }
      add(pc, m, [52, 55, 62], 0.9);
    }
  }

  function lirio(c, n, rad, tipo) {
    const [u, v] = base(n), rot = rand() * DOSPI;
    const [col, vena] = tipo;
    for (let i = 0; i < 6; i++) {
      const ai = rot + i * DOSPI / 6;
      const d = comb([Math.cos(ai), u], [Math.sin(ai), v]);
      const lat = comb([-Math.sin(ai), u], [Math.cos(ai), v]);
      for (let j = 0; j < 22; j++) {
        const t = j / 21;
        const r = rad * (0.08 + 0.92 * Math.pow(t, 1.1));
        const hgt = rad * 0.5 * Math.pow(1 - t, 1.6) + rad * 0.1 * Math.pow(t, 3);
        const w = rad * 0.33 * Math.sin(Math.PI * Math.pow(t, 0.7) * 0.95 + 0.15) * (i % 2 ? 1 : 0.88);
        for (let l = -4; l <= 4; l++) {
          const ll = l / 4;
          const cup = rad * 0.07 * ll * ll * Math.min(1, t * 1.5);
          const p = comb([1, c], [r, d], [ll * w, lat], [hgt + cup, n]);
          const nn = norm3(comb([1, n], [0.55 * (1 - t) + 0.1, d], [-ll * 0.5, lat]));
          const enVena = Math.abs(ll) < 0.2;
          let cc = enVena ? vena : col;
          let tono = (0.3 + 0.7 * Math.pow(t, 0.6)) * (enVena ? 0.7 : 1);
          if (col[0] < 30 && col[1] > 80 && !enVena && t > 0.15 && t < 0.8 && rand() < 0.06) { cc = [8, 60, 22]; tono = 0.9; }
          add(p, nn, cc, tono);
        }
      }
      for (let s = 0; s <= 1.001; s += 1 / 8)
        add(comb([1, c], [rad * (0.1 + 0.45 * s), n], [rad * 0.5 * Math.pow(s, 1.5), d]), n, [90, 35, 70], 0.8);
      for (let q = 0; q < 5; q++)
        add(comb([1, c], [rad * 0.55, n], [rad * 0.5, d], [(rand() - 0.5) * rad * 0.1, lat], [(rand() - 0.5) * rad * 0.1, n]), n, [24, 92, 45], 1);
    }
  }

  const hort = [[215,72,58],[200,65,66],[265,50,62],[325,55,70],[240,40,80],[190,60,55]];
  const lirios = [[[0,0,93],[335,60,60]], [[335,70,70],[340,85,45]], [[24,92,56],[10,90,40]], [[50,95,60],[35,95,48]], [[300,40,80],[310,60,50]]];

  const FLORES = 26;
  for (let i = 0; i < FLORES; i++) {
    const cosT = 1 - ((i + 0.5) / FLORES);
    const sinT = Math.sqrt(1 - cosT * cosT), phi = i * AU;
    const c = [0.95 * sinT * Math.cos(phi), cosT * 0.95 + 0.15, 0.95 * sinT * Math.sin(phi)];
    if (rand() < 0.42) hortensia(c, norm3([c[0], c[1] + 0.55, c[2]]), 0.30 + rand() * 0.06, hort[Math.floor(rand() * hort.length)]);
    else lirio(c, norm3([c[0], c[1] + 1.1, c[2]]), 0.30 + rand() * 0.10, lirios[Math.floor(rand() * lirios.length)]);
  }

  // hojas
  for (let i = 0; i < 20; i++) {
    const ang = (i / 20) * DOSPI + rand() * 0.25;
    const d = [Math.cos(ang), 0.22 + rand() * 0.2, Math.sin(ang)];
    const lado = [-Math.sin(ang), 0, Math.cos(ang)];
    const bs = 0.78 + rand() * 0.1;
    for (let j = 0; j < 40; j++) {
      const t = j / 40, w = Math.sin(t * Math.PI) * 0.07;
      for (const sg of [-1, -0.5, 0, 0.5, 1]) {
        const p = [bs*Math.cos(ang)+d[0]*t*0.5+lado[0]*w*sg, 0.08+d[1]*t*0.35-t*0.12, bs*Math.sin(ang)+d[2]*t*0.5+lado[2]*w*sg];
        add(p, norm3([d[0], 0.6, d[2]]), [125,55,36], sg === 0 ? 1 : 0.55 + 0.25 * Math.abs(Math.sin(t * 20)));
      }
    }
  }

  // cono, moño, tallo
  for (let y = 0.12, ri = 0; y > -1.3; y -= 0.015, ri++) {
    const f = (y + 1.3) / 1.42, r = 0.06 + 0.84 * f;
    const cuenta = Math.max(8, Math.floor(DOSPI * r / 0.024));
    for (let k = 0; k < cuenta; k++) {
      const a = (k / cuenta) * DOSPI + (ri % 2) * 0.03;
      add([r*Math.cos(a), y, r*Math.sin(a)], norm3([Math.cos(a), 0.25, Math.sin(a)]), [340,30,72], 0.3 + 0.45 * Math.abs(Math.sin(a * 8)));
    }
  }
  const rm = 0.06 + 0.84 * ((-0.45 + 1.3) / 1.42) + 0.012;
  for (let k = 0; k < 140; k++) {
    const a = (k / 140) * DOSPI;
    for (const dy of [0, -0.016, -0.032]) add([rm*Math.cos(a), -0.45 + dy, rm*Math.sin(a)], norm3([Math.cos(a), 0.2, Math.sin(a)]), [345,85,55], 1);
  }
  for (let y = -1.3; y > -1.5; y -= 0.02) for (let k = 0; k < 9; k++) {
    const a = (k / 9) * DOSPI;
    add([0.04*Math.cos(a), y, 0.04*Math.sin(a)], [Math.cos(a), 0, Math.sin(a)], [120,55,35], 0.9);
  }
  return P;
}

/* =====================================================================
   COSAS FAVORITAS (flotan al fondo). Cada modelo: x = adelante, y = arriba
   ===================================================================== */
function construirObjetos() {
  function elip(L, cen, rad, n, fn) {
    n = Math.round(n * 2);
    for (let k = 0; k < n; k++) {
      const z = 1 - 2 * (k + 0.5) / n, s = Math.sqrt(1 - z * z), a = k * AU;
      const d = [s * Math.cos(a), z, s * Math.sin(a)];
      const p = [cen[0] + rad[0] * d[0], cen[1] + rad[1] * d[1], cen[2] + rad[2] * d[2]];
      const [c, t] = fn(d, p);
      L.push([p, norm3([d[0] / rad[0], d[1] / rad[1], d[2] / rad[2]]), c, t]);
    }
  }

  function dino() {
    const L = [];
    const verde = (d, p) => {
      if (d[1] < -0.35) return [[70, 45, 62], 0.75];
      const raya = Math.sin(p[0] * 34) > 0.35 && d[1] > 0.25;
      return [[125, 55, 40], raya ? 0.35 : 0.8];
    };
    const claro = () => [[70, 45, 62], 0.8];
    const placa = () => [[28, 85, 55], 0.95];
    elip(L, [0, 0.42, 0], [0.30, 0.20, 0.17], 460, verde);
    elip(L, [0.26, 0.58, 0], [0.15, 0.17, 0.11], 160, verde);
    elip(L, [0.42, 0.76, 0], [0.17, 0.10, 0.095], 240, verde);
    elip(L, [0.44, 0.67, 0], [0.14, 0.04, 0.07], 100, claro);
    for (let i = 0; i < 4; i++)
      elip(L, [-0.28 - 0.1 * i, 0.42 - 0.02 * i, 0], [0.16 - 0.026 * i, 0.14 - 0.024 * i, 0.12 - 0.02 * i], 80 - 8 * i, verde);
    // placas dorsales
    for (let k = 0; k < 8; k++) {
      const x = -0.55 + k * 0.1, yb = x > -0.28 ? 0.42 + 0.20 * Math.sqrt(Math.max(0, 1 - (x / 0.30) ** 2)) : 0.42 - 0.02 * ((-0.28 - x) / 0.1) + 0.12;
      elip(L, [x, yb + 0.02, 0], [0.028, 0.05, 0.014], 30, placa);
    }
    for (const sz of [-1, 1]) {
      elip(L, [0.02, 0.25, 0.12 * sz], [0.12, 0.16, 0.07], 160, verde);
      elip(L, [0.05, 0.10, 0.12 * sz], [0.05, 0.10, 0.05], 70, verde);
      elip(L, [0.12, 0.03, 0.12 * sz], [0.10, 0.03, 0.055], 70, verde);
      elip(L, [0.36, 0.47, 0.13 * sz], [0.07, 0.025, 0.025], 30, verde);
      for (let k = 0; k < 3; k++) L.push([[0.19 + 0.025 * k, 0.012, 0.12 * sz + 0.03 * (k - 1)], [0, 1, 0], [0, 0, 95], 1]);
      for (let k = 0; k < 6; k++) L.push([[0.36 + 0.045 * k, 0.70, 0.062 * sz], [0, 0, sz], [0, 0, 95], 1]);
      for (let k = 0; k < 4; k++) L.push([[0.49, 0.80 + 0.006 * k, 0.085 * sz], [0, 0, sz], [48, 95, 60], 1]);
    }
    return { L, centro: [-0.05, 0.42, 0] };
  }

  function lata() {
    const L = [], R = 0.15, Hh = 0.62;
    let i = 0;
    for (let y = 0; y <= Hh; y += 0.011, i++) {
      const f = y / Hh, cnt = Math.floor(DOSPI * R / 0.013);
      for (let k = 0; k < cnt; k++) {
        const a = k / cnt * DOSPI;
        let c, t;
        if (f < 0.05 || f > 0.95) { c = [0, 0, 70]; t = 0.9; }
        else if (Math.abs(f - 0.30) < 0.015 || Math.abs(f - 0.70) < 0.015) { c = [48, 90, 60]; t = 0.95; }
        else if (f > 0.30 && f < 0.70) {
          const texto = f > 0.42 && f < 0.58 && (Math.sin(a * 14) > 0.0) !== (Math.sin(a * 5 + 1) > 0.6);
          c = texto ? [0, 0, 96] : [355, 85, 45]; t = texto ? 1 : 0.75;
        } else { c = [350, 70, 28]; t = 0.45; }
        L.push([[R * Math.cos(a), y, R * Math.sin(a)], [Math.cos(a), 0, Math.sin(a)], c, t]);
      }
    }
    for (let r = 0; r <= R * 0.93; r += 0.011) {
      const cnt = Math.max(1, Math.floor(DOSPI * r / 0.013));
      for (let k = 0; k < cnt; k++) {
        const a = k / cnt * DOSPI, anillo = r > 0.07 && r < 0.095;
        L.push([[r * Math.cos(a), Hh + 0.005, r * Math.sin(a)], [0, 1, 0], anillo ? [0, 0, 45] : [0, 0, 78], anillo ? 0.6 : 0.95]);
      }
    }
    return { L, centro: [0, 0.31, 0] };
  }

  function bolsa() {
    const L = [], Wd = 0.20, Hb = 0.66, nu = 50, nv = 84;
    for (const side of [-1, 1]) for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const u = -1 + 2 * i / nu, v = j / nv;
      const bulge = 0.10 * Math.pow(Math.max(0, 1 - u * u), 0.55) * Math.pow(Math.sin(Math.PI * (0.08 + 0.84 * v)), 0.6);
      const p = [u * Wd, v * Hb, side * (bulge + 0.01)];
      const n = norm3([u * 0.6, (v - 0.5) * 0.25, side]);
      const zig = 0.5 + 0.09 * (tri(u * 3) * 2 - 1);
      const rb = Math.hypot(u * Wd, (v - 0.78) * Hb);
      let c, t;
      if (v < 0.07 || v > 0.93) { c = [0, 0, 75]; t = 0.5 + 0.5 * Math.abs(Math.sin(u * 24)); }
      else if (rb < 0.045) { c = [4, 90, 45]; t = 0.9; }
      else if (rb < 0.075) { c = [0, 0, 95]; t = 1; }
      else if (Math.abs(v - zig) < 0.055) { c = [48, 96, 58]; t = 1; }
      else if (v < 0.28) { c = [22, 95, 52]; t = 0.85; }
      else { c = [4, 88, 48]; t = 0.8; }
      L.push([p, n, c, t]);
    }
    for (let s = 0; s < 14; s++) L.push([[0.02 * Math.sin(s), Hb + 0.01 + s * 0.009, 0], [0, 1, 0], [30, 15, 40], 0.7]);
    for (let k = 0; k < 16; k++) {
      const a = k / 16 * DOSPI, r = 0.055 * (0.4 + 0.6 * (k % 2));
      for (const sg of [-1, 1]) L.push([[r * Math.cos(a), Hb + 0.14 + r * Math.sin(a), 0], [0, 0, sg], k % 2 ? [20, 100, 55] : [48, 100, 60], 1]);
    }
    return { L, centro: [0, 0.38, 0] };
  }

  function bandera() {
    const L = [], FW = 0.6, FH = 0.38, y0 = 0.52, nx = 72, ny = 44;
    for (let y = 0; y <= 0.95; y += 0.008) for (let k = 0; k < 8; k++) {
      const a = k / 8 * DOSPI;
      L.push([[0.014 * Math.cos(a), y, 0.014 * Math.sin(a)], [Math.cos(a), 0, Math.sin(a)], [30, 12, 72], 0.85]);
    }
    for (let k = 0; k < 60; k++) {
      const z = 1 - 2 * (k + 0.5) / 60, s = Math.sqrt(1 - z * z), a = k * AU;
      L.push([[0.035 * s * Math.cos(a), 0.97 + 0.035 * z, 0.035 * s * Math.sin(a)], [s * Math.cos(a), z, s * Math.sin(a)], [48, 95, 58], 1]);
    }
    for (const side of [-1, 1]) for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const x = 0.02 + FW * i / (nx - 1), y = y0 + FH * j / (ny - 1);
      const blanco = (Math.min(7, Math.floor(i / 9)) + Math.min(4, Math.floor(j / 9))) % 2 === 0;
      const fx = x / FW, z = 0.05 * Math.sin(x * 9) * fx;
      const dz = 0.05 * (9 * Math.cos(x * 9) * fx + Math.sin(x * 9) / FW);
      L.push([[x, y, z + side * 0.01], side > 0 ? norm3([-dz, 0, 1]) : norm3([dz, 0, -1]), [0, 0, blanco ? 96 : 30], blanco ? 1 : 0.2]);
    }
    return { L, centro: [0.3, 0.5, 0] };
  }

  // fx, fy: posición en pantalla (fracción); esc: tamaño relativo; yaw0/amp: giro; spin: vuelta completa
  const defs = [
    { m: dino(),    fx: 0.17, fy: 0.30, esc: 1.25, yaw0: -0.35, amp: 0.40, spin: false, fase: 0.0 },
    { m: bolsa(),   fx: 0.19, fy: 0.72, esc: 1.3, yaw0: -0.20, amp: 0.55, spin: false, fase: 1.7 },
    { m: lata(),    fx: 0.83, fy: 0.30, esc: 1.5, yaw0: 0,     amp: 0,    spin: true,  fase: 3.1 },
    { m: bandera(), fx: 0.81, fy: 0.72, esc: 1.2, yaw0: -0.30, amp: 0.45, spin: false, fase: 4.6 }
  ];
  return defs.map(d => {
    const { L, centro } = d.m;
    d.pts = L.map(([p, n, c, t]) => pt([p[0] - centro[0], p[1] - centro[1], p[2] - centro[2]], n, c, t));
    return d;
  });
}

const RAMO = construirRamo();
const OBJETOS = construirObjetos();

/* ---------- fondo: estrellas ---------- */
const rnd = mulberry32(99);
const estrellas = Array.from({ length: 150 }, () => ({ x: rnd(), y: rnd(), r: 0.6 + rnd() * 1.4, f: rnd() * 6.28 }));

/* ---------- tamaño del lienzo ---------- */
function ajustar() {
  const dpr = window.devicePixelRatio || 1;
  W = innerWidth; H = innerHeight;
  cv.width = W * dpr; cv.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  fs = Math.max(6, Math.floor(H / 88));
  ch = fs; cw = fs * 0.6;
  cols = Math.ceil(W / cw); rows = Math.ceil(H / ch);
  S = Math.min(H * 0.28, W * 0.30);       // escala del ramo
  SO = Math.min(H * 0.28, W * 0.16);      // escala base de los objetos
  depth = new Float32Array(cols * rows);
  cellPt = new Array(cols * rows);
  cellB = new Float32Array(cols * rows);
}
addEventListener('resize', ajustar);
ajustar();

/* ---------- proyección de un grupo de puntos ---------- */
let tocadas = [];
function proyectar(pts, yaw, pit, cx, cy, esc, yoff, zb) {
  const cY = Math.cos(yaw), sY = Math.sin(yaw), cP = Math.cos(pit), sP = Math.sin(pit);
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const nz1 = -p.nx * sY + p.nz * cY;
    const nz2 = p.ny * sP + nz1 * cP;
    if (nz2 < -0.05) continue;
    const x1 = p.x * cY + p.z * sY, z1 = -p.x * sY + p.z * cY;
    const y2 = p.y * cP - z1 * sP, z2 = p.y * sP + z1 * cP;
    const f = 1 / (1 - z2 * 0.15);
    const xs = cx + x1 * f * esc, ys = cy - (y2 + yoff) * f * esc;
    const c = Math.floor(xs / cw), r = Math.floor(ys / ch);
    if (c < 0 || r < 0 || c >= cols || r >= rows) continue;
    const idx = r * cols + c, zc = z2 + zb;
    if (zc <= depth[idx]) continue;
    if (depth[idx] === -1e9) tocadas.push(idx);
    depth[idx] = zc;
    const nx1 = p.nx * cY + p.nz * sY;
    const ny2 = p.ny * cP - nz1 * sP;
    const luz = Math.max(0, nx1 * LUZ[0] + ny2 * LUZ[1] + nz2 * LUZ[2]);
    cellPt[idx] = p;
    cellB[idx] = Math.min(1, (0.45 + 0.55 * luz) * p.tono * 1.3);
  }
}

/* ---------- bucle principal ---------- */
function dibujar(ms) {
  const t = ms / 1000;
  ctx.fillStyle = '#050508';
  ctx.fillRect(0, 0, W, H);

  for (const e of estrellas) {
    ctx.globalAlpha = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * 2 + e.f));
    ctx.fillStyle = '#dfe6ff';
    ctx.fillRect(e.x * W, e.y * H, e.r, e.r);
  }
  ctx.globalAlpha = 1;

  depth.fill(-1e9);
  tocadas = [];

  // objetos flotando al fondo (z muy atrás para que el ramo siempre quede delante)
  for (const o of OBJETOS) {
    const yaw = o.spin ? t * 0.5 + o.fase : o.yaw0 + o.amp * Math.sin(t * 0.55 + o.fase);
    const pit = 0.18 + 0.08 * Math.sin(t * 0.7 + o.fase);
    const cy = H * o.fy + Math.sin(t * 0.9 + o.fase) * H * 0.018;
    proyectar(o.pts, yaw, pit, W * o.fx, cy, SO * o.esc, 0, -50);
  }
  // ramo al frente, girando
  proyectar(RAMO, t * 0.45, 0.38 + 0.05 * Math.sin(t * 0.8), W / 2, H * 0.54, S, 0.15, 0);

  ctx.font = fs + 'px "Courier New", monospace';
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  for (const idx of tocadas) {
    const p = cellPt[idx], b = cellB[idx];
    const car = RAMPA[Math.min(RAMPA.length - 1, 1 + Math.floor(b * (RAMPA.length - 1)))];
    ctx.fillStyle = `hsl(${p.h} ${p.s}% ${26 + b * 50}%)`;
    ctx.fillText(car, (idx % cols) * cw, Math.floor(idx / cols) * ch);
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `bold ${Math.round(fs * 2.4)}px "Courier New", monospace`;
  ctx.shadowColor = 'rgba(255,77,109,0.6)';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#ff4d6d';
  ctx.fillText(CONFIG.titulo, W / 2, fs * 4);
  ctx.shadowBlur = 0;

  requestAnimationFrame(dibujar);
}
requestAnimationFrame(dibujar);
