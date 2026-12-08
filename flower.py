#!/usr/bin/env python3
"""Ramo ASCII "PARA GRECIA": lirios, hortensias y sus cosas favoritas
(dinosaurio, Dr Pepper, papitas Dinamita y bandera de la F1)
que flotan al fondo.

Uso:
    python flower.py            -> genera flower.png
    python flower.py --gif      -> genera flower.gif (ramo girando)
    python flower.py --serve    -> abre la version web (index.html)
    python flower.py --para "PARA GRECIA"

Requiere:  pip install pillow
"""
import argparse
import colorsys
import http.server
import math
import os
import random
import socketserver
import threading
import webbrowser

from PIL import Image, ImageDraw, ImageFont

RAMPA = " .:-=+*#%@"
AU = 2.399963  # angulo aureo
DOSPI = math.pi * 2


# ---------- vectores ----------
def norm(v):
    l = math.sqrt(sum(a * a for a in v)) or 1.0
    return [a / l for a in v]


def cross(a, b):
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]


def comb(*terms):
    """Suma de (escalar, vector)."""
    return [sum(s * v[i] for s, v in terms) for i in range(3)]


def base(n):
    ref = [1, 0, 0] if abs(n[1]) > 0.9 else [0, 1, 0]
    u = norm(cross(ref, n))
    return u, cross(n, u)


def tri(x):
    return abs(((x % 2) + 2) % 2 - 1)


LUZ = norm([-0.4, 0.55, 0.73])


# ---------- modelo 3D ----------
def construir_ramo(seed=21):
    rnd = random.Random(seed)
    P = []  # (x, y, z, nx, ny, nz, h, s, l, tono)

    def add(p, n, c, tono):
        P.append((*p, *n, *c, tono))

    # ===== hortensia =====
    def hortensia(c, n, rad, col):
        u, v = base(n)
        cen = comb((1, c), (-rad * 0.3, n))
        NF, fr = 56, rad * 0.21
        for j in range(NF):
            cz = 1 - (j + 0.5) / NF * 1.05
            sz = math.sqrt(max(0.0, 1 - cz * cz))
            a = j * AU
            m = comb((sz * math.cos(a), u), (sz * math.sin(a), v), (cz, n))
            pc = comb((1, cen), (rad, m))
            tu, tv = base(m)
            rot = rnd.random() * math.pi / 2
            cc = (col[0] + (rnd.random() - 0.5) * 16, col[1], col[2] + (rnd.random() - 0.5) * 10)
            var = 0.75 + 0.25 * math.sin(j * 1.7)
            for q in range(4):
                aq = rot + q * math.pi / 2
                d = comb((math.cos(aq), tu), (math.sin(aq), tv))
                lat = comb((-math.sin(aq), tu), (math.cos(aq), tv))
                for k in (1, 2, 3):
                    s = fr * k / 3
                    w = fr * 0.42 * math.sin(math.pi * (k / 3) * 0.85 + 0.25)
                    bp = comb((1, pc), (s, d), (fr * 0.18 * (1 - k / 3), m))
                    nn = norm(comb((1, m), (0.6, d)))
                    tono = (0.45 + 0.55 * k / 3) * var
                    if k == 1:
                        add(bp, nn, cc, tono)
                    else:
                        add(comb((1, bp), (w, lat)), nn, cc, tono)
                        add(comb((1, bp), (-w, lat)), nn, cc, tono)
            add(pc, m, (52, 55, 62), 0.9)

    # ===== lirio =====
    def lirio(c, n, rad, tipo):
        u, v = base(n)
        rot = rnd.random() * DOSPI
        col, vena = tipo
        for i in range(6):
            ai = rot + i * DOSPI / 6
            d = comb((math.cos(ai), u), (math.sin(ai), v))
            lat = comb((-math.sin(ai), u), (math.cos(ai), v))
            for j in range(20):
                t = j / 19
                r = rad * (0.08 + 0.92 * t ** 1.1)
                hgt = rad * 0.5 * (1 - t) ** 1.6 + rad * 0.1 * t ** 3
                w = rad * 0.33 * math.sin(math.pi * t ** 0.7 * 0.95 + 0.15) * (1 if i % 2 else 0.88)
                for l in range(-3, 4):
                    ll = l / 3
                    cup = rad * 0.07 * ll * ll * min(1, t * 1.5)
                    p = comb((1, c), (r, d), (ll * w, lat), (hgt + cup, n))
                    nn = norm(comb((1, n), (0.55 * (1 - t) + 0.1, d), (-ll * 0.5, lat)))
                    en_vena = abs(ll) < 0.2
                    cc = vena if en_vena else col
                    tono = (0.3 + 0.7 * t ** 0.6) * (0.7 if en_vena else 1)
                    if col[0] < 30 and col[1] > 80 and not en_vena and 0.15 < t < 0.8 and rnd.random() < 0.06:
                        cc, tono = (8, 60, 22), 0.9
                    add(p, nn, cc, tono)
            for s8 in range(9):
                s = s8 / 8
                add(comb((1, c), (rad * (0.1 + 0.45 * s), n), (rad * 0.5 * s ** 1.5, d)), n, (90, 35, 70), 0.8)
            for _ in range(5):
                add(comb((1, c), (rad * 0.55, n), (rad * 0.5, d), ((rnd.random() - 0.5) * rad * 0.1, lat),
                         ((rnd.random() - 0.5) * rad * 0.1, n)), n, (24, 92, 45), 1)

    hort = [(215, 72, 58), (200, 65, 66), (265, 50, 62), (325, 55, 70), (240, 40, 80), (190, 60, 55)]
    lirios = [((0, 0, 93), (335, 60, 60)), ((335, 70, 70), (340, 85, 45)), ((24, 92, 56), (10, 90, 40)),
              ((50, 95, 60), (35, 95, 48)), ((300, 40, 80), (310, 60, 50))]

    FLORES = 26
    for i in range(FLORES):
        cos_t = 1 - (i + 0.5) / FLORES
        sin_t = math.sqrt(1 - cos_t ** 2)
        phi = i * AU
        c = [0.95 * sin_t * math.cos(phi), cos_t * 0.95 + 0.15, 0.95 * sin_t * math.sin(phi)]
        if rnd.random() < 0.42:
            hortensia(c, norm([c[0], c[1] + 0.55, c[2]]), 0.30 + rnd.random() * 0.06, rnd.choice(hort))
        else:
            lirio(c, norm([c[0], c[1] + 1.1, c[2]]), 0.30 + rnd.random() * 0.10, rnd.choice(lirios))

    # ===== hojas =====
    for i in range(20):
        ang = i / 20 * DOSPI + rnd.random() * 0.25
        d = [math.cos(ang), 0.22 + rnd.random() * 0.2, math.sin(ang)]
        lado = [-math.sin(ang), 0, math.cos(ang)]
        bs = 0.78 + rnd.random() * 0.1
        for j in range(40):
            t = j / 40
            w = math.sin(t * math.pi) * 0.07
            for sg in (-1, -0.5, 0, 0.5, 1):
                p = [bs * math.cos(ang) + d[0] * t * 0.5 + lado[0] * w * sg,
                     0.08 + d[1] * t * 0.35 - t * 0.12,
                     bs * math.sin(ang) + d[2] * t * 0.5 + lado[2] * w * sg]
                add(p, norm([d[0], 0.6, d[2]]), (125, 55, 36), 1 if sg == 0 else 0.55 + 0.25 * abs(math.sin(t * 20)))

    # ===== cono, mono y tallo =====
    y, ri = 0.12, 0
    while y > -1.3:
        f = (y + 1.3) / 1.42
        r = 0.06 + 0.84 * f
        cuenta = max(8, int(DOSPI * r / 0.024))
        for k in range(cuenta):
            a = k / cuenta * DOSPI + (ri % 2) * 0.03
            add([r * math.cos(a), y, r * math.sin(a)], norm([math.cos(a), 0.25, math.sin(a)]),
                (340, 30, 72), 0.3 + 0.45 * abs(math.sin(a * 8)))
        y -= 0.015
        ri += 1
    rm = 0.06 + 0.84 * ((-0.45 + 1.3) / 1.42) + 0.012
    for k in range(140):
        a = k / 140 * DOSPI
        for dy in (0, -0.016, -0.032):
            add([rm * math.cos(a), -0.45 + dy, rm * math.sin(a)], norm([math.cos(a), 0.2, math.sin(a)]), (345, 85, 55), 1)
    y = -1.3
    while y > -1.5:
        for k in range(9):
            a = k / 9 * DOSPI
            add([0.04 * math.cos(a), y, 0.04 * math.sin(a)], [math.cos(a), 0, math.sin(a)], (120, 55, 35), 0.9)
        y -= 0.02

    return P


# ---------- cosas favoritas (flotan al fondo) ----------
def construir_objetos():
    def elip(L, cen, rad, n, fn):
        n = int(round(n * 2))
        for k in range(n):
            z = 1 - 2 * (k + 0.5) / n
            s = math.sqrt(1 - z * z)
            a = k * AU
            d = [s * math.cos(a), z, s * math.sin(a)]
            p = [cen[i] + rad[i] * d[i] for i in range(3)]
            c, t = fn(d, p)
            L.append((p, norm([d[i] / rad[i] for i in range(3)]), c, t))

    def dino():
        L = []

        def verde(d, p):
            if d[1] < -0.35:
                return (70, 45, 62), 0.75
            raya = math.sin(p[0] * 34) > 0.35 and d[1] > 0.25
            return (125, 55, 40), (0.35 if raya else 0.8)

        claro = lambda d, p: ((70, 45, 62), 0.8)
        placa = lambda d, p: ((28, 85, 55), 0.95)
        elip(L, [0, 0.42, 0], [0.30, 0.20, 0.17], 460, verde)
        elip(L, [0.26, 0.58, 0], [0.15, 0.17, 0.11], 160, verde)
        elip(L, [0.42, 0.76, 0], [0.17, 0.10, 0.095], 240, verde)
        elip(L, [0.44, 0.67, 0], [0.14, 0.04, 0.07], 100, claro)
        for i in range(4):
            elip(L, [-0.28 - 0.1 * i, 0.42 - 0.02 * i, 0], [0.16 - 0.026 * i, 0.14 - 0.024 * i, 0.12 - 0.02 * i], 80 - 8 * i, verde)
        for k in range(8):
            x = -0.55 + k * 0.1
            if x > -0.28:
                yb = 0.42 + 0.20 * math.sqrt(max(0.0, 1 - (x / 0.30) ** 2))
            else:
                yb = 0.42 - 0.02 * ((-0.28 - x) / 0.1) + 0.12
            elip(L, [x, yb + 0.02, 0], [0.028, 0.05, 0.014], 30, placa)
        for sz in (-1, 1):
            elip(L, [0.02, 0.25, 0.12 * sz], [0.12, 0.16, 0.07], 160, verde)
            elip(L, [0.05, 0.10, 0.12 * sz], [0.05, 0.10, 0.05], 70, verde)
            elip(L, [0.12, 0.03, 0.12 * sz], [0.10, 0.03, 0.055], 70, verde)
            elip(L, [0.36, 0.47, 0.13 * sz], [0.07, 0.025, 0.025], 30, verde)
            for k in range(3):
                L.append(([0.19 + 0.025 * k, 0.012, 0.12 * sz + 0.03 * (k - 1)], [0, 1, 0], (0, 0, 95), 1))
            for k in range(6):
                L.append(([0.36 + 0.045 * k, 0.70, 0.062 * sz], [0, 0, sz], (0, 0, 95), 1))
            for k in range(4):
                L.append(([0.49, 0.80 + 0.006 * k, 0.085 * sz], [0, 0, sz], (48, 95, 60), 1))
        return L, (-0.05, 0.42, 0)

    def lata():
        L, R, Hh = [], 0.15, 0.62
        y = 0.0
        while y <= Hh:
            f = y / Hh
            cnt = int(DOSPI * R / 0.013)
            for k in range(cnt):
                a = k / cnt * DOSPI
                if f < 0.05 or f > 0.95:
                    c, t = (0, 0, 70), 0.9
                elif abs(f - 0.30) < 0.015 or abs(f - 0.70) < 0.015:
                    c, t = (48, 90, 60), 0.95
                elif 0.30 < f < 0.70:
                    texto = 0.42 < f < 0.58 and (math.sin(a * 14) > 0.0) != (math.sin(a * 5 + 1) > 0.6)
                    c, t = ((0, 0, 96), 1) if texto else ((355, 85, 45), 0.75)
                else:
                    c, t = (350, 70, 28), 0.45
                L.append(([R * math.cos(a), y, R * math.sin(a)], [math.cos(a), 0, math.sin(a)], c, t))
            y += 0.011
        r = 0.0
        while r <= R * 0.93:
            cnt = max(1, int(DOSPI * r / 0.013))
            for k in range(cnt):
                a = k / cnt * DOSPI
                anillo = 0.07 < r < 0.095
                L.append(([r * math.cos(a), Hh + 0.005, r * math.sin(a)], [0, 1, 0],
                          (0, 0, 45) if anillo else (0, 0, 78), 0.6 if anillo else 0.95))
            r += 0.011
        return L, (0, 0.31, 0)

    def bolsa():
        L, Wd, Hb, nu, nv = [], 0.20, 0.66, 50, 84
        for side in (-1, 1):
            for i in range(nu + 1):
                for j in range(nv + 1):
                    u, v = -1 + 2 * i / nu, j / nv
                    bulge = 0.10 * max(0.0, 1 - u * u) ** 0.55 * math.sin(math.pi * (0.08 + 0.84 * v)) ** 0.6
                    p = [u * Wd, v * Hb, side * (bulge + 0.01)]
                    n = norm([u * 0.6, (v - 0.5) * 0.25, side])
                    zig = 0.5 + 0.09 * (tri(u * 3) * 2 - 1)
                    rb = math.hypot(u * Wd, (v - 0.78) * Hb)
                    if v < 0.07 or v > 0.93:
                        c, t = (0, 0, 75), 0.5 + 0.5 * abs(math.sin(u * 24))
                    elif rb < 0.045:
                        c, t = (4, 90, 45), 0.9
                    elif rb < 0.075:
                        c, t = (0, 0, 95), 1
                    elif abs(v - zig) < 0.055:
                        c, t = (48, 96, 58), 1
                    elif v < 0.28:
                        c, t = (22, 95, 52), 0.85
                    else:
                        c, t = (4, 88, 48), 0.8
                    L.append((p, n, c, t))
        for s in range(14):
            L.append(([0.02 * math.sin(s), Hb + 0.01 + s * 0.009, 0], [0, 1, 0], (30, 15, 40), 0.7))
        for k in range(16):
            a = k / 16 * DOSPI
            r = 0.055 * (0.4 + 0.6 * (k % 2))
            for sg in (-1, 1):
                L.append(([r * math.cos(a), Hb + 0.14 + r * math.sin(a), 0], [0, 0, sg],
                          (20, 100, 55) if k % 2 else (48, 100, 60), 1))
        return L, (0, 0.38, 0)

    def bandera():
        L, FW, FH, y0, nx, ny = [], 0.6, 0.38, 0.52, 72, 44
        y = 0.0
        while y <= 0.95:
            for k in range(8):
                a = k / 8 * DOSPI
                L.append(([0.014 * math.cos(a), y, 0.014 * math.sin(a)], [math.cos(a), 0, math.sin(a)], (30, 12, 72), 0.85))
            y += 0.008
        for k in range(60):
            z = 1 - 2 * (k + 0.5) / 60
            s = math.sqrt(1 - z * z)
            a = k * AU
            L.append(([0.035 * s * math.cos(a), 0.97 + 0.035 * z, 0.035 * s * math.sin(a)],
                      [s * math.cos(a), z, s * math.sin(a)], (48, 95, 58), 1))
        for side in (-1, 1):
            for i in range(nx):
                for j in range(ny):
                    x = 0.02 + FW * i / (nx - 1)
                    yy = y0 + FH * j / (ny - 1)
                    blanco = (min(7, i // 9) + min(4, j // 9)) % 2 == 0
                    fx = x / FW
                    z = 0.05 * math.sin(x * 9) * fx
                    dz = 0.05 * (9 * math.cos(x * 9) * fx + math.sin(x * 9) / FW)
                    n = norm([-dz, 0, 1]) if side > 0 else norm([dz, 0, -1])
                    L.append(([x, yy, z + side * 0.01], n, (0, 0, 96 if blanco else 30), 1 if blanco else 0.2))
        return L, (0.3, 0.5, 0)

    # fx, fy: posicion en pantalla; esc: tamano; yaw0/amp: giro; spin: vuelta completa
    defs = [
        dict(m=dino(),    fx=0.17, fy=0.30, esc=1.25, yaw0=-0.35, amp=0.40, spin=False, fase=0.0),
        dict(m=bolsa(),   fx=0.19, fy=0.72, esc=1.3, yaw0=-0.20, amp=0.55, spin=False, fase=1.7),
        dict(m=lata(),    fx=0.83, fy=0.30, esc=1.5, yaw0=0.0,   amp=0.0,  spin=True,  fase=3.1),
        dict(m=bandera(), fx=0.81, fy=0.72, esc=1.2, yaw0=-0.30, amp=0.45, spin=False, fase=4.6),
    ]
    for d in defs:
        L, c = d.pop("m")
        d["pts"] = [((p[0] - c[0], p[1] - c[1], p[2] - c[2]), n, col, t) for p, n, col, t in L]
        d["pts"] = [(*p, *n, *col, t) for p, n, col, t in d["pts"]]
    return defs


# ---------- dibujo ----------
def cargar_fuente(tam, negrita=False):
    nombres = (["DejaVuSansMono-Bold.ttf", "consolab.ttf", "courbd.ttf"] if negrita
               else ["DejaVuSansMono.ttf", "consola.ttf", "Menlo.ttc", "cour.ttf"])
    for n in nombres:
        try:
            return ImageFont.truetype(n, tam)
        except OSError:
            pass
    return ImageFont.load_default()


def hls(h, s, l):
    r, g, b = colorsys.hls_to_rgb((h % 360) / 360, min(1, l / 100), min(1, s / 100))
    return int(r * 255), int(g * 255), int(b * 255)


def proyectar(celdas, pts, yaw, pit, cx, cy, esc, yoff, zb, cw, chh):
    cY, sY, cP, sP = math.cos(yaw), math.sin(yaw), math.cos(pit), math.sin(pit)
    for (x, y, z, nx, ny, nz, h, s, l, tono) in pts:
        nz1 = -nx * sY + nz * cY
        nz2 = ny * sP + nz1 * cP
        if nz2 < -0.05:
            continue
        x1, z1 = x * cY + z * sY, -x * sY + z * cY
        y2, z2 = y * cP - z1 * sP, y * sP + z1 * cP
        f = 1 / (1 - z2 * 0.15)
        xs, ys = cx + x1 * f * esc, cy - (y2 + yoff) * f * esc
        key = (int(xs // cw), int(ys // chh))
        zc = z2 + zb
        if key in celdas and celdas[key][0] >= zc:
            continue
        nx1 = nx * cY + nz * sY
        ny2 = ny * cP - nz1 * sP
        luz = max(0.0, nx1 * LUZ[0] + ny2 * LUZ[1] + nz2 * LUZ[2])
        celdas[key] = (zc, min(1.0, (0.45 + 0.55 * luz) * tono * 1.3), h, s)


def render(P, objs, u, para, W=1280, H=720, seed=3):
    """u = fase de la animacion en radianes (0..2pi)."""
    fs = max(6, H // 88)
    cw, chh = fs * 0.6, fs
    fuente = cargar_fuente(fs)
    img = Image.new("RGB", (W, H), (5, 5, 8))
    d = ImageDraw.Draw(img)
    rnd = random.Random(seed)

    for _ in range(150):  # estrellas
        x, y, r = rnd.random() * W, rnd.random() * H, rnd.choice((1, 1, 2))
        g = rnd.randint(110, 230)
        d.rectangle((x, y, x + r, y + r), fill=(g, g, min(255, g + 20)))

    S = min(H * 0.28, W * 0.30)
    SO = min(H * 0.28, W * 0.16)
    celdas = {}
    for o in objs:  # objetos flotando al fondo
        yaw = u + o["fase"] if o["spin"] else o["yaw0"] + o["amp"] * math.sin(u + o["fase"])
        pit = 0.18 + 0.08 * math.sin(u + o["fase"])
        cy = H * o["fy"] + math.sin(2 * u + o["fase"]) * H * 0.018
        proyectar(celdas, o["pts"], yaw, pit, W * o["fx"], cy, SO * o["esc"], 0, -50, cw, chh)
    # ramo al frente, girando
    proyectar(celdas, P, u, 0.38 + 0.05 * math.sin(2 * u), W / 2, H * 0.54, S, 0.15, 0, cw, chh)

    for (c, r), (_, b, h, s) in celdas.items():
        car = RAMPA[min(len(RAMPA) - 1, 1 + int(b * (len(RAMPA) - 1)))]
        d.text((c * cw, r * chh), car, font=fuente, fill=hls(h, s, 26 + b * 50))

    ft = cargar_fuente(int(fs * 2.4), True)
    d.text(((W - d.textlength(para, font=ft)) / 2, fs * 1.5), para, font=ft, fill=(255, 77, 109))
    return img


def servir(puerto=8000):
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    with socketserver.TCPServer(("", puerto), http.server.SimpleHTTPRequestHandler) as srv:
        url = f"http://localhost:{puerto}/index.html"
        print(f"Sirviendo en {url}  (Ctrl+C para salir)")
        threading.Timer(0.6, lambda: webbrowser.open(url)).start()
        try:
            srv.serve_forever()
        except KeyboardInterrupt:
            print("\nListo.")


def main():
    ap = argparse.ArgumentParser(description="Ramo de flores ASCII")
    ap.add_argument("--gif", action="store_true", help="genera flower.gif girando")
    ap.add_argument("--serve", action="store_true", help="abre la version web")
    ap.add_argument("--para", default="PARA GRECIA")
    a = ap.parse_args()

    if a.serve:
        servir()
        return
    P = construir_ramo()
    objs = construir_objetos()
    print(f"{len(P)} puntos del ramo + {sum(len(o['pts']) for o in objs)} de los objetos")
    if a.gif:
        cuadros = [render(P, objs, i / 36 * DOSPI, a.para, W=960, H=540) for i in range(36)]
        cuadros[0].save("flower.gif", save_all=True, append_images=cuadros[1:], duration=80, loop=0)
        print("Guardado: flower.gif")
    else:
        render(P, objs, 0.5, a.para).save("flower.png")
        print("Guardado: flower.png")


if __name__ == "__main__":
    main()
