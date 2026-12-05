#!/usr/bin/env python3
# tools/claude/make-scenes.py — v255 (Доп. 581): живые картинки как настоящие (public/assets/scenes/*.webp).
# Владелец о v254: «По поводу живых, задумка хорошая, но нужно сделать более красивее😉 А то похоже на нейрослоп, особенно
# видно по вулканам Камчатки😉». Плоские фигуры SVG (конус, зубцы снега, полосы света) выглядели шаблонно. Здесь картинки
# считаются, как в компьютерной графике: рельеф из шума (сопки с ложбинами от вершины вниз, холмы, дальние хребты),
# для каждой колонки кадра — что видно на каждой высоте (как в старых играх с рельефом, но точно, с дробными долями),
# свет солнца с тенями от гор и небом, снег по высоте и ложбинам, дымка по расстоянию (гуще у подножий), туман над
# водой, отражение в бухте — та же съёмка из-под воды (зеркальная камера) с рябью, огни посёлков на том берегу.
# Сияние и океан — так же, своими функциями ниже.
# Запуск: python3 tools/claude/make-scenes.py [корень] [имена…] [--fast] [--preview папка] → WebP в public/assets/scenes.
# --fast — маленькая картинка для подбора (600 точек, без сглаживания). Имена с номером (-1): сервис-воркер держит
# /assets/* как неизменные; новая картинка — новый номер.
import os
import sys
import time
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, gaussian_filter1d, map_coordinates

ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
PREVIEW = sys.argv[sys.argv.index("--preview") + 1] if "--preview" in sys.argv else None
if PREVIEW in ARGS:
    ARGS.remove(PREVIEW)
ROOT = ARGS[0] if ARGS and os.path.isdir(ARGS[0]) else "."
ONLY = [a for a in ARGS if not os.path.isdir(a)]
FAST = "--fast" in sys.argv
OUT = os.path.join(ROOT, "public/assets/scenes")
S = 600 if FAST else 1600      # квадрат (стоя): телефон видит середину (≈46 % ширины); лёжа и на компьютере — широкая 2:1
SS = 1 if FAST else 2          # сглаживание: считаем вдвое крупнее и усредняем


def dims(wide):
    """Размер кадра с учётом сглаживания: квадрат S × S или широкий 1,5S × 0,75S (2400 × 1200)."""
    return (int(S * 1.5) * SS, int(S * 0.75) * SS) if wide else (S * SS, S * SS)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def fade(t):
    return t * t * t * (t * (t * 6 - 15) + 10)


def lerp(a, b, t):
    return a + (b - a) * t


def hexlin(h):
    """#RRGGBB → линейный RGB (numpy)."""
    c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4).astype(np.float32)


class Perlin:
    """Шум Перлина на решётке fx × fy (периодический по u, v ∈ [0, 1)), значения около [-1, 1]."""

    def __init__(self, fx, fy, rng):
        self.fx, self.fy = int(fx), int(fy)
        a = rng.uniform(0, 2 * np.pi, (self.fy, self.fx)).astype(np.float32)
        self.gx, self.gy = np.cos(a), np.sin(a)

    def __call__(self, u, v):
        x = np.asarray(u, np.float32) * self.fx
        y = np.asarray(v, np.float32) * self.fy
        x0, y0 = np.floor(x), np.floor(y)
        tx, ty = x - x0, y - y0
        x0 = x0.astype(np.int64) % self.fx
        y0 = y0.astype(np.int64) % self.fy
        x1, y1 = (x0 + 1) % self.fx, (y0 + 1) % self.fy
        n00 = self.gx[y0, x0] * tx + self.gy[y0, x0] * ty
        n10 = self.gx[y0, x1] * (tx - 1) + self.gy[y0, x1] * ty
        n01 = self.gx[y1, x0] * tx + self.gy[y1, x0] * (ty - 1)
        n11 = self.gx[y1, x1] * (tx - 1) + self.gy[y1, x1] * (ty - 1)
        uu, vv = fade(tx), fade(ty)
        a = n00 + uu * (n10 - n00)
        b = n01 + uu * (n11 - n01)
        return ((a + vv * (b - a)) * 1.4142).astype(np.float32)


def fbm(u, v, f, octaves, rng, gain=0.5, ridged=False, fy=None):
    s, amp, norm = 0.0, 1.0, 0.0
    for o in range(octaves):
        n = Perlin(f * 2 ** o, (fy or f) * 2 ** o, rng)(u, v)
        if ridged:
            n = 1 - np.abs(n)
            n = n * n
        s = s + amp * n
        norm += amp
        amp *= gain
    return (s / norm).astype(np.float32)


def aces(x):
    a, b, c, d, e = 2.51, 0.03, 2.43, 0.59, 0.14
    return np.clip((x * (a * x + b)) / (x * (c * x + d) + e), 0, 1)


def normalize(v):
    return (v / np.linalg.norm(v, axis=-1, keepdims=True)).astype(np.float32)


def smax(a, b, k):
    """Мягкий максимум: склоны сливаются седловиной, без излома."""
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.maximum(a, b) + h * h * k * 0.25


def smin(a, b, k):
    return -smax(-a, -b, k)


class Grid:
    """Значения на сетке (км), выборка с билинейной интерполяцией."""

    def __init__(self, x0, z0, step, a):
        self.x0, self.z0, self.step, self.a = x0, z0, step, a
        self.nz, self.nx = a.shape[:2]

    def inside(self, x, z):
        return (x >= self.x0) & (z >= self.z0) & (x <= self.x0 + (self.nx - 1) * self.step) & (z <= self.z0 + (self.nz - 1) * self.step)

    def sample(self, x, z):
        fx = np.clip((x - self.x0) / self.step, 0, self.nx - 1.001).astype(np.float32)
        fz = np.clip((z - self.z0) / self.step, 0, self.nz - 1.001).astype(np.float32)
        ix, iz = fx.astype(np.int32), fz.astype(np.int32)
        tx, tz = fx - ix, fz - iz
        a = self.a
        if a.ndim == 3:
            tx, tz = tx[..., None], tz[..., None]
        v0 = a[iz, ix] * (1 - tx) + a[iz, ix + 1] * tx
        v1 = a[iz + 1, ix] * (1 - tx) + a[iz + 1, ix + 1] * tx
        return v0 * (1 - tz) + v1 * tz


class Terrain:
    def __init__(self, x0, x1, z0, z1, step, build):
        t0 = time.time()
        xs = np.arange(x0, x1 + step / 2, step, dtype=np.float32)
        zs = np.arange(z0, z1 + step / 2, step, dtype=np.float32)
        X, Z = np.meshgrid(xs, zs)
        h, extra = build(X, Z, step)
        gz, gx = np.gradient(h, step)
        n = normalize(np.stack([-gx, np.ones_like(gx), -gz], -1))
        self.H, self.N = Grid(x0, z0, step, h), Grid(x0, z0, step, n)
        self.F = {k: Grid(x0, z0, step, v) for k, v in extra.items()}
        self.hmax = float(h.max())
        print("  рельеф", h.shape, "за", round(time.time() - t0, 1), "с, вершина", round(self.hmax, 2), "км")


def render_cols(T, cam, f, hor, ncols, r0, r1, tk, mirror, chunk=96):
    """Что видно в каждой точке кадра: для каждой колонки идём от камеры вдаль, проецируем высоты рельефа и берём
    первую точку, закрывшую строку (с долей между соседними шагами — края гладкие). Ответ — глубина (inf — небо).
    mirror: камера под водой на той же глубине (вода прозрачна) — из неё видно отражение."""
    cx, cy, cz = cam
    rc = np.arange(r0, r1, dtype=np.float32) + 0.5
    out = np.full((r1 - r0, ncols), np.inf, np.float32)
    N = len(tk)
    for c0 in range(0, ncols, chunk):
        c1 = min(ncols, c0 + chunk)
        U = ((np.arange(c0, c1, dtype=np.float32) + 0.5) - ncols / 2) / f
        X = cx + U[:, None] * tk[None, :]
        Z = cz + np.broadcast_to(tk[None, :], X.shape)
        h = np.where(T.H.inside(X, Z), T.H.sample(X, Z), 0.0)
        if mirror:
            ys = np.where(h > 0, hor - f * (h + cy) / tk[None, :], np.inf).astype(np.float32)
        else:
            ys = (hor - f * (np.maximum(h, 0) - cy) / tk[None, :]).astype(np.float32)
        env = np.minimum.accumulate(ys, axis=1)
        for i in range(c1 - c0):
            k = np.searchsorted(-env[i], -rc, side="left")
            kk = np.clip(k, 1, N - 1)
            y0, y1 = ys[i, kk - 1], ys[i, kk]
            with np.errstate(invalid="ignore", divide="ignore"):
                fr = np.where(np.isfinite(y0), (y0 - rc) / np.maximum(y0 - y1, 1e-6), 1.0)
            t = tk[kk - 1] + np.clip(fr, 0, 1) * (tk[kk] - tk[kk - 1])
            t = np.where(k == 0, tk[0], t)
            out[:, c0 + i] = np.where(k < N, t, np.inf)
    return out


def shadow_grid(T, L, every=2, steps=80, k=12.0):
    """Тени от гор на сетке (1 — солнце, 0 — тень): от каждой клетки — луч к солнцу."""
    t0 = time.time()
    h = T.H.a[::every, ::every]
    st = T.H.step * every
    xs = T.H.x0 + np.arange(h.shape[1], dtype=np.float32) * st
    zs = T.H.z0 + np.arange(h.shape[0], dtype=np.float32) * st
    X, Z = np.meshgrid(xs, zs)
    Y = np.maximum(h, 0) + 0.004
    res = np.ones_like(Y)
    t = np.full_like(Y, 0.02)
    for _ in range(steps):
        qx, qy, qz = X + L[0] * t, Y + L[1] * t, Z + L[2] * t
        ins = T.H.inside(qx, qz)
        dy = qy - np.where(ins, T.H.sample(qx, qz), -9.0)
        res = np.minimum(res, np.clip(k * dy / t, 0, 1))
        t = t + np.clip(dy * 0.5, 0.012, 0.6)
    print("  тени за", round(time.time() - t0, 1), "с")
    return Grid(T.H.x0, T.H.z0, st, smooth(0, 1, res).astype(np.float32))


def downsample(img, k):
    if k == 1:
        return img
    h, w = img.shape[0] // k, img.shape[1] // k
    return img[:h * k, :w * k].reshape(h, k, w, k, -1).mean((1, 3))


def to_img(lin, grain=0.012, seed=1):
    rng = np.random.default_rng(seed)
    srgb = np.where(lin <= 0.0031308, lin * 12.92, 1.055 * np.power(np.clip(lin, 0.0031308, 1), 1 / 2.4) - 0.055)
    srgb = srgb + rng.normal(0, grain, srgb.shape[:2])[..., None]   # зерно: без полос в плавных переходах
    return Image.fromarray(np.clip(np.round(srgb * 255), 0, 255).astype(np.uint8), "RGB")


# ── Камчатка: Корякская и Авачинская сопки над Авачинской бухтой ──────────────────────────────────────────────────
# Камера — на берегу в городе (70 м над водой), смотрим на север через бухту. Корякская (3456 м) — слева, высокая и
# острая; Авачинская — правее и ближе, усечённая, с кратером и паром; Козельская — справа, маленькая; за ними — Ааг и
# Арик, по краям — дальние хребты. Расстояния между сопками сжаты (на самом деле они шире, чем кадр телефона).
CAM = (0.0, 0.07, 0.0)
F_FRAC, HOR_FRAC = 4100 / 1600, 0.55     # фокус и горизонт в долях кадра
CONES = [  # x, z, высота, радиус, профиль, зерно, ложбин по кругу, глубина ложбин, срез вершины, кратер
    (-0.8, 28.0, 3.45, 9.6, 2.0, 3, 60, 0.07, None, 0.0),      # Корякская
    (0.98, 21.5, 2.36, 7.4, 1.9, 5, 26, 0.05, 2.2, 0.4),       # Авачинская
    (2.75, 18.8, 1.5, 4.6, 1.6, 7, 26, 0.07, None, 0.0),       # Козельская
    (4.6, 31.5, 2.05, 6.2, 1.7, 11, 30, 0.06, None, 0.0),      # Ааг
    (6.6, 34.5, 2.25, 6.4, 1.8, 13, 32, 0.06, None, 0.0),      # Арик
]
CRATER = (0.98, 21.5)
RIDGES = [  # z, извилистость, высота от–до, ширина, зерно: гряды сопок перед вулканами (слоями в дымке)
    (11.3, 0.5, 0.16, 0.4, 0.8, 41), (13.5, 0.7, 0.26, 0.56, 1.0, 43), (16.0, 0.8, 0.36, 0.72, 1.2, 47), (18.7, 0.9, 0.42, 0.85, 1.4, 53),
]


def cone(X, Z, cx, cz, H, R, p, seed, n_ang, amp, top, crater):
    rng = np.random.default_rng(seed)
    dx, dz = X - cx, Z - cz
    d = np.hypot(dx, dz)
    de = np.sqrt(d * d + 0.14 ** 2) - 0.14                      # скруглённая макушка
    t = np.clip(1 - de / R, 0, 1)
    h = H * t ** p
    if top:
        h = smin(h, top + 0.0 * h, 0.22)
    ang = (np.arctan2(dz, dx) / (2 * np.pi)) % 1.0
    rad = np.clip(de / R, 0, 0.999)
    # ложбины петляют: угол чуть сдвигается шумом по месту
    w = 0.018 * Perlin(6, 6, rng)((dx / (2 * R) + 0.5) % 1, (dz / (2 * R) + 0.5) % 1)
    deep = 0.45 + 0.9 * np.abs(Perlin(9, 2, rng)(ang, rad * 0.5))           # главные ложбины глубже, мелкие — мельче
    n = (0.62 * Perlin(n_ang, 5, rng)((ang + w) % 1, rad) + 0.28 * Perlin(n_ang * 2, 9, rng)((ang + 1.7 * w) % 1, rad)
         + 0.10 * Perlin(n_ang * 4, 17, rng)(ang, rad))
    g = np.minimum(np.abs(n) * 1.6, 1.0)                         # 0 — дно ложбины (острое), 1 — гребень
    band = smooth(0.0, 0.22, t) * (1 - smooth(0.86, 0.975, t))
    slope = np.clip(H * p / R * t ** (p - 1), 0.12, 1.1)
    h = h + (g - 0.55) * amp * H * band * slope * 2.0 * deep
    if crater:
        c = np.exp(-(d / crater) ** 2)
        h = h - 0.13 * c + 0.075 * np.exp(-(d / (crater * 0.5)) ** 2)
    streak = Perlin(n_ang * 3, 7, rng)((ang + 1.3 * w) % 1, rad)        # полосы снега вдоль склона
    return h.astype(np.float32), (0.5 + (g - 0.5) * band).astype(np.float32), streak


def ridgeline(X, Z, z0, az, h0, h1, wd, seed):
    rng = np.random.default_rng(seed)
    sx = (X / 48 + 0.5) % 1
    zc = z0 + az * Perlin(6, 1, rng)(sx, 0 * sx) + 0.3 * az * Perlin(18, 1, rng)(sx, 0 * sx)
    prof = h0 + (h1 - h0) * np.clip(0.5 + 0.6 * Perlin(10, 1, rng)(sx, 0 * sx) + 0.3 * Perlin(27, 1, rng)(sx, 0 * sx), 0, 1)
    return prof * np.exp(-((Z - zc) / wd) ** 2)


def kam_build(X, Z, step):
    rng = np.random.default_rng(31)
    sx = (X / 48 + 0.5) % 1
    shore = 9.4 + 1.2 * Perlin(10, 1, rng)(sx, 0 * sx) + 0.45 * Perlin(28, 1, rng)(sx, 0 * sx)
    land = smooth(shore - 0.25, shore + 0.9, Z)
    U, V = (X / 48 + 0.5) % 1, (Z / 48) % 1
    rid = fbm(U, V, 10, 5, rng, ridged=True, fy=6)               # гребни и лощины на сопках (1 — гребень)
    det = fbm(U, V, 14, 4, rng, fy=9)
    h = 0.04 + 0.08 * (det * 0.5 + 0.5)
    for (z0, az, h0, h1, wd, seed) in RIDGES:
        h = smax(h, ridgeline(X, Z, z0, az, h0, h1, wd, seed) * (0.8 + 0.32 * rid), 0.08)
    far = fbm((X / 48 + 0.5) % 1, (Z / 60) % 1, 7, 5, rng, ridged=True, fy=2)
    h = smax(h, smooth(28, 36, Z) * (0.35 + 1.25 * far * far) * (1 - smooth(42.5, 45.5, Z)), 0.1)
    h = h * (1 - smooth(43, 45.8, Z))
    h = h * land - 0.06 * (1 - land)
    gq = (0.35 + 0.65 * rid).astype(np.float32)
    streak = det.copy()
    for (cx, cz, H, R, p, seed, n_ang, amp, top, crater) in CONES:
        ix0, ix1 = np.searchsorted(X[0], [cx - R, cx + R])
        iz0, iz1 = np.searchsorted(Z[:, 0], [cz - R, cz + R])
        if ix1 <= ix0 or iz1 <= iz0:
            continue
        sl = (slice(iz0, iz1), slice(ix0, ix1))
        hc, gc, stc = cone(X[sl], Z[sl], cx, cz, H, R, p, seed, n_ang, amp, top, crater)
        old = h[sl]
        h[sl] = smax(old, hc, 0.14)
        own = hc > old
        gq[sl] = np.where(own, gc, gq[sl])
        streak[sl] = np.where(own, stc, streak[sl])
    rock = 0.016 * fbm((X / 3) % 1, (Z / 3) % 1, 16, 3, rng, ridged=True)   # каменистая мелочь
    h = h + rock * smooth(0.25, 1.2, h)
    h = gaussian_filter(h, 0.8)                                      # без лесенки на кромках ложбин
    return h.astype(np.float32), {"gq": gaussian_filter(gq, 0.8), "streak": gaussian_filter(streak, 0.8).astype(np.float32)}


KAM = {
    False: dict(   # тёмная: синий час, первые лучи на вершинах (розовый свет), огни на том берегу
        L=(0.95, 0.04, -0.14), sun=(1.0, 0.42, 0.3), sun_k=2.8, earth=(1.5, 2.3), amb=(0.03, 0.035, 0.085), amb_k=1.0,
        sky_l=[(0.0, "#5A4064"), (0.05, "#4A3D68"), (0.18, "#2E2C58"), (0.45, "#1A1C42"), (1.0, "#0B0E28")],
        sky_r=[(0.0, "#D88A6A"), (0.06, "#B06A6E"), (0.2, "#5E4670"), (0.5, "#262650"), (1.0, "#0D1030")],
        fog=0.026, haze=0.03, fog_h=1.3, fog_l="#2C2E58", fog_r="#5A4468", mist=(0.3, "#4A4670"), water="#020409", expo=1.0, stars=True, lights=True, ripple=0.0045,
    ),
    True: dict(    # светлая: ясное утро, мягкая дымка
        L=(0.82, 0.42, -0.2), sun=(1.0, 0.95, 0.88), sun_k=1.9, earth=None, amb=(0.2, 0.27, 0.42), amb_k=1.0,
        sky_l=[(0.0, "#E6ECF4"), (0.08, "#D6E2F0"), (0.3, "#B4CBE8"), (1.0, "#86A8DA")],
        sky_r=[(0.0, "#F4EEE8"), (0.08, "#E4E6EE"), (0.3, "#BED0EA"), (1.0, "#8AAADA")],
        fog=0.016, haze=0.034, fog_h=1.0, fog_l="#B4C7E0", fog_r="#CCD3E2", mist=(0.22, "#DDE6F0"), water="#2C4A60", expo=0.95, stars=False, lights=False, ripple=0.0045,
    ),
}


def gradient_lut(stops, x):
    xs = np.array([s[0] for s in stops], np.float32)
    cs = np.stack([hexlin(s[1]) for s in stops])
    return np.stack([np.interp(x, xs, cs[:, i]) for i in range(3)], -1).astype(np.float32)


def kamchatka(light, wide=False):
    P = KAM[light]
    t0 = time.time()
    step = 0.03 if FAST else 0.015
    xr = 16 if wide else 10
    T = Terrain(-xr, xr, 0, 46, step, kam_build)
    L = normalize(np.array(P["L"], np.float32))
    SH = shadow_grid(T, L, every=1 if FAST else 2)
    Wp, Hp = dims(wide)
    # широкий кадр — чуть крупнее (на лежачем экране высота мала): сопки и отражение целиком, по бокам — продолжение
    f, hor = F_FRAC * Hp * (1.3 if wide else 1.0), (0.565 if wide else HOR_FRAC) * Hp
    cx, cy, cz = CAM
    tk = np.concatenate([np.geomspace(0.3, 6, 420), np.arange(6, 46, 0.016 if FAST else 0.008)]).astype(np.float32)
    tdir = render_cols(T, CAM, f, hor, Wp, 0, Hp, tk, False)
    m0 = max(0, int(np.floor(2 * hor - Hp)) - 8)
    m1 = int(np.ceil(hor)) + 2
    tmir = render_cols(T, CAM, f, hor, Wp, m0, m1, tk, True)
    print("  кадр за", round(time.time() - t0, 1), "с")
    e_top = hor / f                                                # tan высоты верха кадра

    def sky(u, v):
        y = np.clip(v / e_top, 0, 1.2)
        a = smooth(-0.22, 0.22, u)                                 # 0 — левый край, 1 — правый
        c = gradient_lut(P["sky_l"], y) * (1 - a[..., None]) + gradient_lut(P["sky_r"], y) * a[..., None]
        return c

    rngb = np.random.default_rng(77)
    pb1, pb2, pb3 = Perlin(64, 64, rngb), Perlin(64, 64, rngb), Perlin(32, 32, rngb)
    sun = np.array(P["sun"], np.float32) * P["sun_k"]
    amb = np.array(P["amb"], np.float32) * P["amb_k"]
    mist_k, mist_c = P["mist"][0], hexlin(P["mist"][1])

    def shade_land(X, Z, dist, u):
        Y = T.H.sample(X, Z)
        n = T.N.sample(X, Z)
        gq = T.F["gq"].sample(X, Z)                                # 0 — дно ложбины, 1 — гребень
        stv = T.F["streak"].sample(X, Z)
        nn = pb3((X / 2.3) % 1, (Z / 2.1) % 1)
        slope = n[:, 1]
        # снег: выше 2,5 км — почти сплошной (голые только острые рёбра), ниже — языки по ложбинам, к 0,9 км сходят на нет
        thr = 0.14 + 0.72 * smooth(0.6, 1.45, Y) + 0.18 * stv + 0.06 * nn
        snow = smooth(thr + 0.05, thr - 0.05, gq)
        full = smooth(1.2, 1.65, Y + 0.2 * stv)
        snow = np.maximum(snow, full * (1 - 0.55 * smooth(0.86, 0.99, gq + 0.08 * stv)))
        snow = snow * smooth(0.36, 0.56, slope)                    # с отвесных стенок снег сползает
        forest = (1 - smooth(0.5, 0.8, Y + 0.12 * nn)) * smooth(0.01, 0.05, Y) * smooth(0.55, 0.8, slope)
        rock = np.array([0.068, 0.056, 0.05], np.float32)[None, :] * (0.7 + 0.6 * gq[:, None]) * (1 + 0.25 * nn[:, None])
        tun = smooth(1.2, 0.7, Y) * (1 - forest)
        alb = rock * (1 - tun[:, None]) + np.array([0.05, 0.056, 0.034], np.float32)[None, :] * tun[:, None]
        alb = alb * (1 - forest[:, None]) + np.array([0.02, 0.032, 0.022], np.float32)[None, :] * forest[:, None]
        alb = alb * (1 - snow[:, None]) + np.array([0.8, 0.83, 0.88], np.float32)[None, :] * snow[:, None]
        sh = SH.sample(X, Z)
        lit = np.clip(n @ L, 0, 1) * sh
        if P["earth"]:
            lit = lit * smooth(P["earth"][0], P["earth"][1], Y + 0.12 * nn)
        ao = 0.55 + 0.45 * gq
        col = alb * (sun[None, :] * lit[:, None] + amb[None, :] * ((0.55 + 0.45 * n[:, 1]) * ao)[:, None])
        return fogged(col, Y, dist, u)

    def fogged(col, Y, dist, u):
        Yp = np.maximum(Y, 0.0)
        g = np.where(Yp > 0.02, (P["fog_h"] / np.maximum(Yp, 0.02)) * (1 - np.exp(-Yp / P["fog_h"])), 1.0)
        tau = dist * P["fog"] * g + dist * P["haze"] * np.exp(-Yp / 0.32)   # дымка у земли: гряды встают слоями
        fo = 1 - np.exp(-tau)
        a = smooth(-0.22, 0.22, u)[:, None]
        fc = hexlin(P["fog_l"])[None, :] * (1 - a) + hexlin(P["fog_r"])[None, :] * a
        col = col * (1 - fo[:, None]) + fc * fo[:, None]
        patch = np.clip(0.75 + 0.6 * pb3((u * 3.1 + 0.5) % 1, (dist / 9.0) % 1), 0.25, 1.2)  # туман клочьями
        mist = mist_k * smooth(0.3, 0.02, Yp) * smooth(5.0, 10.5, dist) * patch
        return col * (1 - mist[:, None]) + mist_c[None, :] * mist[:, None]

    img = np.zeros((Hp, Wp, 3), np.float32)
    cols = (np.arange(Wp, dtype=np.float32) + 0.5 - Wp / 2) / f

    # ── отражение: съёмка из-под воды ─────────────────────────────────────────────────────────────────────────────
    Mh = m1 - m0
    mimg = np.zeros((Mh, Wp, 3), np.float32)
    rr = (hor - (np.arange(m0, m1, dtype=np.float32) + 0.5)) / f
    UU, VV = np.meshgrid(cols, rr)
    hit = np.isfinite(tmir)
    if hit.any():
        tt = tmir[hit]
        mimg[hit] = shade_land(UU[hit] * tt + cx, tt + cz, tt * np.sqrt(1 + UU[hit] ** 2), UU[hit])
    mimg[~hit] = sky(UU[~hit], np.maximum(VV[~hit], 0))
    sig_v = P["ripple"] * 2 * f                                    # рябь: отражение тянется по вертикали
    mblur = np.stack([gaussian_filter1d(gaussian_filter1d(mimg[..., i], sig_v, axis=0, mode="nearest"), 0.8 * SS, axis=1)
                      for i in range(3)], -1)

    # ── прямой вид ────────────────────────────────────────────────────────────────────────────────────────────────
    rows = (hor - (np.arange(Hp, dtype=np.float32) + 0.5)) / f
    UU, VV = np.meshgrid(cols, rows)
    hit = np.isfinite(tdir)
    Xh = np.where(hit, UU * tdir + cx, 0)
    Zh = np.where(hit, tdir + cz, 0)
    hh = np.where(hit, T.H.sample(Xh, Zh), 1)
    water = hit & (hh <= 0.0005) & (VV < 0)
    land = hit & ~water
    sky_m = ~hit
    img[sky_m] = sky(UU[sky_m], VV[sky_m])
    tl = tdir[land]
    img[land] = shade_land(Xh[land], Zh[land], tl * np.sqrt(1 + UU[land] ** 2), UU[land])

    # вода: рябь (видимые волны вблизи, дальше — только размытие), отражение по Френелю
    u_w, v_w = UU[water], VV[water]
    tw = cy / np.maximum(-v_w, 1e-5)
    Xw, Zw = u_w * tw + cx, tw + cz
    rngw = np.random.default_rng(5)
    pw1, pw2 = Perlin(64, 64, rngw), Perlin(64, 64, rngw)
    foot = tw * tw / (f * cy)                                      # сколько км воды в одной точке по глубине
    vis = np.clip(1 - foot / 0.012, 0, 1)                          # волны длиной ~30–60 м видны только вблизи
    gx = (pw1((Xw / 0.42) % 1, (Zw / 0.14) % 1) + 0.5 * pw2((Xw / 0.2) % 1, (Zw / 0.07) % 1)) * 0.012 * vis
    gz = (pw2((Xw / 0.42 + 0.5) % 1, (Zw / 0.14) % 1) + 0.5 * pw1((Xw / 0.2 + 0.3) % 1, (Zw / 0.07) % 1)) * 0.012 * vis
    d = normalize(np.stack([u_w, v_w, np.ones_like(u_w)], -1))
    nw = normalize(np.stack([-gx, np.ones_like(gx), -gz], -1))
    dn = (d * nw).sum(-1, keepdims=True)
    r = d - 2 * dn * nw
    r[:, 1] = np.maximum(r[:, 1], 1e-4)
    ypos = hor - f * r[:, 1] / r[:, 2]
    xpos = Wp / 2 + f * r[:, 0] / r[:, 2]
    jj = np.clip(ypos - 0.5 - m0, 0, Mh - 1.001)
    ii = np.clip(xpos - 0.5, 0, Wp - 1.001)
    refl = np.stack([map_coordinates(mblur[..., c], [jj, ii], order=1, mode="nearest") for c in range(3)], -1)
    cos = np.clip(-dn[:, 0], 0, 1)
    F = 0.02 + 0.98 * (1 - cos) ** 5
    wc = refl * F[:, None] + hexlin(P["water"])[None, :] * (1 - F[:, None])
    img[water] = fogged(wc, np.zeros_like(tw), tw, u_w)

    # ── звёзды, огни, пар ─────────────────────────────────────────────────────────────────────────────────────────
    if P["stars"]:
        rng = np.random.default_rng(12)
        n = int(260 * Wp / Hp)
        sx_, sy_ = rng.uniform(0, Wp, n), rng.uniform(0, hor * 0.62, n)
        b = rng.uniform(0.1, 1, n) ** 3.2 * 0.55
        st = np.zeros((Hp, Wp), np.float32)
        np.add.at(st, (sy_.astype(int), sx_.astype(int)), b)
        st = gaussian_filter(st, 0.55 * SS) * (2.0 * SS * SS)
        fadev = (1 - smooth(0.25, 0.62, np.arange(Hp) / hor))[:, None]
        img += (st * fadev * sky_m)[..., None] * np.array([0.85, 0.9, 1.0], np.float32)
    if P["lights"]:
        add_lights(img, T, tdir, water, f, hor, Wp, cx, cy, sig_v)
    add_plume(img, light, f, hor, Wp, cx, cy, sun, amb)

    out = downsample(img, SS) * P["expo"]
    out = aces(out * 1.25)
    print("  Камчатка", "светлая" if light else "тёмная", "за", round(time.time() - t0, 1), "с")
    cr = (CRATER[0], 2.2, CRATER[1])
    meta = {"crater": [round((Wp / 2 + f * cr[0] / cr[2]) / Wp, 4), round((hor - f * (cr[1] - cy) / cr[2]) / Hp, 4)],
            "shore": round((hor + f * cy / 9.4) / Hp, 4)}
    return to_img(out, 0.008 if light else 0.011), meta


def add_lights(img, T, tdir, water, f, hor, Wp, cx, cy, sig_v):
    """Огни посёлков на том берегу и их дорожки в воде (дорожка — только по воде, ниже берега)."""
    rng = np.random.default_rng(23)
    groups = [(-5.4, 1.0, 6), (-2.4, 0.6, 4), (0.9, 0.8, 5), (3.6, 1.1, 7), (6.6, 0.7, 3)]
    Hp = img.shape[0]
    glow, refl = np.zeros_like(img), np.zeros_like(img)
    for gx, spread, n in groups:
        for _ in range(n):
            x = gx + rng.normal(0, spread * 0.5)
            zs = np.arange(7, 14, 0.02, dtype=np.float32)
            xs = x / 10.5 * zs
            hs = T.H.sample(xs, zs)
            k = int(np.argmax(hs > 0.006))
            if hs[k] <= 0.006:
                continue
            zl = float(zs[k]) + rng.uniform(0.04, 0.35)
            xl = x / 10.5 * zl
            yl = float(T.H.sample(np.array([xl], np.float32), np.array([zl], np.float32))[0]) + 0.006
            col, row = Wp / 2 + f * xl / zl, hor - f * (yl - cy) / zl
            ci, ri = int(col), int(row)
            if not (0 <= ci < Wp and 0 <= ri < Hp) or not np.isfinite(tdir[ri, ci]) or tdir[ri, ci] < zl - 0.5:
                continue
            warm = rng.random() < 0.8
            c = np.array([1.0, 0.6, 0.28] if warm else [0.9, 0.88, 0.82], np.float32) * rng.uniform(0.2, 0.7)
            splat(glow, col, row, 0.5 * SS, 0.5 * SS, c * 1.3)
            splat(glow, col, row, 2.0 * SS, 2.0 * SS, c * 0.035)
            rowm = hor + f * (yl + cy) / zl
            splat(refl, col, rowm + 0.7 * sig_v, 0.75 * SS, 1.0 * sig_v, c * 0.22)
    img += glow * (~water)[..., None] + refl * water[..., None]


def splat(img, x, y, sx, sy, c):
    H, W = img.shape[:2]
    x0, x1 = int(max(0, x - 4 * sx)), int(min(W, x + 4 * sx + 1))
    y0, y1 = int(max(0, y - 4 * sy)), int(min(H, y + 4 * sy + 1))
    if x1 <= x0 or y1 <= y0:
        return
    yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
    g = np.exp(-0.5 * (((xx + 0.5 - x) / sx) ** 2 + ((yy + 0.5 - y) / sy) ** 2))
    img[y0:y1, x0:x1] += g[..., None] * c[None, None, :]


def add_plume(img, light, f, hor, Wp, cx, cy, sun, amb):
    """Пар над кратером Авачинской: выходит из кратера, клубится и уходит ветром влево, наверху тает."""
    X0, Y0, Z0 = CRATER[0], 2.17, CRATER[1]
    px, py = Wp / 2 + f * X0 / Z0, hor - f * (Y0 - cy) / Z0
    s = f / Z0                                                     # точек на км у кратера
    x0, x1 = max(0, int(px - 2.0 * s)), int(px + 0.6 * s)
    y0, y1 = max(0, int(py - 1.5 * s)), int(py + 0.1 * s)
    yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
    up = (py - yy) / s                                             # км вверх от кратера
    rng = np.random.default_rng(3)
    wob = fbm((up * 0.6) % 1, 0 * up + 0.5, 4, 3, rng) * 0.08    # ось чуть виляет
    cxl = px - s * (0.05 * up + 0.95 * up * up + wob)
    wid = s * (0.17 + 0.26 * up)
    nz = fbm(((xx - px) / s / 2.0 + 0.5) % 1, ((yy - py) / s / 2.0 + 0.5) % 1, 12, 4, rng)
    core = np.exp(-((xx - cxl) / wid) ** 2)
    dens = core * np.exp(-up * 1.9) * smooth(-0.04, 0.015, up) * np.clip(0.6 + 1.0 * nz, 0.15, 1.6)
    dens = dens * smooth(1.1, 0.55, up) * smooth(px - 1.95 * s, px - 1.3 * s, xx)   # тает плавно, не упираясь в рамку
    a = 1 - np.exp(-dens * (1.0 if light else 0.5))
    hi = smooth(-0.1, 0.5, up)                                     # выше — больше света (рассвет начинается сверху)
    litc = sun * (0.3 if light else 0.24) * (0.4 + 0.6 * hi[..., None]) + amb * 0.95
    shc = amb * 1.2
    side = smooth(-1.4, 1.4, (xx - cxl) / wid)[..., None]          # правый бок — к солнцу
    c = shc * (1 - side) + litc * side
    reg = img[y0:y1, x0:x1]
    img[y0:y1, x0:x1] = reg * (1 - a[..., None]) + c * a[..., None]


# ── Сияние: северное сияние над озером, ельник на том берегу, снежные сопки ──────────────────────────────────────
# Занавес считается как настоящий: вдоль извилистой линии (местами она заворачивает назад — там складки ярче, как на
# фото) стоят лучи; у нижнего края зелёный (кислород), выше — фиолетовый, по самому краю — розоватая кайма. Лучи —
# тонкие вертикальные полосы шума. Озеро отражает всё, что выше берега, рябь чуть тянет отражение вниз.
AUR_F, AUR_HOR = 1300 / 1600, 0.62
AUR = {
    False: dict(sky=[(0.0, "#1B3157"), (0.1, "#12244A"), (0.4, "#0A1736"), (1.0, "#040A1E")], add=True, gain=1.0,
                green=(0.1, 1.0, 0.42), top=(0.5, 0.1, 0.7), pink=(1.0, 0.22, 0.42), stars=1500,
                snow="#5D7398", snow2="#3E5278", tree="#020409", shore="#8FA4C8", water="#010309", fmin=0.12, expo=1.0),
    True: dict(sky=[(0.0, "#F7DDE2"), (0.12, "#EED8E8"), (0.45, "#D3D0EE"), (1.0, "#AEBBE6")], add=False, gain=0.75,
               green=(0.36, 0.86, 0.66), top=(0.62, 0.5, 0.9), pink=(1.0, 0.62, 0.72), stars=0,
               snow="#ECEEF8", snow2="#D6D9EE", tree="#53618A", shore="#F6F7FC", water="#7E8DBA", fmin=0.4, expo=1.0),
}


def iir_up(a, lam):
    """Каждая точка светит вверх с затуханием exp(-d/lam): y[r] = a[r] + k·y[r+1] (снизу вверх). lam — число или по колонкам."""
    k = np.exp(-1.0 / np.asarray(lam, np.float32)).astype(np.float32)
    y = np.empty_like(a)
    acc = np.zeros(a.shape[1:], a.dtype)
    for r in range(a.shape[0] - 1, -1, -1):
        acc = a[r] + k * acc
        y[r] = acc
    return y


def spruce(mask, x0, base, h, w, rng):
    """Ель силуэтом (ярусы лап, острая макушка) в маску покрытия; x0, base, h, w — в точках кадра."""
    Hp, Wp = mask.shape
    r0, r1 = int(base - h) - 1, int(base) + 2
    c0, c1 = max(0, int(x0 - w) - 1), min(Wp, int(x0 + w) + 2)
    r0 = max(0, r0)
    if c1 <= c0 or r1 <= r0:
        return
    yy, xx = np.mgrid[r0:r1, c0:c1].astype(np.float32)
    t = np.clip((base - (yy + 0.5)) / h, 0, 1)                    # 0 — низ, 1 — макушка
    n_t = rng.uniform(6, 10)
    tiers = 1 - 0.34 * ((t * n_t + rng.random()) % 1) ** 0.8
    half = w * (1 - t) ** 0.92 * tiers + 0.3
    cov = np.clip(half - np.abs(xx + 0.5 - x0) + 0.5, 0, 1) * ((yy + 0.5) <= base) * ((yy + 0.5) >= base - h)
    mask[r0:r1, c0:c1] = np.maximum(mask[r0:r1, c0:c1], cov)


def aurora_emission(Wp, Hp, hor, f, rng):
    """Занавесы в пространстве: лента на высоте 100–250 км над землёй, извилистая; ближние части выше и длиннее,
    дальние — ниже, у горизонта (как на фото). Лучи — вертикальные, у каждого своя яркость и длина."""
    G = np.zeros((Hp, Wp), np.float32)
    Rr = np.zeros((Hp, Wp), np.float32)
    B = np.zeros((Hp, Wp), np.float32)                              # нижний край: от него — рассеянный свет вниз
    rows = np.arange(Hp, dtype=np.float32) + 0.5
    tt = lambda s: -2.4 + 3.65 * s                                  # главная дуга: уходит вдаль влево, вправо — над головой
    arcs = [  # x(s), z(s) в км, яркость
        (lambda s: -164 + 226 * tt(s) + 16 * np.sin(2 * np.pi * (1.6 * tt(s) + 0.1)) + 6 * np.sin(2 * np.pi * (4.3 * tt(s) + 0.4)),
         lambda s: np.maximum(580 - 360 * tt(s) + 22 * np.sin(2 * np.pi * (1.1 * tt(s) + 0.3)), 60), 1.0),
        (lambda s: -1500 + 2900 * s + 60 * np.sin(2 * np.pi * (5.0 * s + 0.6)),
         lambda s: 900 + 120 * np.sin(2 * np.pi * (1.5 * s + 0.3)), 0.45),
    ]
    for xs_, zs_, k in arcs:
        N = 6 * Wp
        sp = np.linspace(0, 1, N, dtype=np.float32)
        X, Z = xs_(sp), zs_(sp)
        u = Wp / 2 + f * X / Z
        ok = (u >= 0) & (u < Wp) & (Z > 30)
        sp, X, Z, u = sp[ok], X[ok], Z[ok], u[ok]
        w = np.clip(0.6 + 0.5 * Perlin(9, 1, rng)(sp, 0 * sp) + 0.3 * Perlin(31, 1, rng)(sp, 0 * sp), 0.05, 1.4)
        w = w * smooth(0.0, 0.1, sp) * smooth(1.0, 0.9, sp)            # концы дуги тают, без обрыва
        ray = np.clip(0.45 + 0.7 * Perlin(260, 1, rng)(sp, 0 * sp) + 0.45 * Perlin(900, 1, rng)(sp, 0 * sp)
                      + 0.3 * Perlin(2400, 1, rng)(sp, 0 * sp), 0.05, 1.6)
        top = 150 + 90 * np.clip(0.5 + 0.7 * Perlin(120, 1, rng)(sp, 0 * sp), 0, 1)   # верх лучей, км
        bot = 100 + 4 * Perlin(25, 1, rng)(sp, 0 * sp) + 1.5 * Perlin(90, 1, rng)(sp, 0 * sp)
        c = u.astype(np.int64)
        wt = (w * ray * k).astype(np.float32) / (N / Wp) * 1.5
        rb = np.clip((hor - f * bot / Z).astype(np.int64), 0, Hp - 1)
        np.add.at(B, (rb, c), wt)
        for i0 in range(0, len(sp), 2048):
            sl = slice(i0, i0 + 2048)
            alt = (hor - rows[:, None]) * Z[None, sl] / f            # высота над землёй для каждой строки, км
            a = alt - bot[None, sl]
            g = smooth(-1.0, 1.2, a) * (1 + 0.9 * np.exp(-np.maximum(a, 0) / 5)) * np.exp(-np.maximum(a, 0) / 38)
            g = g * smooth(top[None, sl] + 25, top[None, sl] - 35, alt)  # нижний край — самый яркий
            r = 0.16 * np.exp(-((alt - 230) / 70) ** 2) * smooth(-1, 8, a) + 0.5 * np.exp(-((a + 1.2) / 1.6) ** 2)
            cc = np.broadcast_to(c[None, sl], g.shape)
            rr = np.broadcast_to(np.arange(Hp)[:, None], g.shape)
            m = g > 1e-3
            np.add.at(G, (rr[m], cc[m]), (g * wt[None, sl])[m])
            m2 = r > 1e-3
            np.add.at(Rr, (rr[m2], cc[m2]), (r * wt[None, sl])[m2])
    G = gaussian_filter(G, (0.6 * SS, 1.0 * SS))
    Rr = gaussian_filter(Rr, (3 * SS, 6 * SS))
    G = 0.9 * np.tanh(G / 0.9)                                      # складки ярче, без «прожекторов»
    kd = np.float32(np.exp(-1.0 / (0.07 * Hp)))
    D = np.empty_like(B)
    acc = np.zeros(Wp, np.float32)
    for r in range(Hp):                                             # сверху вниз: свет под занавесом гаснет плавно
        acc = B[r] + kd * acc
        D[r] = acc
    D = gaussian_filter(D, (4 * SS, 30 * SS)) * 0.11
    return G, Rr, D


def aurora(light, wide=False):
    P = AUR[light]
    t0 = time.time()
    Wp, Hp = dims(wide)
    hor = AUR_HOR * Hp
    f = AUR_F * Hp
    rows = np.arange(Hp, dtype=np.float32) + 0.5
    cols = np.arange(Wp, dtype=np.float32) + 0.5
    V, U = np.meshgrid(rows / Hp, cols / Wp, indexing="ij")
    rng = np.random.default_rng(8)
    y = np.clip((hor - rows) / hor, 0, 1)
    img = np.repeat(gradient_lut(P["sky"], y)[:, None, :], Wp, axis=1)
    if P["stars"]:
        n = int(P["stars"] * Wp / Hp)
        sx_, sy_ = rng.uniform(0, Wp, n), rng.uniform(0, hor, n)
        b = rng.uniform(0.05, 1, n) ** 3.4 * 0.6
        st = np.zeros((Hp, Wp), np.float32)
        np.add.at(st, (sy_.astype(int), sx_.astype(int)), b)
        st = gaussian_filter(st, 0.5 * SS) * (2.0 * SS * SS)
        img += st[..., None] * np.array([0.9, 0.92, 1.0], np.float32)
    G, R, D = aurora_emission(Wp, Hp, hor, f, rng)
    glow_layer = (G, R)
    em = G[..., None] * np.array(P["green"], np.float32) * 0.8 + R[..., None] * np.array(P["top"], np.float32) * 1.4
    em = em + (gaussian_filter(G, 16 * SS) * 0.35 + D)[..., None] * np.array(P["green"], np.float32)
    em = em + (gaussian_filter(G, (70 * SS, 50 * SS)) * 0.5 + 0.015 * smooth(AUR_HOR - 0.25, AUR_HOR, V))[..., None] * np.array(P["green"], np.float32)
    em = em * P["gain"] * (V < AUR_HOR)[..., None]
    if P["add"]:
        img = img + em
    else:
        lum = em.max(-1)
        a = np.clip(1 - np.exp(-lum * 6.5), 0, 0.72)[..., None]
        col = em / np.maximum(lum[..., None], 1e-4)
        img = img * (1 - a) + col * 0.93 * a
    glow = float(np.clip(G[: int(hor)].mean() * 6, 0, 1))
    # сопки: дальняя гряда (в дымке) и ближняя, по ним — редкий ельник
    u = ((cols - Wp / 2) / f / 2.6 + 0.5) % 1                      # по направлению взгляда: широкий кадр — тот же пейзаж шире
    pr = Perlin(15, 1, rng), Perlin(45, 1, rng), Perlin(11, 1, rng), Perlin(32, 1, rng)
    hfar = AUR_HOR - (0.06 + 0.028 * pr[2](u, 0 * u) + 0.01 * pr[3](u, 0 * u))
    hnear = AUR_HOR - (0.036 + 0.02 * pr[0](u, 0 * u) + 0.007 * pr[1](u, 0 * u))
    snow, snow2 = hexlin(P["snow"]), hexlin(P["snow2"])
    lit = np.array(P["green"], np.float32) * glow * (0.3 if P["add"] else 0.0)
    shore_r = hor + 0.002 * Hp
    for prof, c, haze, ntree in ((hfar, snow2, 0.5, 0), (hnear, snow, 0.0, 140)):
        top = prof[None, :] * Hp
        m = smooth(top - 0.7 * SS, top + 0.7 * SS, rows[:, None]) * (rows[:, None] < shore_r)
        depth = np.clip((rows[:, None] - top) / (hor - top + 1), 0, 1)
        tone = 1.02 - 0.22 * depth + 0.04 * Perlin(40, 10, rng)(U, V) + 0.5 * gaussian_filter1d(np.gradient(prof) * Wp, 5 * SS)[None, :]
        hc = c[None, None, :] * tone[..., None] + lit * (1 - depth[..., None])
        if ntree:
            tm = np.zeros((Hp, Wp), np.float32)
            for _ in range(int(ntree * Wp / Hp)):
                x = rng.uniform(0, 1)
                ci = min(Wp - 1, int(x * Wp))
                yb = prof[ci] * Hp + rng.uniform(0.15, 1.0) ** 0.7 * (hor - prof[ci] * Hp)
                hh = rng.uniform(0.004, 0.009) * Hp
                spruce(tm, x * Wp, yb, hh, hh * 0.24, rng)
            hc = hc * (1 - tm[..., None]) + hexlin(P["tree"])[None, None, :] * 1.6 * tm[..., None]
        hc = hc * (1 - haze) + img * haze
        img = img * (1 - m[..., None]) + hc * m[..., None]
    # ельник по берегу (ближе и крупнее), поляны
    trees = np.zeros((Hp, Wp), np.float32)
    gap = Perlin(9, 1, np.random.default_rng(99))
    for x in np.sort(rng.uniform(-0.03, 1.03, int(260 * Wp / Hp))):
        if gap(np.array([((x - 0.5) * Wp / f / 2.6 + 0.5) % 1], np.float32), np.zeros(1, np.float32))[0] < -0.4:
            continue
        hh = rng.uniform(0.016, 0.042) * Hp * (1 - 0.3 * rng.random())
        spruce(trees, x * Wp, shore_r + rng.uniform(-0.4, 0.4) * SS, hh, hh * rng.uniform(0.2, 0.27), rng)
    img = img * (1 - trees[..., None]) + hexlin(P["tree"])[None, None, :] * trees[..., None]
    edge = np.exp(-0.5 * ((rows - shore_r - 0.6 * SS) / (0.8 * SS)) ** 2)[:, None] * 0.75
    img = img * (1 - edge[..., None]) + hexlin(P["shore"])[None, None, :] * edge[..., None]
    # озеро: отражение всего, что выше берега (зеркально по кромке), рябь — размытие вниз
    sr = shore_r + 1.4 * SS
    wr = rows > sr
    src = np.clip(2 * sr - rows, 0, Hp - 1).astype(int)
    up1 = np.stack([gaussian_filter1d(img[..., i], 1.2 * SS, axis=0, mode="nearest") for i in range(3)], -1)
    up2 = np.stack([gaussian_filter1d(img[..., i], 8 * SS, axis=0, mode="nearest") for i in range(3)], -1)
    kb = smooth(hor, Hp * 0.95, rows)[:, None, None]
    refl = up1[src] * (1 - kb) + up2[src] * kb
    ang = np.arctan((rows - hor) / f)
    F = np.clip(0.02 + 0.98 * (1 - np.sin(np.clip(ang, 0, 1.5))) ** 5, P["fmin"], 1)
    ripple = 1 + 0.05 * Perlin(60, 300, rng)(U, V) * smooth(hor, Hp, rows)[:, None]
    wc = refl * (F[:, None, None] * ripple[..., None]) + hexlin(P["water"])[None, None, :] * (1 - F[:, None, None])
    img = np.where(wr[:, None, None], wc, img)
    out = downsample(img, SS) * P["expo"]
    out = aces(out * 1.1) if P["add"] else np.clip(out, 0, 1)
    print("  Сияние", "светлое" if light else "тёмное", "за", round(time.time() - t0, 1), "с")
    # отдельный слой сияния с прозрачностью — для движения поверх картинки (lib/live-wall.js): лучи то ярче, то тише
    G, R = glow_layer
    em = (G[..., None] * np.array(P["green"], np.float32) * 0.8 + R[..., None] * np.array(P["top"], np.float32) * 1.4) * (V < AUR_HOR)[..., None]
    em = downsample(em, SS)
    a = np.clip(em.max(-1) * (1.6 if P["add"] else 2.6), 0, 1)
    rgb = np.clip(em / np.maximum(em.max(-1, keepdims=True), 1e-4), 0, 1) ** (1 / 2.2)
    rgba = np.concatenate([rgb, a[..., None]], -1)
    small = Image.fromarray(np.round(rgba * 255).astype(np.uint8), "RGBA").resize((rgba.shape[1] // 2, rgba.shape[0] // 2), Image.LANCZOS)
    return to_img(out, 0.008 if light else 0.012), {"shore": round(float(shore_r / Hp), 4), "_glow": small}


# ── Тихий океан: луна (в светлой — солнце) над океаном, скалы Три брата, дорожка на воде ──────────────────────────
# Камера на скале у входа в Авачинскую бухту, 30 м над водой, смотрим на восток. Волны — сумма двух десятков
# гармоник разной длины и направления; где волна мельче точки кадра, она не рисуется, а размывает блик (поэтому
# дорожка вблизи дробится на искры, а вдали сливается в полосу — как на фото). Небо, облака и скалы отражаются в воде.
OCE_F, OCE_HOR, OCE_CAM = 1700 / 1600, 0.46, 0.03
ROCKS = [(-0.2, 1.05, 0.074, 0.019), (-0.132, 1.1, 0.1, 0.023), (-0.077, 1.0, 0.06, 0.016)]   # x, z (км), высота, полуширина
OCE = {
    False: dict(sky=[(0.0, "#2A3A5C"), (0.06, "#1D2C4C"), (0.3, "#111D38"), (1.0, "#060B1C")], body=(0.113, 0.2494),
                body_r=0.006, body_c=(1.0, 0.97, 0.9), body_k=45.0, halo=(0.55, 0.6, 0.75), halo_k=0.16, stars=380,
                cloud=(0.018, 0.024, 0.04), cloud_lit=(0.5, 0.52, 0.6), water="#01040C", rock="#05080E", rim=(0.35, 0.38, 0.45),
                land="#0A1020", glit=1.0, expo=1.0),
    True: dict(sky=[(0.0, "#F2CFB6"), (0.07, "#EAD6CC"), (0.3, "#C3D4EA"), (1.0, "#82A9D9")], body=(0.113, 0.1506),
               body_r=0.008, body_c=(1.0, 0.9, 0.7), body_k=420.0, halo=(1.0, 0.62, 0.32), halo_k=1.5, stars=0,
               cloud=(0.6, 0.62, 0.72), cloud_lit=(1.0, 0.86, 0.75), water="#1E4A66", rock="#3A4660", rim=(1.0, 0.85, 0.7),
               land="#6F86A6", glit=1.0, expo=0.95),
}


def ocean(light, wide=False):
    P = OCE[light]
    t0 = time.time()
    Wp, Hp = dims(wide)
    f, hor, cy = OCE_F * Hp * (1.25 if wide else 1.0), (0.47 if wide else OCE_HOR) * Hp, OCE_CAM
    rng = np.random.default_rng(14)
    bu, bv = P["body"]                                              # луна (солнце): направление (тангенсы вправо и вверх)
    mx, my = Wp / 2 + bu * f, hor - bv * f
    mu, mv = round(mx / Wp, 4), round(my / Hp, 4)
    L = normalize(np.array([(mx - Wp / 2) / f, (hor - my) / f, 1.0], np.float32))
    cl1, cl2 = Perlin(9, 12, rng), Perlin(20, 26, rng)
    cl3 = Perlin(48, 60, rng)

    def sky_dir(u, v):
        """Цвет неба по направлению (u, v — тангенсы вправо и вверх): градиент, ореол, облака."""
        y = np.clip(v * f / hor, 0, 1)
        col = gradient_lut(P["sky"], y)
        du, dv = (u * f + Wp / 2 - mx) / Hp, (hor - v * f - my) / Hp
        dist = np.sqrt(du * du + dv * dv)
        col = col + np.array(P["halo"], np.float32)[None, :] * (P["halo_k"] * (np.exp(-dist / 0.04) * 0.55 + np.exp(-dist / 0.16) * 0.3
                                                                              + np.exp(-dist / 0.4) * (0.3 if light else 0.15)))[:, None]
        # облака: вытянутые полосы, гуще у горизонта и чуть ниже луны
        cu, cv = (u * 0.45 + 0.5) % 1, np.clip(v * OCE_F * hor / (OCE_HOR * Hp), 0, 1)
        n = 0.6 * cl1(cu, cv) + 0.3 * cl2((cu * 1.3) % 1, cv) + 0.08 * cl3(cu, cv)
        band = np.exp(-((cv - 0.07) / 0.05) ** 2) * 0.9 + np.exp(-((cv - 0.21) / 0.035) ** 2) * 0.75 + np.exp(-((cv - 0.36) / 0.03) ** 2) * 0.45
        dens = smooth(0.0, 0.55, n + 0.4 * band - 0.38) * smooth(0.0, 0.02, cv) * 0.75
        lit = np.exp(-dist / 0.12) * (1.15 - dens) + 0.25 * np.exp(-dist / 0.4)
        cc = np.array(P["cloud"], np.float32)[None, :] + np.array(P["cloud_lit"], np.float32)[None, :] * lit[:, None] * (0.55 if light else 0.4)
        return col * (1 - dens[:, None] * 0.92) + cc * dens[:, None] * 0.92, dens

    def body(u, v, r_k=1.0):
        du, dv = (u * f + Wp / 2 - mx), (hor - v * f - my)
        d = np.sqrt(du * du + dv * dv) / Hp
        return smooth(P["body_r"] * r_k + 0.0012, P["body_r"] * r_k - 0.0012, d)

    rows = np.arange(Hp, dtype=np.float32) + 0.5
    cols = np.arange(Wp, dtype=np.float32) + 0.5
    UU = np.broadcast_to(((cols - Wp / 2) / f)[None, :], (Hp, Wp))
    VV = np.broadcast_to(((hor - rows) / f)[:, None], (Hp, Wp))
    img = np.zeros((Hp, Wp, 3), np.float32)

    def scene_above(cam_y, r0, r1):
        """Небо, облака, ореол, звёзды, дальний мыс и скалы для строк [r0, r1) с камеры на высоте cam_y."""
        u = UU[r0:r1].ravel()
        v = VV[r0:r1].ravel()
        c, dens = sky_dir(u, np.maximum(v, 0))
        c = c.reshape(r1 - r0, Wp, 3)
        dens = dens.reshape(r1 - r0, Wp)
        return c, dens

    # прямой вид неба
    sky, dens = scene_above(cy, 0, int(np.ceil(hor)) + 2)
    rH = sky.shape[0]
    if P["stars"]:
        n = int(P["stars"] * Wp / Hp)
        sx_, sy_ = rng.uniform(0, Wp, n), rng.uniform(0, hor * 0.85, n)
        b = rng.uniform(0.05, 1, n) ** 3.2 * 0.5
        st = np.zeros((rH, Wp), np.float32)
        np.add.at(st, (sy_.astype(int), sx_.astype(int)), b)
        st = gaussian_filter(st, 0.5 * SS) * (2.0 * SS * SS)
        dm = np.sqrt(((cols[None, :] - mx) / Hp) ** 2 + ((rows[:rH, None] - my) / Hp) ** 2)
        st = st * (1 - smooth(0.0, 0.4, dens)) * smooth(0.0, 0.15, (hor - rows[:rH]) / hor)[:, None] * smooth(0.05, 0.25, dm)
        sky += st[..., None] * np.array([0.9, 0.92, 1.0], np.float32)
    # силуэты: дальний мыс справа и скалы; для отражения — то же с камеры под водой
    def silhouettes(cam_y, r0, r1):
        m = np.zeros((r1 - r0, Wp), np.float32)
        rim = np.zeros((r1 - r0, Wp), np.float32)
        rr = rows[r0:r1][:, None]
        # мыс: низкая гряда на 6–9 км
        u = (cols - Wp / 2) / f
        bump = 0.8 + 0.3 * Perlin(7, 1, np.random.default_rng(5))((u + 1) % 1, 0 * u) + 0.12 * Perlin(29, 1, np.random.default_rng(6))((u + 1) % 1, 0 * u)
        prof_h = np.where(u > 0.33, (0.03 + 0.2 * smooth(0.33, 0.52, u)) * bump, 0.0)
        top = hor - f * (prof_h - cam_y) / 7.0
        base = hor - f * (0 - cam_y) / 7.0
        m = np.maximum(m, smooth(top[None, :] - 0.7 * SS, top[None, :] + 0.7 * SS, rr) * (rr < base + 1) * (prof_h[None, :] > 0))
        land = m.copy()
        for (x, z, hgt, hw) in ROCKS:
            cx_ = Wp / 2 + f * x / z
            pr = np.random.default_rng(int(abs(x) * 1000) + 7)
            hh = np.linspace(0, 1, 96)

            def edge():
                e = hw * (1 - pr.uniform(0.4, 0.65) * hh ** pr.uniform(1.1, 1.9))
                for _ in range(3):                                   # уступы
                    e = e + pr.uniform(-0.2, 0.1) * hw * smooth(0, 0.02, hh - pr.uniform(0.15, 0.85))
                e = e + gaussian_filter1d(pr.normal(0, 1, 96), 1.5) * 0.06 * hw
                return np.clip(e, hw * 0.1, None)
            el, er = edge(), edge()
            lean = pr.uniform(-0.15, 0.15) * hw
            yb = hor - f * (0 - cam_y) / z
            yt = hor - f * (hgt - cam_y) / z
            t = np.clip((yb - rr) / max(yb - yt, 1), 0, 1)
            lo = cx_ + (-np.interp(t, hh, el) + lean * t) * f / z
            hi = cx_ + (np.interp(t, hh, er) + lean * t) * f / z
            xr = (cols[None, :] - cx_) / (hw * f / z)
            topf = 1 - 0.1 * np.abs(xr) + 0.05 * Perlin(9, 1, pr)(np.clip(xr / 4 + 0.5, 0, 0.999), 0 * rr) + pr.uniform(-0.04, 0.04) * xr
            cov = np.clip(cols[None, :] - lo + 0.5, 0, 1) * np.clip(hi - cols[None, :] + 0.5, 0, 1)
            cov = cov * (rr <= yb) * smooth(yb - (yb - yt) * topf - 0.8, yb - (yb - yt) * topf + 0.8, rr)
            m = np.maximum(m, cov)
            rim = np.maximum(rim, cov * np.clip(1 - (hi - cols[None, :]) / (1.6 * SS), 0, 1))
        return m, rim, land

    sm, srim, sland = silhouettes(cy, 0, rH)
    rockc = hexlin(P["rock"])[None, None, :]
    sky = sky * (1 - sm[..., None]) + (rockc + np.array(P["rim"], np.float32) * 0.05 * srim[..., None]) * sm[..., None]
    sky = sky * (1 - sland[..., None] * 0.35) + hexlin(P["land"])[None, None, :] * sland[..., None] * 0.35
    img[:rH] = sky
    # отражение: то же с камеры под водой (диск луны — отдельно, бликами)
    m0 = max(0, int(2 * hor - Hp) - 8)
    msky, _ = scene_above(-cy, m0, rH)
    mm, mrim, mland = silhouettes(-cy, m0, rH)
    msky = msky * (1 - mm[..., None]) + rockc * mm[..., None]
    msky = msky * (1 - mland[..., None] * 0.35) + hexlin(P["land"])[None, None, :] * mland[..., None] * 0.35
    msky = np.stack([gaussian_filter1d(msky[..., i], 1.0 * SS, axis=0) for i in range(3)], -1)

    # море
    wr = rows > hor + 0.5
    r_idx = np.nonzero(wr)[0]
    u = UU[r_idx].ravel()
    v = VV[r_idx].ravel()
    t = cy / np.maximum(-v, 1e-6)
    X, Z = u * t, t
    fpz = t * t / (f * cy)                                         # км воды на точку по глубине
    fpx = t / f
    d = normalize(np.stack([u, v, np.ones_like(u)], -1))
    gx = np.zeros_like(u)
    gz = np.zeros_like(u)
    var_u = np.full_like(u, 0.035 ** 2)                            # рябь мельче любой точки — всегда размывает
    Nw = 26
    lams = np.geomspace(0.0012, 0.14, Nw)                          # длины волн, км (1,2 м … 140 м)
    wind = np.radians(-90.0)                                       # волны идут к берегу (к камере)
    s_i = 0.16 * np.sqrt(2.0 / Nw)
    for i, lam in enumerate(lams):
        th = wind + rng.normal(0, 0.55)
        kx, kz = np.cos(th) * 2 * np.pi / lam, np.sin(th) * 2 * np.pi / lam
        ph = rng.uniform(0, 2 * np.pi)
        fp = np.abs(np.cos(th)) * fpx + np.abs(np.sin(th)) * fpz
        rho = np.clip(lam / (2.5 * fp) - 1, 0, 1)                  # видна ли эта волна в точке кадра
        c = np.cos(kx * X + kz * Z + ph)
        gx += rho * s_i * c * np.cos(th)
        gz += rho * s_i * c * np.sin(th)
        var_u += (1 - rho ** 2) * s_i ** 2 / 2
    nrm = normalize(np.stack([-gx, np.ones_like(gx), -gz], -1))
    dn = (d * nrm).sum(-1, keepdims=True)
    r = d - 2 * dn * nrm
    r[:, 1] = np.maximum(r[:, 1], 1e-4)
    ypos = hor - f * r[:, 1] / r[:, 2]
    xpos = Wp / 2 + f * r[:, 0] / r[:, 2]
    # размытие отражения по невидимым волнам: несколько выборок вдоль вертикали
    sig = np.sqrt(var_u) * 2 * f
    acc = np.zeros((len(u), 3), np.float32)
    for k, wk in ((-1.2, 0.2), (-0.45, 0.3), (0.45, 0.3), (1.2, 0.2)):
        jj = np.clip(ypos + k * sig - 0.5 - m0, 0, msky.shape[0] - 1.001)
        ii = np.clip(xpos - 0.5, 0, Wp - 1.001)
        acc += wk * np.stack([map_coordinates(msky[..., c], [jj, ii], order=1, mode="nearest") for c in range(3)], -1)
    cosv = np.clip(-dn[:, 0], 0, 1)
    F = 0.02 + 0.98 * (1 - cosv) ** 5
    water = hexlin(P["water"])[None, :]
    col = acc * F[:, None] + water * (1 - F[:, None])
    # дорожка: блики луны (солнца) по наклонам волн — видимым и размытым
    V_ = -d
    Hh = normalize(V_ + L[None, :])
    sx_h = Hh[:, 0] / Hh[:, 1] - nrm[:, 0] / nrm[:, 1]
    sz_h = Hh[:, 2] / Hh[:, 1] - nrm[:, 2] / nrm[:, 1]
    var = var_u + (P["body_r"] * Hp / f) ** 2
    D = np.exp(-(sx_h ** 2 + sz_h ** 2) / (2 * var)) / (2 * np.pi * var)
    glit = D * F * P["body_k"] * 1e-3 * P["glit"]
    col = col + np.array(P["body_c"], np.float32)[None, :] * glit[:, None]
    # дымка у горизонта
    fo = 1 - np.exp(-t / (9 if light else 12))
    hz, _ = sky_dir(u, np.full_like(u, 0.002))
    col = col * (1 - fo[:, None] * 0.8) + hz * fo[:, None] * 0.8
    img[r_idx] = col.reshape(len(r_idx), Wp, 3)
    # диск луны (солнца) и его свечение — в прямом виде, поверх неба и облаков (облака частично закрывают)
    dmask = body(UU[:rH].ravel(), VV[:rH].ravel()).reshape(rH, Wp)
    img[:rH] = img[:rH] * (1 - dmask[..., None] * (1 - 0.6 * dens[..., None])) + np.array(P["body_c"], np.float32) * (4.0 if light else 1.6) * dmask[..., None] * (1 - 0.6 * dens[..., None])
    out = downsample(img, SS) * P["expo"]
    out = aces(out * (1.0 if light else 1.3))
    print("  Океан", "светлый" if light else "тёмный", "за", round(time.time() - t0, 1), "с")
    return to_img(out, 0.008 if light else 0.011), {"body": [mu, mv], "horizon": round(hor / Hp, 4), "rocks": [round((Wp / 2 + f * x / z) / Wp, 4) for x, z, _, _ in ROCKS]}


SCENES = {}
for _id, _fn in (("kamchatka", kamchatka), ("aurora", aurora), ("ocean", ocean)):
    for _light in (False, True):
        for _wide in (False, True):
            SCENES[_id + ("-light-" if _light else "-dark-") + ("w1" if _wide else "1")] = (lambda fn=_fn, l=_light, w=_wide: fn(l, w))

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for name, make in SCENES.items():
        if ONLY and not any(name == o or name.startswith(o + "-") for o in ONLY):
            continue
        img, meta = make()
        glow = meta.pop("_glow", None)
        if not FAST:
            path = os.path.join(OUT, name + ".webp")
            img.save(path, "WEBP", quality=80, method=6)
            if glow is not None:
                gp = os.path.join(OUT, name.replace("aurora-", "aurora-glow-") + ".webp")
                glow.save(gp, "WEBP", quality=70, alpha_quality=60, method=6)
            print("готово:", name, os.path.getsize(path) // 1024, "КБ", meta)
        if PREVIEW:
            os.makedirs(PREVIEW, exist_ok=True)
            img.save(os.path.join(PREVIEW, name + (".fast" if FAST else "") + ".png"))
            print("превью:", name, meta)
