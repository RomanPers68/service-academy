#!/usr/bin/env python3
# tools/claude/make-materials.py — v253 (Доп. 579): фактуры «Мрамора», «Дерева» и «Бархата» (public/assets/materials/*.webp).
# Владелец о v252: «Новые элементы нужно доработать в плане визуала. Все, но в основном новые материалы». Фактуры v252
# (шум SVG, tools/claude/make-materials.mjs) выходили мутными: прожилки мрамора — короткие царапины, дерево — смазанные
# полосы, и каждая карточка показывала один и тот же кусок. Здесь фактуры считаются как в графике: периодический шум
# Перлина (плитка без швов), искажение координат шумом (прожилки текут, как в настоящем камне), годичные кольца с
# поздней и ранней древесиной, поры и волокна. Плитка без швов — значит, CSS кладёт её в одном масштабе на любую
# карточку, а соседние карточки берут разные места плитки (ui/look-skins.js, --mo).
# Запуск: python3 tools/claude/make-materials.py [корень] [--preview папка] — пишет WebP в public/assets/materials.
# Имя файла с номером (-2): сервис-воркер держит /assets/* как неизменные; новая фактура — новый номер.
import os
import sys
import numpy as np
from PIL import Image

ROOT = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith("--") else "."
PREVIEW = sys.argv[sys.argv.index("--preview") + 1] if "--preview" in sys.argv else None
OUT = os.path.join(ROOT, "public/assets/materials")


def fade(t):
    return t * t * t * (t * (t * 6 - 15) + 10)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


class Perlin:
    """Шум Перлина на торе: решётка fx × fy, период по u и v — 1 (плитка без швов)."""

    def __init__(self, fx, fy, rng):
        self.fx, self.fy = int(fx), int(fy)
        a = rng.uniform(0, 2 * np.pi, (self.fy, self.fx))
        self.gx, self.gy = np.cos(a), np.sin(a)

    def __call__(self, u, v):
        x, y = u * self.fx, v * self.fy
        x0, y0 = np.floor(x), np.floor(y)
        tx, ty = x - x0, y - y0
        x0 = x0.astype(np.int64) % self.fx
        y0 = y0.astype(np.int64) % self.fy
        x1, y1 = (x0 + 1) % self.fx, (y0 + 1) % self.fy

        def g(ix, iy, dx, dy):
            return self.gx[iy, ix] * dx + self.gy[iy, ix] * dy

        n00, n10 = g(x0, y0, tx, ty), g(x1, y0, tx - 1, ty)
        n01, n11 = g(x0, y1, tx, ty - 1), g(x1, y1, tx - 1, ty - 1)
        uu, vv = fade(tx), fade(ty)
        a = n00 + uu * (n10 - n00)
        b = n01 + uu * (n11 - n01)
        return (a + vv * (b - a)) * 1.4142


def fbm(u, v, fx, fy, octaves, rng, gain=0.5):
    s, amp, norm = 0.0, 1.0, 0.0
    for o in range(octaves):
        s = s + amp * Perlin(fx * 2 ** o, fy * 2 ** o, rng)(u, v)
        norm += amp
        amp *= gain
    return s / norm


def grid(w, h):
    u = (np.arange(w) + 0.5) / w
    v = (np.arange(h) + 0.5) / h
    return np.meshgrid(u, v)


def mix(a, b, t):
    t = t[..., None] if np.ndim(t) == 2 else t
    return a + (np.asarray(b, dtype=np.float64) - a) * t


def to_img(rgb):
    return Image.fromarray(np.clip(np.round(rgb), 0, 255).astype(np.uint8), "RGB")


# ── мрамор ──────────────────────────────────────────────────────────────────────────────────────────────────────────
# Прожилки: синус по наклонной координате, сдвинутой двумя слоями шума (текут и ветвятся), к ним сеть тонких жилок
# (гребни шума: 1 − |n|) и волосяные трещинки; основа — облачные пятна. Тёмный — чёрный камень с тёплыми белыми
# жилками (неро маркина с отливом порторо), светлый — белый с серыми и золотистыми (калакатта).
def marble(w, h, seed, dark):
    rng = np.random.default_rng(seed)
    U, V = grid(w, h)
    q1, q2 = fbm(U, V, 2, 2, 4, rng), fbm(U, V, 2, 2, 4, rng)
    Uw, Vw = U + 0.2 * q1, V + 0.2 * q2
    r1, r2 = fbm(Uw, Vw, 3, 3, 3, rng), fbm(Uw, Vw, 3, 3, 3, rng)
    Ux, Vx = U + 0.14 * r1, V + 0.14 * r2
    rough = fbm(U, V, 24, 24, 2, rng)                                         # мелкая неровность края жилы
    cloud = fbm(Ux, Vx, 2, 2, 6, rng)
    # главные жилы: линии t = целое, текут по диагонали
    t = Ux + 2 * Vx + 0.35 * fbm(Ux, Vx, 2, 2, 3, rng) + 0.012 * rough
    s = np.abs(np.sin(np.pi * t))
    width = 0.012 + 0.03 * smooth(-0.5, 0.9, fbm(U, V, 2, 2, 3, rng))
    core = np.exp(-(s / width) ** 2)
    halo = np.exp(-(s / (width * 6)) ** 2)
    alive = smooth(-0.45, 0.35, fbm(U, V, 2, 2, 3, rng))   # жила то ярче, то почти гаснет
    # вторые жилы — поперёк, тоньше
    t2 = 3 * Ux - Vx + 0.3 * fbm(Ux, Vx, 3, 3, 3, rng) + 0.01 * rough
    s2 = np.abs(np.sin(np.pi * t2))
    core2 = np.exp(-(s2 / 0.009) ** 2)
    halo2 = np.exp(-(s2 / 0.05) ** 2)
    alive2 = smooth(0.0, 0.5, fbm(U, V, 2, 2, 3, rng))
    # сеть тонких жилок и трещинки
    net = (1 - np.abs(Perlin(5, 5, rng)(Ux + 0.06 * r2, Vx))) ** 30
    net_mask = smooth(0.0, 0.6, fbm(U, V, 2, 2, 3, rng))
    hair = (1 - np.abs(Perlin(12, 12, rng)(Ux, Vx + 0.04 * q1))) ** 80
    hair_mask = smooth(0.05, 0.6, fbm(U, V, 3, 3, 3, rng))
    grain = rng.normal(0, 1, (h, w))
    if dark:
        base = mix(np.full((h, w, 3), (15.0, 15.0, 18.0)), (33, 32, 37), smooth(-0.55, 0.75, cloud))
        base = mix(base, (42, 37, 33), 0.3 * smooth(0.25, 0.95, cloud))        # тёплая дымка в светлых пятнах
        img = mix(base, (128, 112, 84), halo * 0.2 * alive)                    # золотистое свечение у жилы
        img = mix(img, (236, 228, 212), core * 0.7 * alive)
        img = mix(img, (110, 100, 82), halo2 * 0.14 * alive2)
        img = mix(img, (222, 214, 200), core2 * 0.48 * alive2)
        img = mix(img, (214, 206, 192), net * 0.3 * net_mask)
        img = mix(img, (206, 200, 190), hair * 0.2 * hair_mask)
        img = img + grain[..., None] * 1.5
    else:
        base = mix(np.full((h, w, 3), (248.0, 246.0, 242.0)), (233, 229, 222), smooth(-0.5, 0.8, cloud))
        img = mix(base, (216, 200, 166), halo * 0.32 * alive)                   # золотистая кайма
        img = mix(img, (122, 116, 108), core * 0.56 * alive)
        img = mix(img, (222, 210, 184), halo2 * 0.2 * alive2)
        img = mix(img, (150, 144, 136), core2 * 0.42 * alive2)
        img = mix(img, (160, 154, 146), net * 0.26 * net_mask)
        img = mix(img, (178, 173, 166), hair * 0.18 * hair_mask)
        img = img + grain[..., None] * 1.1
    return to_img(img)


# ── дерево ──────────────────────────────────────────────────────────────────────────────────────────────────────────
# Доска вдоль u: годичные кольца — t = v·N, изогнутое шумом (рисунок течёт и местами сходится аркой), в кольце ранняя
# древесина светлая, поздняя темнеет к границе; волокна — вытянутый шум, поры — короткие тёмные чёрточки.
# Тёмный — орех (барная стойка), светлый — светлый дуб.
def wood(w, h, seed, dark):
    rng = np.random.default_rng(seed)
    U, V = grid(w, h)
    N = 17
    bend = fbm(U, V, 1, 2, 3, rng)                                            # долгие плавные изгибы
    amp = 0.35 + 0.9 * smooth(-0.3, 0.6, fbm(U, V, 1, 1, 2, rng))             # где-то ровно, где-то волной
    wig = fbm(U, V, 2, 6, 2, rng)                                             # мелкая волна
    spread = fbm(U * 0, V, 1, 3, 3, rng)                                      # кольца то шире, то уже
    t = V * N + amp * bend + 0.12 * wig + 1.3 * spread
    k = np.floor(t).astype(np.int64) % N
    f = t - np.floor(t)
    ring_dark = rng.uniform(0.25, 1.0, N)[k]                                  # у каждого кольца своя тёмная кромка
    ring_tone = rng.uniform(-1.0, 1.0, N)[k]                                  # и свой тон
    line = smooth(0.84, 0.97, f) * (1 - smooth(0.97, 1.0, f))
    soft = smooth(0.45, 0.97, f) * (1 - smooth(0.97, 1.0, f))
    fade_line = 0.55 + 0.45 * smooth(-0.4, 0.4, fbm(U, V, 2, 3, 3, rng))      # кромка вдоль доски то ярче, то тише
    tone = smooth(-0.6, 0.6, fbm(U, V, 1, 2, 4, rng))                         # широкие полосы светлее и темнее
    fib = (0.5 * Perlin(4, 260, rng)(U, V + 0.002 * bend) + 0.3 * Perlin(8, 520, rng)(U, V) +
           0.2 * Perlin(2, 90, rng)(U, V + 0.004 * wig))
    pores = smooth(0.52, 0.86, Perlin(40, 480, rng)(U, V + 0.002 * bend)) * (0.5 + 0.5 * (1 - soft))
    if dark:
        base = mix(np.full((h, w, 3), (98.0, 66.0, 44.0)), (78, 54, 41), tone)
        img = base * (1 + 0.07 * ring_tone[..., None])
        img = mix(img, (62, 40, 27), soft * 0.14)
        img = mix(img, (40, 25, 16), line * ring_dark * fade_line * 0.8)
        img = img * (1 + 0.15 * fib[..., None])
        img = mix(img, (32, 20, 12), pores * 0.5)
    else:
        base = mix(np.full((h, w, 3), (238.0, 221.0, 192.0)), (226, 205, 172), tone)
        img = base * (1 + 0.025 * ring_tone[..., None])
        img = mix(img, (214, 186, 146), soft * 0.14)
        img = mix(img, (190, 152, 104), line * ring_dark * fade_line * 0.66)
        img = img * (1 + 0.065 * fib[..., None])
        img = mix(img, (168, 130, 88), pores * 0.32)
    return to_img(img)


# ── бархат ──────────────────────────────────────────────────────────────────────────────────────────────────────────
# Не цвет, а свет: белые и чёрные точки с прозрачностью поверх цвета акцента (CSS). Мягкие пятна смятого ворса,
# светлые складки (гребни шума) и мелкий ворс. Цвет у каждой палитры свой — его кладёт CSS под эту плитку.
def velvet(w, h, seed, dark):
    rng = np.random.default_rng(seed)
    U, V = grid(w, h)
    q1, q2 = fbm(U, V, 2, 2, 4, rng), fbm(U, V, 2, 2, 4, rng)
    Uw, Vw = U + 0.22 * q1, V + 0.22 * q2
    patches = fbm(Uw, Vw, 3, 3, 4, rng)
    creases = (1 - np.abs(Perlin(3, 3, rng)(Uw, Vw))) ** 4
    creases2 = (1 - np.abs(Perlin(6, 6, rng)(Uw + 0.1 * q2, Vw))) ** 10
    val = 0.62 * patches + 0.24 * creases ** 0.5 + 0.1 * creases2 - 0.2
    if dark:   # на тёмном ворсе свет складок виден сильнее, тень — мягче
        a = np.where(val > 0, np.clip(val * 0.5, 0, 0.24), np.clip(-val * 0.55, 0, 0.28))
    else:      # на светлом — мягко: пятна света едва заметны, тени почти нет (иначе ворс выглядит в разводах)
        a = np.where(val > 0, np.clip(val * 0.4, 0, 0.18), np.clip(-val * 0.08, 0, 0.03))
    rgb = np.where(val[..., None] > 0, 255.0, 0.0) * np.ones(3)
    rgba = np.concatenate([rgb, a[..., None] * 255], axis=2)
    return Image.fromarray(np.clip(np.round(rgba), 0, 255).astype(np.uint8), "RGBA")


TEXTURES = {
    "marble-dark-2": lambda: marble(1024, 1024, 11, True),
    "marble-light-2": lambda: marble(1024, 1024, 11, False),
    "wood-dark-2": lambda: wood(1024, 1024, 5, True),
    "wood-light-2": lambda: wood(1024, 1024, 5, False),
    "velvet-dark-2": lambda: velvet(384, 384, 3, True),
    "velvet-light-2": lambda: velvet(384, 384, 3, False),
}
QUALITY = {"marble-dark-2": 80, "marble-light-2": 84, "wood-dark-2": 76, "wood-light-2": 80, "velvet-dark-2": 70, "velvet-light-2": 70}

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    only = [a for a in sys.argv[1:] if a in TEXTURES]
    for name, make in TEXTURES.items():
        if only and name not in only:
            continue
        img = make()
        path = os.path.join(OUT, name + ".webp")
        img.save(path, "WEBP", quality=QUALITY[name], method=6, alpha_quality=60)   # прозрачность бархата — плавная, сжимается без потерь на глаз
        if PREVIEW:
            os.makedirs(PREVIEW, exist_ok=True)
            img.save(os.path.join(PREVIEW, name + ".png"))
        print("готово:", name, os.path.getsize(path) // 1024, "КБ")
