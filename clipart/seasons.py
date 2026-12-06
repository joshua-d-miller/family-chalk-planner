"""
===============================================================================
 Family Chalk Planner | Clipart | seasons.py
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-06
 Updated:   2026-12-06

 Purpose:
     The seasons' chalk doodles, a dozen each: winter (a snowman,
     snowflakes, mittens, cocoa, a sled, New Year's), spring (an umbrella,
     a rainbow, a butterfly, a kite), summer (ice cream, a beach ball, a
     sandcastle, a sailboat) and fall (a pumpkin, an acorn, a school bus, a
     pie). Each is drawn as a person would: smooth outlines (written like
     an SVG path), a slow wobble of the hand rather than a jitter, a line
     that runs a touch past where it started, gone over twice in chalk and
     softly colored in, as clipart/doodles.py's are. Written out with its
     doodles; each season's pack in clipart/packs.json shows them first.
     Drawn for the board, free for anyone to use (CC0).

     python3 clipart/doodles.py      (after changing a drawing)

 Used by:
     clipart/doodles.py
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-06   joshua    New file.
                        claude
===============================================================================
"""

import math
import random
import re

from doodles import BLUE, GREEN, ORANGE, PINK, PURPLE, RED, WHITE, YELLOW, f, smooth

BROWN, DARK, GOLD, LEMON = "#B08458", "#3A3A36", "#E8C15C", "#F5E27A"


# ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: #
# ------------------- #
# | A steady hand   | #
# ------------------- #
# A shape is written as an SVG path (M, L, C, Q, Z; absolute), or a list of
# points. It's walked in small steps and moved a little off its course by a
# slow wave (a hand drifting, the same every time: seeded by the picture's
# name), never a jitter. A closed shape's line runs a touch past where it
# began, as a pen does; its color sits exactly inside the first line.
def walk(d, step=1.5):
    """The points along an SVG path, about step apart, as (points, closed) for each part."""
    toks = re.findall(r"[MLCQZ]|-?\d*\.?\d+", d)
    parts, pts, i, cmd, at = [], [], 0, None, (0.0, 0.0)

    def take(n):
        nonlocal i
        v = [float(t) for t in toks[i:i + n]]
        i += n
        return v

    def seg(fn, length):
        k = max(2, int(length / step))
        pts.extend(fn(j / k) for j in range(1, k + 1))

    while i < len(toks):
        if toks[i] in "MLCQZ":
            cmd = toks[i]
            i += 1
        if cmd == "M":
            if len(pts) > 1:
                parts.append((pts, False))
            at = tuple(take(2))
            pts = [at]
            cmd = "L"
        elif cmd == "L":
            b = tuple(take(2))
            a = at
            seg(lambda t: (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), math.dist(a, b))
            at = b
        elif cmd == "C":
            c1, c2, b = (lambda v: ((v[0], v[1]), (v[2], v[3]), (v[4], v[5])))(take(6))
            a = at
            seg(lambda t: tuple((1 - t) ** 3 * a[q] + 3 * (1 - t) ** 2 * t * c1[q] + 3 * (1 - t) * t * t * c2[q] + t ** 3 * b[q]
                                for q in (0, 1)), math.dist(a, c1) + math.dist(c1, c2) + math.dist(c2, b))
            at = b
        elif cmd == "Q":
            c, b = (lambda v: ((v[0], v[1]), (v[2], v[3])))(take(4))
            a = at
            seg(lambda t: tuple((1 - t) ** 2 * a[q] + 2 * (1 - t) * t * c[q] + t * t * b[q] for q in (0, 1)),
                math.dist(a, c) + math.dist(c, b))
            at = b
        elif cmd == "Z":
            if math.dist(pts[-1], pts[0]) > 0.01:
                a, b = pts[-1], pts[0]
                seg(lambda t: (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), math.dist(a, b))
            pts.pop()  # (back at the start)
            parts.append((pts, True))
            pts = []
            cmd = None
    if len(pts) > 1:
        parts.append((pts, False))
    return parts


def ellipse(cx, cy, rx, ry=None, start=0.0, turn=1.0):
    """An ellipse (or an arc of one, from angle start, turn of a whole way round) as a path."""
    ry = rx if ry is None else ry
    n = max(8, int(abs(turn) * 2 * math.pi * max(rx, ry) / 1.5))
    pts = [(cx + rx * math.cos(start + turn * 2 * math.pi * k / n), cy + ry * math.sin(start + turn * 2 * math.pi * k / n))
           for k in range(n + 1)]
    return pts[:-1] if turn == 1.0 else pts


def turned(pts, cx, cy, a):
    c, s = math.cos(a), math.sin(a)
    return [(cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c) for x, y in pts]


class Hand:
    def __init__(self, name, w=100, h=100):
        self.rng = random.Random(name)
        self.w, self.h = w, h
        self.fills, self.lines = [], []

    def drift(self, pts, closed, amt):
        """Each point moved along the line's normal by a slow wave over the distance drawn."""
        p1, p2 = self.rng.uniform(0, 6.3), self.rng.uniform(0, 6.3)
        l1, l2 = self.rng.uniform(45, 70), self.rng.uniform(16, 26)
        out, s, n = [], 0.0, len(pts)
        for k, (x, y) in enumerate(pts):
            if k:
                s += math.dist(pts[k - 1], (x, y))
            a, b = pts[(k - 1) % n if closed else max(0, k - 1)], pts[(k + 1) % n if closed else min(n - 1, k + 1)]
            dx, dy = b[0] - a[0], b[1] - a[1]
            ln = math.hypot(dx, dy) or 1
            w = amt * (0.65 * math.sin(2 * math.pi * s / l1 + p1) + 0.35 * math.sin(2 * math.pi * s / l2 + p2))
            out.append((x - dy / ln * w, y + dx / ln * w))
        return out

    def path(self, pts, closed=False, keep=4.0):
        """The points thinned to about keep apart (ends kept), as smooth SVG curves."""
        thin, last = [pts[0]], pts[0]
        for q in pts[1:-1]:
            if math.dist(q, last) >= keep:
                thin.append(q)
                last = q
        thin.append(pts[-1])
        return smooth(thin, closed)

    def draw(self, shape, color=WHITE, width=3.0, fill=None, wob=0.7, past=5.0):
        parts = walk(shape) if isinstance(shape, str) else [(list(shape), False)]
        for pts, closed in parts:
            a = self.drift(pts, closed, wob)
            if fill and closed:
                self.fills.append(f'<path d="{self.path(a, True)}" fill="{fill}" opacity=".42"/>')
            run = a + a[1:max(2, int(past / 1.5))] if closed else a  # (on past the start)
            self.lines.append(f'<path d="{self.path(run)}" fill="none" stroke="{color}" stroke-width="{f(width)}" '
                              f'stroke-linecap="round" stroke-linejoin="round"/>')
            b = self.drift([(x + 0.6, y - 0.5) for x, y in pts], closed, wob * 1.2)
            b = b + b[1:max(2, int(past / 2 / 1.5))] if closed else b
            self.lines.append(f'<path d="{self.path(b)}" fill="none" stroke="{color}" stroke-width="{f(width * 0.5)}" '
                              f'stroke-linecap="round" opacity=".55"/>')

    def fill(self, shape, color, wob=0.5):
        """Only the soft color, for a shape whose outline is drawn in parts."""
        for pts, _ in walk(shape):
            self.fills.append(f'<path d="{self.path(self.drift(pts, True, wob), True)}" fill="{color}" opacity=".42"/>')

    def shape(self, pts, color=WHITE, width=3.0, fill=None, wob=0.7):
        """A closed shape from a list of points."""
        d = "M" + " L".join(f"{f(x)} {f(y)}" for x, y in pts) + " Z"
        self.draw(d, color, width, fill, wob)

    def dot(self, x, y, r, color=WHITE):
        self.lines.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="{color}"/>')

    def out(self):
        return "".join(self.fills + self.lines), self.w, self.h


def drop(x, y, s=1.0):
    """A raindrop, its point up, centered on its round bottom."""
    return (f"M{f(x)} {f(y - 7 * s)} C{f(x + 1 * s)} {f(y - 4 * s)} {f(x + 4.5 * s)} {f(y - 1 * s)} {f(x + 4.5 * s)} {f(y + 2 * s)} "
            f"C{f(x + 4.5 * s)} {f(y + 5 * s)} {f(x + 2 * s)} {f(y + 6 * s)} {f(x)} {f(y + 6 * s)} "
            f"C{f(x - 2 * s)} {f(y + 6 * s)} {f(x - 4.5 * s)} {f(y + 5 * s)} {f(x - 4.5 * s)} {f(y + 2 * s)} "
            f"C{f(x - 4.5 * s)} {f(y - 1 * s)} {f(x - 1 * s)} {f(y - 4 * s)} {f(x)} {f(y - 7 * s)} Z")


def flake(p, cx, cy, r, color=WHITE, width=2.4):
    """A snowflake: three bars, a V near each end and a smaller one nearer the middle."""
    for k in range(6):
        a = k * math.pi / 3 + math.pi / 2
        ex, ey = cx + r * math.cos(a), cy + r * math.sin(a)
        p.draw([(cx, cy), (ex, ey)], color, width, wob=0.25)
        for at, ln in ((0.62, 0.3), (0.3, 0.18)):
            mx, my = cx + at * r * math.cos(a), cy + at * r * math.sin(a)
            for s in (-0.75, 0.75):
                p.draw([(mx, my), (mx + ln * r * math.cos(a + s), my + ln * r * math.sin(a + s))], color, width * 0.8, wob=0.1)


def twinkle(p, x, y, r, color=YELLOW):
    pts = [(x + r * math.cos(t) ** 3, y + r * math.sin(t) ** 3) for t in [2 * math.pi * k / 32 for k in range(32)]]
    p.shape(pts, color, 2, color, 0.15)


def steam(p, x, y, n=3, gap=10, h=20):
    for k in range(n):
        x0 = x + (k - (n - 1) / 2) * gap
        p.draw(f"M{f(x0)} {f(y)} C{f(x0 - 5)} {f(y - h * 0.3)} {f(x0 + 5)} {f(y - h * 0.6)} {f(x0)} {f(y - h)}", WHITE, 1.8, wob=0.2)


# ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: #
# ---------- #
# | Winter | #
# ---------- #
def snowman():
    p = Hand("winter-snowman")
    p.draw("M50 50 C63 50 73 59 73 71 C73 83 63 92 50 92 C37 92 27 83 27 71 C27 59 37 50 50 50 Z",
           WHITE, 3.2, BLUE)
    p.draw("M50 24 C58 24 64 30 64 37 C64 44 58 50 50 50 C42 50 36 44 36 37 C36 30 42 24 50 24 Z", WHITE, 3, BLUE)
    p.draw("M34 24 L66 24", WHITE, 3, wob=0.3)
    p.draw("M40 24 L41 9 C47 8 53 8 59 9 L60 24 Z", WHITE, 2.4, DARK, 0.3)
    p.draw("M41 19 L59 19", RED, 3, wob=0.2)
    p.dot(45, 34, 1.9, DARK)
    p.dot(55, 34, 1.9, DARK)
    p.draw("M50 38 L62 40.5 L50 42 Z", ORANGE, 2, ORANGE, 0.1)
    for x in (44, 47.5, 51, 54.5):
        p.dot(x + (x - 50) * 0.1, 45 + abs(x - 49.5) * 0.25, 1.1, DARK)
    p.draw("M37 46 C44 52 56 52 63 46 L64 51 C56 57 44 57 36 51 Z", RED, 2.4, RED, 0.3)
    p.draw("M56 53 L59 66 L65 64 L61 52", RED, 2.2, wob=0.2)
    for y in (63, 72, 81):
        p.dot(50, y, 2, DARK)
    p.draw("M29 64 L11 52", BROWN, 2.6, wob=0.4)
    p.draw("M17 56 L13 47", BROWN, 2, wob=0.2)
    p.draw("M71 64 L89 52", BROWN, 2.6, wob=0.4)
    p.draw("M83 56 L88 48", BROWN, 2, wob=0.2)
    return p.out()


def snowflakes():
    p = Hand("winter-snowflakes")
    flake(p, 40, 56, 30, WHITE, 2.8)
    flake(p, 81, 21, 13, BLUE, 2.2)
    flake(p, 83, 80, 9, WHITE, 1.8)
    for x, y in ((12, 14), (58, 10), (93, 48), (16, 93), (66, 94)):
        p.dot(x, y, 1.7)
    return p.out()


def snowflake():
    p = Hand("winter-snowflake")
    flake(p, 50, 50, 42, BLUE, 3.2)
    p.draw(ellipse(50, 50, 6), BLUE, 2.4, BLUE, 0.2)
    return p.out()


def mitten(p, dx, color, tilt):
    m = walk("M14 72 C11 56 10 42 12 32 C14 20 22 13 31 13 C40 13 46 20 46 32 L46 44 C48 39 52 37 55 39 "
             "C58 41 57 46 55 50 L46 66 L46 72 Z")[0][0]
    m = turned([(x + dx, y) for x, y in m], 30 + dx, 80, tilt)
    p.shape(m, color, 2.8, color, 0.5)
    cuff = turned([(x + dx, y) for x, y in walk("M12 72 L48 72 C49 77 49 83 48 88 L12 88 C11 83 11 77 12 72 Z")[0][0]],
                  30 + dx, 80, tilt)
    p.shape(cuff, WHITE, 2.6, WHITE, 0.3)
    for k in range(5):
        x = 17 + dx + k * 6.5
        p.draw(turned([(x, 75), (x, 85)], 30 + dx, 80, tilt), WHITE, 1.3, wob=0.1)
    heart = turned([(x + dx, y) for x, y in walk("M29 44 C29 40 23 39 23 44 C23 48 29 52 29 54 C29 52 35 48 35 44 C35 39 29 40 29 44 Z")[0][0]],
                   30 + dx, 80, tilt)
    p.shape(heart, WHITE, 1.8, WHITE, 0.1)


def mittens():
    p = Hand("winter-mittens")
    mitten(p, -4, RED, -0.08)
    p.draw("M28 91 C30 99 70 99 72 91", WHITE, 1.6, wob=0.4)
    m = Hand("winter-mittens-2")
    mitten(m, 38, BLUE, 0.08)
    p.fills += m.fills
    p.lines += m.lines
    return p.out()


def knit_hat():
    p = Hand("winter-hat")
    p.fill("M17 68 C17 42 31 26 50 26 C69 26 83 42 83 68 Z", PURPLE, 0.4)
    p.draw("M17 68 C17 42 31 26 50 26 C69 26 83 42 83 68", PURPLE, 3, wob=0.4)
    p.draw("M22 50 L29 44 L36 50 L43 44 L50 50 L57 44 L64 50 L71 44 L78 50", PINK, 2.2, wob=0.2)
    p.draw("M12 68 L88 68 C90 74 90 82 88 88 L12 88 C10 82 10 74 12 68 Z", WHITE, 2.8, WHITE, 0.4)
    for k in range(11):
        x = 17 + k * 6.6
        p.draw(f"M{f(x)} 71 L{f(x)} 85", PURPLE, 1.6, wob=0.1)
    p.draw("M50 7 C55 7 60 11 59 16 C61 21 56 26 50 26 C44 26 39 21 41 16 C40 11 45 7 50 7 Z", WHITE, 2.6, WHITE, 0.5)
    return p.out()


def scarf():
    p = Hand("winter-scarf")
    p.draw("M16 22 C30 42 70 42 84 22 L84 34 C70 54 30 54 16 34 Z", RED, 3, RED, 0.4)
    for x0 in (30, 50, 70):
        p.draw(f"M{f(x0 - 3)} {f(40 + (abs(x0 - 50) * -0.25))} L{f(x0 + 3)} {f(48 - abs(x0 - 50) * 0.25)}", WHITE, 2.4, wob=0.1)
    p.draw("M52 44 L63 44 L66 84 L54 85 Z", RED, 2.8, RED, 0.4)
    p.draw("M62 42 L72 39 L82 77 L71 80 Z", RED, 2.8, RED, 0.4)
    for y in (58, 68):
        p.draw(f"M53 {y} L64.5 {y}", WHITE, 2.2, wob=0.1)
        p.draw(f"M{f(66 + (y - 40) * 0.26)} {f(y - 2)} L{f(76 + (y - 40) * 0.26)} {f(y - 5)}", WHITE, 2.2, wob=0.1)
    for k in range(4):
        x = 55.5 + k * 3.3
        p.draw(f"M{f(x)} 85.5 L{f(x - 0.5)} 93", RED, 1.6, wob=0.1)
        x = 72.5 + k * 2.9
        p.draw(f"M{f(x)} {f(80 - k * 0.8)} L{f(x + 1.5)} {f(87 - k * 0.8)}", RED, 1.6, wob=0.1)
    return p.out()


def cocoa():
    p = Hand("winter-cocoa")
    p.draw("M20 40 L70 40 L67 82 C66 88 62 91 56 91 L34 91 C28 91 24 88 23 82 Z", WHITE, 3, BROWN, 0.5)
    p.draw("M69 50 C86 48 86 74 67 74", WHITE, 3, wob=0.4)
    p.draw("M69 56 C78 56 78 68 68 68", WHITE, 1.8, wob=0.2)
    for x in (31, 45, 59):
        p.draw(f"M{x - 6} 41 C{x - 6} 34 {x + 6} 34 {x + 6} 41", WHITE, 2.2, wob=0.2)
    p.draw("M45 58 C45 53 37 52 37 58 C37 63 45 68 45 71 C45 68 53 63 53 58 C53 52 45 53 45 58 Z", PINK, 2, PINK, 0.15)
    steam(p, 45, 28, 3, 11, 20)
    return p.out()


def sled():
    p = Hand("winter-sled")
    p.draw("M12 52 L74 52 C77 52 78 54 78 56 L78 58 C78 60 77 61 74 61 L12 61 C9 61 8 60 8 58 L8 56 C8 54 9 52 12 52 Z",
           RED, 2.8, RED, 0.3)
    for x in (26, 41, 56):
        p.draw(f"M{x} 52.5 L{x} 60.5", WHITE, 1.4, wob=0.05)
    for x in (20, 62):
        p.draw(f"M{x} 61 L{x} 72", BROWN, 2.6, wob=0.1)
    p.draw("M6 72 L80 72 C88 72 92 66 91 60 C90 55 85 54 83 58", BROWN, 3, wob=0.3)
    p.draw("M83 54 C88 40 80 30 70 36", WHITE, 1.6, wob=0.3)
    for x, y in ((18, 24), (40, 14), (60, 28), (88, 18), (30, 88), (64, 90)):
        p.dot(x, y, 1.7)
    p.draw("M4 84 C30 80 60 86 96 81", WHITE, 2, wob=0.5)
    return p.out()


def icicles():
    p = Hand("winter-icicles", 240, 70)
    xs = [(14, 30, 6), (34, 48, 7), (52, 22, 5), (70, 48, 7), (90, 36, 6), (108, 26, 5), (126, 50, 7), (146, 32, 6),
          (164, 44, 6), (182, 24, 5), (200, 46, 7), (220, 34, 6)]
    for x, h, w in xs:
        p.draw(f"M{x - w} 13 C{x - w} {13 + h * 0.45} {x - 1} {13 + h * 0.8} {x} {13 + h} "
               f"C{x + 1} {13 + h * 0.8} {x + w} {13 + h * 0.45} {x + w} 13 Z", BLUE, 2.2, BLUE, 0.25)
        p.draw(f"M{x - w * 0.4} 17 L{x - w * 0.25} {13 + h * 0.55}", WHITE, 1.2, wob=0.05)
    p.draw("M5 13 C20 6 30 15 50 10 C70 5 84 15 104 10 C124 5 138 15 158 10 C178 5 192 15 212 10 C224 7 230 11 235 12 "
           "L235 15 L5 15 Z", WHITE, 3, WHITE, 0.4)
    p.dot(70, 66, 2, BLUE)
    p.dot(200, 64, 1.8, BLUE)
    return p.out()


def pine():
    p = Hand("winter-pine")
    p.draw("M50 7 L63 28 L57 28 L72 50 L64 50 L83 76 L17 76 L36 50 L28 50 L43 28 L37 28 Z", GREEN, 3, GREEN, 0.4)
    p.fill("M45 76 L45 90 L55 90 L55 76 Z", BROWN, 0.2)
    p.draw("M45 76 L45 90 L55 90 L55 76", BROWN, 2.6, wob=0.2)
    p.draw("M42 23 C46 26 54 26 58 23 L56 20 L50 9 L44 20 Z", WHITE, 2.2, WHITE, 0.2)
    p.draw("M38 30 C42 34 48 32 50 30 C52 33 58 34 62 30", WHITE, 2.4, wob=0.2)
    p.draw("M30 52 C36 56 42 54 46 51 C50 55 58 55 62 51 C66 55 70 54 71 52", WHITE, 2.4, wob=0.2)
    p.draw("M20 76 C28 72 34 76 40 73 C46 77 54 77 60 73 C66 76 74 72 81 76", WHITE, 2.6, wob=0.2)
    for x, y in ((14, 22), (86, 16), (90, 56), (9, 58), (24, 92), (78, 93)):
        p.dot(x, y, 1.7)
    return p.out()


def party_hat():
    p = Hand("winter-party-hat")
    p.draw("M50 16 L76 84 C60 90 40 90 24 84 Z", YELLOW, 3, YELLOW, 0.4)
    # stripes across, from side to side of the cone
    for y0, y1 in ((40, 34), (58, 52), (75, 69)):
        x0 = 50 - (y0 - 16) / 68 * 26
        x1 = 50 + (y1 - 16) / 68 * 26
        p.draw(f"M{f(x0 + 1.5)} {y0} L{f(x1 - 1.5)} {y1}", PINK, 2.6, wob=0.15)
    p.draw("M24 84 C27 92 33 92 36 87 C39 93 45 93 50 88 C55 93 61 93 64 87 C67 92 73 92 76 84", BLUE, 2.4, wob=0.2)
    p.draw("M50 4 C54 4 57 7 56 10 C57 14 53 17 50 16 C47 17 43 14 44 10 C43 7 46 4 50 4 Z", PINK, 2.4, PINK, 0.3)
    for x, y, a, c in ((14, 30, 0.6, PINK), (86, 26, -0.4, BLUE), (88, 62, 0.9, GREEN), (12, 64, -0.7, YELLOW), (90, 92, 0.2, PINK)):
        p.draw([(x - 3 * math.cos(a), y - 3 * math.sin(a)), (x + 3 * math.cos(a), y + 3 * math.sin(a))], c, 2.4, wob=0.05)
    return p.out()


def burst(p, cx, cy, r, color, n=10):
    for k in range(n):
        a = 2 * math.pi * k / n + 0.2
        p.draw([(cx + 0.35 * r * math.cos(a), cy + 0.35 * r * math.sin(a)), (cx + 0.88 * r * math.cos(a), cy + 0.88 * r * math.sin(a))],
               color, 2.2, wob=0.15)
        p.dot(cx + 1.05 * r * math.cos(a), cy + 1.05 * r * math.sin(a), 1.7, color)


def fireworks():
    p = Hand("winter-fireworks")
    burst(p, 36, 38, 27, PINK, 12)
    burst(p, 76, 26, 16, YELLOW, 10)
    burst(p, 74, 72, 14, BLUE, 9)
    p.draw("M36 66 C35 76 37 86 34 96", WHITE, 1.6, wob=0.3)
    for x, y in ((14, 84), (56, 92), (92, 48)):
        p.dot(x, y, 1.4)
    return p.out()


def midnight():
    p = Hand("winter-midnight")
    p.draw(ellipse(50, 55, 37), WHITE, 3.2, PURPLE, 0.6)
    p.draw(ellipse(50, 55, 32), WHITE, 1.4, wob=0.3)
    for k in range(12):
        a = k * math.pi / 6
        r0 = 25 if k % 3 == 0 else 27.5
        p.draw([(50 + r0 * math.cos(a), 55 + r0 * math.sin(a)), (50 + 30 * math.cos(a), 55 + 30 * math.sin(a))], WHITE, 2, wob=0.05)
    p.draw("M50 55 L50 33", YELLOW, 3.2, wob=0.1)
    p.draw("M50 55 L51 39", WHITE, 3.6, wob=0.1)
    p.dot(50, 55, 3, YELLOW)
    twinkle(p, 87, 13, 9)
    for x, y in ((12, 14), (22, 6), (92, 34)):
        p.dot(x, y, 1.6)
    return p.out()


# ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: #
# ---------- #
# | Spring | #
# ---------- #
CLOUD = ("M24 58 C12 58 10 42 22 39 C22 26 38 20 47 29 C53 17 74 18 77 33 C89 33 93 48 84 55 C82 57 80 58 77 58 Z")


def rain_cloud():
    p = Hand("spring-rain-cloud")
    p.draw(CLOUD, WHITE, 3, BLUE, 0.4)
    p.draw("M30 40 C32 34 38 31 43 33", WHITE, 1.6, wob=0.1)
    for x, y in ((30, 72), (50, 78), (70, 72), (40, 91), (61, 92)):
        p.draw(drop(x, y), BLUE, 2.2, BLUE, 0.1)
    return p.out()


def umbrella():
    p = Hand("spring-umbrella")
    p.draw("M8 52 C10 26 28 12 50 12 C72 12 90 26 92 52 C86 46 77 46 71 52 C65 46 56 46 50 52 C44 46 35 46 29 52 "
           "C23 46 14 46 8 52 Z", PINK, 3, PINK, 0.4)
    p.draw("M50 12 C38 22 31 36 29 51", PINK, 1.8, wob=0.15)
    p.draw("M50 12 C62 22 69 36 71 51", PINK, 1.8, wob=0.15)
    p.draw("M50 12 L50 5", WHITE, 2.6, wob=0.05)
    p.draw("M50 50 L50 84 C50 93 39 93 39 85", WHITE, 3, wob=0.25)
    for x, y in ((14, 70), (84, 66), (24, 88), (78, 88)):
        p.draw(drop(x, y, 0.8), BLUE, 1.8, BLUE, 0.05)
    return p.out()


def little_cloud(p, cx, cy, s):
    p.draw(f"M{f(cx - 12 * s)} {f(cy + 4 * s)} C{f(cx - 17 * s)} {f(cy + 3 * s)} {f(cx - 16 * s)} {f(cy - 5 * s)} {f(cx - 9 * s)} {f(cy - 4 * s)} "
           f"C{f(cx - 8 * s)} {f(cy - 11 * s)} {f(cx + 3 * s)} {f(cy - 12 * s)} {f(cx + 5 * s)} {f(cy - 5 * s)} "
           f"C{f(cx + 13 * s)} {f(cy - 7 * s)} {f(cx + 17 * s)} {f(cy + 3 * s)} {f(cx + 11 * s)} {f(cy + 4 * s)} Z",
           WHITE, 2.6, WHITE, 0.25)


def rainbow():
    p = Hand("spring-rainbow")
    for k, c in enumerate((RED, ORANGE, YELLOW, GREEN, BLUE, PURPLE)):
        r = 40 - 4.6 * k
        p.draw(ellipse(50, 74, r, r, math.pi, 0.5), c, 4.2, wob=0.25)
    little_cloud(p, 17, 76, 0.95)
    little_cloud(p, 83, 76, 0.95)
    return p.out()


def butterfly():
    p = Hand("spring-butterfly")
    for s in (-1, 1):
        def x(v):
            return f(50 + s * v)
        p.draw(f"M{x(3)} 44 C{x(10)} 26 {x(22)} 12 {x(34)} 12 C{x(46)} 12 {x(46)} 28 {x(40)} 38 C{x(34)} 46 {x(16)} 50 {x(3)} 48 Z",
               PURPLE, 2.8, PURPLE, 0.35)
        p.draw(f"M{x(3)} 52 C{x(16)} 52 {x(32)} 56 {x(34)} 68 C{x(36)} 80 {x(22)} 86 {x(14)} 80 C{x(8)} 74 {x(5)} 62 {x(3)} 54 Z",
               PINK, 2.6, PINK, 0.35)
        p.draw(ellipse(50 + s * 30, 26, 4.5), YELLOW, 2, YELLOW, 0.1)
        p.dot(50 + s * 19, 68, 2.6, WHITE)
        p.draw(f"M{x(1.5)} 34 C{x(4)} 24 {x(10)} 18 {x(14)} 16", WHITE, 1.6, wob=0.1)
        p.draw(ellipse(50 + s * 15, 15, 1.8), WHITE, 1.6, WHITE, 0)
    p.draw("M50 32 C53 32 53 36 53 42 L52.5 70 C52.5 74 47.5 74 47.5 70 L47 42 C47 36 47 32 50 32 Z", DARK, 2.4, DARK, 0.1)
    return p.out()


def bird():
    p = Hand("spring-bird")
    p.draw("M20 52 C18 38 30 28 44 31 C55 33 60 44 70 46 L89 38 C86 46 84 52 80 56 C74 66 58 72 42 70 C28 68 21 62 20 52 Z",
           BLUE, 3, BLUE, 0.4)
    p.draw("M36 52 C42 44 56 45 62 53 C56 60 44 61 36 52 Z", WHITE, 2.2, WHITE, 0.2)
    p.draw("M44 52 C48 50 53 51 56 54", BLUE, 1.4, wob=0.05)
    p.draw("M21 41 L9 45 L21 49", ORANGE, 2.4, wob=0.05)
    p.fill("M21 41 L9 45 L21 49 Z", ORANGE, 0.05)
    p.dot(29, 40, 2.4, DARK)
    p.draw("M40 70 L38 84 M38 84 L34 86 M38 84 L41 87", ORANGE, 2, wob=0.05)
    p.draw("M52 70 L52 84 M52 84 L48 86 M52 84 L55 87", ORANGE, 2, wob=0.05)
    p.draw("M6 86 C30 83 62 87 94 84", BROWN, 3.2, wob=0.4)
    p.draw("M80 85 C84 78 90 76 94 77 C92 82 86 86 80 85 Z", GREEN, 2, GREEN, 0.1)
    return p.out()


def nest():
    p = Hand("spring-nest")
    for cx, c, h in ((32, BLUE, 10), (50, WHITE, 12), (68, BLUE, 10)):
        top = 58 - 2 * h
        p.draw(f"M{cx - 9} 58 C{cx - 10} {top + 10} {cx - 5} {top} {cx} {top} C{cx + 5} {top} {cx + 10} {top + 10} {cx + 9} 58",
               c, 2.4, wob=0.15)
        p.fill(f"M{cx - 9} 58 C{cx - 10} {top + 10} {cx - 5} {top} {cx} {top} C{cx + 5} {top} {cx + 10} {top + 10} {cx + 9} 58 Z",
               c, 0.1)
    p.draw("M8 56 C10 84 90 84 92 56 C78 63 22 63 8 56 Z", BROWN, 3, BROWN, 0.5)
    for y, a in ((66, 1), (72, -1), (77, 1)):
        p.draw(f"M{16 + (y - 66)} {y} C35 {y + 4 * a} 65 {y - 4 * a} {84 - (y - 66)} {y}", GOLD, 1.5, wob=0.6)
    p.draw("M8 58 L4 53 M92 58 L96 52", BROWN, 1.8, wob=0.2)
    return p.out()


def sprout():
    p = Hand("spring-sprout")
    p.draw("M50 60 C50 50 48 42 50 34", GREEN, 3, wob=0.2)
    p.draw("M50 44 C40 32 24 32 19 38 C26 48 42 50 50 44 Z", GREEN, 2.6, GREEN, 0.2)
    p.draw("M48 44 C40 40 32 38 25 38", GREEN, 1.3, wob=0.05)
    p.draw("M50 34 C57 19 74 14 82 19 C77 31 61 38 50 34 Z", GREEN, 2.6, GREEN, 0.2)
    p.draw("M52 33 C60 26 70 22 78 20", GREEN, 1.3, wob=0.05)
    p.draw("M24 68 L76 68 L70 93 L30 93 Z", ORANGE, 3, ORANGE, 0.3)
    p.draw("M19 59 L81 59 C82 62 82 65 81 68 L19 68 C18 65 18 62 19 59 Z", ORANGE, 2.8, ORANGE, 0.3)
    return p.out()


EGG = "M50 8 C66 8 80 38 80 60 C80 80 67 93 50 93 C33 93 20 80 20 60 C20 38 34 8 50 8 Z"


def egg():
    p = Hand("spring-egg")
    p.draw(EGG, PINK, 3, PINK, 0.4)
    p.draw("M25 42 L31 36 L37 42 L43 36 L50 42 L57 36 L63 42 L69 36 L75 42", YELLOW, 2.6, wob=0.1)
    p.draw("M22 58 C34 53 46 63 58 58 C66 55 72 56 78 58", BLUE, 2.6, wob=0.2)
    for x in (32, 44, 56, 68):
        p.dot(x, 74, 2.6, PURPLE)
    p.draw("M36 18 C33 22 31 26 30 30", WHITE, 2, wob=0.05)
    return p.out()


def kite():
    p = Hand("spring-kite")
    p.draw("M58 6 C66 14 74 22 82 30 C74 42 66 54 58 66 C50 54 42 42 34 30 C42 22 50 14 58 6 Z", YELLOW, 3, YELLOW, 0.3)
    p.fill("M58 6 L82 30 L58 30 Z", ORANGE, 0.1)
    p.fill("M58 30 L34 30 L58 66 Z", ORANGE, 0.1)
    p.draw("M58 7 L58 65", WHITE, 1.6, wob=0.1)
    p.draw("M35 30 L81 30", WHITE, 1.6, wob=0.1)
    p.draw("M58 66 C50 72 58 78 50 84 C44 88 46 94 38 97", WHITE, 1.6, wob=0.2)
    for x, y, c in ((54, 75, PINK), (48, 86, BLUE)):
        p.draw(f"M{x} {y} L{x - 6} {y - 4} L{x - 6} {y + 4} Z", c, 2, c, 0.05)
        p.draw(f"M{x} {y} L{x + 6} {y - 4} L{x + 6} {y + 4} Z", c, 2, c, 0.05)
    p.draw("M10 20 C16 18 20 22 26 20 M6 34 C12 32 16 36 22 34", WHITE, 1.4, wob=0.1)
    return p.out()


def watering_can():
    p = Hand("spring-watering-can")
    p.draw("M28 42 L70 42 L72 86 C72 89 70 91 67 91 L31 91 C28 91 26 89 26 86 Z", BLUE, 3, BLUE, 0.4)
    p.draw("M71 82 L84 48 L91 51 L71 66", BLUE, 2.8, wob=0.2)
    p.fill("M71 82 L84 48 L91 51 L71 66 Z", BLUE, 0.1)
    p.draw("M84 42 C88 38 95 42 94 48 L86 46 Z", BLUE, 2.4, BLUE, 0.1)
    p.draw("M27 50 C10 50 10 78 26 78", BLUE, 3, wob=0.3)
    p.draw("M34 42 C34 26 64 26 64 42", BLUE, 3, wob=0.3)
    p.draw(drop(96, 60, 0.6), BLUE, 1.6, BLUE, 0)
    p.draw(drop(91, 66, 0.6), BLUE, 1.6, BLUE, 0)
    for k in range(5):
        a = k * 2 * math.pi / 5
        p.draw(ellipse(48 + 6 * math.cos(a), 64 + 6 * math.sin(a), 3.6), PINK, 1.8, PINK, 0.05)
    p.dot(48, 64, 2.6, YELLOW)
    return p.out()


def ladybug():
    p = Hand("spring-ladybug")
    for s in (-1, 1):
        for y, d in ((44, -4), (60, 0), (76, 4)):
            p.draw(f"M{50 + s * 28} {y} L{50 + s * 36} {y + d}", DARK, 2, wob=0.05)
    p.draw("M38 22 C38 12 62 12 62 22", DARK, 2.6, wob=0.15)
    p.fill("M38 22 C38 12 62 12 62 22 Z", DARK, 0.1)
    p.draw("M45 15 C42 9 38 7 34 8 M55 15 C58 9 62 7 66 8", DARK, 1.8, wob=0.1)
    p.dot(34, 8, 2, DARK)
    p.dot(66, 8, 2, DARK)
    p.draw("M50 22 C68 22 80 36 80 56 C80 76 66 90 50 90 C34 90 20 76 20 56 C20 36 32 22 50 22 Z", RED, 3, RED, 0.4)
    p.draw("M50 23 L50 89", DARK, 2.4, wob=0.15)
    for x, y, r in ((36, 42, 4.5), (64, 42, 4.5), (31, 62, 4), (69, 62, 4), (40, 79, 3.6), (60, 79, 3.6)):
        p.dot(x, y, r, DARK)
    p.draw("M30 36 C33 31 37 28 41 27", WHITE, 1.8, wob=0.05)
    return p.out()


def boot(p, dx, color):
    def x(v):
        return f(v + dx)
    p.draw(f"M{x(6)} 12 L{x(28)} 12 L{x(29)} 62 C{x(29)} 66 {x(31)} 68 {x(36)} 69 C{x(42)} 70 {x(45)} 74 {x(45)} 80 "
           f"L{x(45)} 86 L{x(5)} 86 C{x(5)} 60 {x(6)} 36 {x(6)} 12 Z", color, 2.8, color, 0.35)
    p.draw(f"M{x(4)} 12 C{x(4)} 8 {x(30)} 8 {x(30)} 12 C{x(30)} 16 {x(4)} 16 {x(4)} 12 Z", WHITE, 2.4, WHITE, 0.2)
    p.draw(f"M{x(4)} 86 L{x(46)} 86 L{x(46)} 91 L{x(4)} 91 Z", DARK, 2.2, DARK, 0.1)
    p.draw(f"M{x(10)} 24 L{x(11)} 52", WHITE, 1.6, wob=0.05)


def rain_boots():
    p = Hand("spring-boots")
    boot(p, 2, YELLOW)
    boot(p, 49, GREEN)
    p.draw("M4 96 C30 93 70 98 96 95", BLUE, 2, wob=0.3)
    return p.out()


# ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: #
# ---------- #
# | Summer | #
# ---------- #
def beach_ball():
    p = Hand("summer-beach-ball")
    k = 22.1  # (a quarter circle of radius 40, as one curve)
    p.fill(f"M50 10 C{50 - k} 10 10 {50 - k} 10 50 C10 {50 + k} {50 - k} 90 50 90 C33 72 33 28 50 10 Z", RED, 0.2)
    p.fill("M50 10 C67 28 67 72 50 90 C33 72 33 28 50 10 Z", YELLOW, 0.2)
    p.fill(f"M50 10 C{50 + k} 10 90 {50 - k} 90 50 C90 {50 + k} {50 + k} 90 50 90 C67 72 67 28 50 10 Z", BLUE, 0.2)
    p.draw("M50 10 C33 28 33 72 50 90", WHITE, 2.2, wob=0.2)
    p.draw("M50 10 C67 28 67 72 50 90", WHITE, 2.2, wob=0.2)
    p.draw(ellipse(50, 50, 40), WHITE, 3, wob=0.4)
    p.draw(ellipse(50, 12.5, 5, 3), WHITE, 2, WHITE, 0.05)
    p.draw("M22 32 C25 25 30 20 36 17", WHITE, 2, wob=0.05)
    return p.out()


def sunglasses():
    p = Hand("summer-sunglasses")
    for s in (-1, 1):
        def x(v):
            return f(50 + s * v)
        p.draw(f"M{x(6)} 38 L{x(42)} 38 C{x(43)} 54 {x(38)} 66 {x(24)} 66 C{x(11)} 66 {x(6)} 54 {x(6)} 38 Z", PINK, 3, PURPLE, 0.25)
        p.draw(f"M{x(14)} 44 L{x(20)} 44 M{x(13)} 50 L{x(15)} 50", WHITE, 2, wob=0.05)
        p.draw(f"M{x(42)} 40 L{x(46)} 35", PINK, 3, wob=0.1)
    p.draw("M44 41 C46 36 54 36 56 41", PINK, 3, wob=0.1)
    return p.out()


def ice_cream():
    p = Hand("summer-ice-cream")
    p.draw("M31 54 L69 54 L50 95 Z", GOLD, 3, GOLD, 0.25)
    # the waffle: lines along each side of the cone, from its top to the other side
    k = 19 / 41
    for x0 in (39, 48, 57, 66):
        y1 = 54 + (69 - x0) / (2 * k)
        p.draw([(x0, 55.5), (x0 + (y1 - 55.5) * k, y1)], BROWN, 1.4, wob=0.05)
        p.draw([(100 - x0, 55.5), (100 - x0 - (y1 - 55.5) * k, y1)], BROWN, 1.4, wob=0.05)
    p.draw("M28 54 C22 40 34 30 50 30 C66 30 78 40 72 54 C68 58 66 52 62 56 C58 60 56 54 52 57 C48 60 44 54 40 57 "
           "C36 60 32 52 28 54 Z", PINK, 3, PINK, 0.4)
    p.draw("M50 12 C60 12 66 18 65 25 C65 29 62 31 58 31 L42 31 C38 31 35 29 35 25 C34 18 40 12 50 12 Z", WHITE, 2.8, WHITE, 0.4)
    p.draw(ellipse(53, 7, 4.4), RED, 2, RED, 0.1)
    p.draw("M54 3.5 C55 2.5 57 2 59 2.5", BROWN, 1.4, wob=0.05)
    for x, y, a, c in ((38, 42, 0.5, YELLOW), (60, 44, -0.6, BLUE), (48, 38, 0.1, GREEN), (66, 49, 0.9, YELLOW), (44, 20, -0.4, PINK),
                       (56, 22, 0.6, BLUE)):
        p.draw([(x - 2 * math.cos(a), y - 2 * math.sin(a)), (x + 2 * math.cos(a), y + 2 * math.sin(a))], c, 2.2, wob=0)
    return p.out()


def watermelon():
    p = Hand("summer-watermelon")
    p.draw("M50 12 L88 72 C72 86 28 86 12 72 Z", GREEN, 3.2, GREEN, 0.35)
    p.draw("M50 18 L81 68 C66 79 34 79 19 68 Z", WHITE, 1.4, RED, 0.3)
    p.fill("M50 18 L81 68 C66 79 34 79 19 68 Z", RED, 0.2)
    for x, y in ((50, 36), (42, 50), (58, 50), (34, 63), (50, 64), (66, 63)):
        p.draw(f"M{x} {y - 3} C{x + 2} {y} {x + 1.5} {y + 3} {x} {y + 3} C{x - 1.5} {y + 3} {x - 2} {y} {x} {y - 3} Z", DARK, 1.6,
               DARK, 0)
    return p.out()


def sandcastle():
    p = Hand("summer-sandcastle")
    p.draw("M14 88 L14 38 L17 38 L17 32 L22 32 L22 38 L26 38 L26 32 L31 32 L31 38 L34 38 L34 56 L66 56 L66 38 L69 38 L69 32 "
           "L74 32 L74 38 L78 38 L78 32 L83 32 L83 38 L86 38 L86 88 Z", GOLD, 3, GOLD, 0.35)
    p.draw("M34 56 L34 50 L39 50 L39 56 M45 56 L45 50 L50 50 L50 56 M55 56 L55 50 L60 50 L60 56 M61 56 L61 50 L66 50", GOLD, 2.4, wob=0.2)
    p.draw("M42 88 L42 74 C42 64 58 64 58 74 L58 88", BROWN, 2.6, wob=0.2)
    p.fill("M42 88 L42 74 C42 64 58 64 58 74 L58 88 Z", BROWN, 0.2)
    for x in (24, 76):
        p.draw(f"M{x - 3} 52 C{x - 3} 46 {x + 3} 46 {x + 3} 52 Z", BROWN, 1.8, BROWN, 0.1)
    p.draw("M24 32 L24 12", WHITE, 1.8, wob=0.05)
    p.draw("M24 12 L37 16 L24 20 Z", RED, 2.2, RED, 0.05)
    p.draw("M4 92 C30 88 70 94 96 90", GOLD, 2.6, wob=0.4)
    p.draw(ellipse(88, 18, 7), YELLOW, 2.2, YELLOW, 0.1)
    return p.out()


def wave():
    p = Hand("summer-wave")
    p.draw("M4 88 C14 72 22 52 40 34 C54 20 72 14 86 20 C96 25 96 40 86 45 C78 49 72 42 76 36 C66 36 60 48 62 62 C64 74 76 82 96 86 "
           "L96 92 L4 92 Z", WHITE, 3, BLUE, 0.4)
    p.draw("M18 76 C28 58 40 42 56 32 C64 27 72 26 80 28", WHITE, 1.6, wob=0.2)
    for x, y in ((84, 8), (94, 13), (72, 7)):
        p.dot(x, y, 1.8)
    return p.out()


def sailboat():
    p = Hand("summer-sailboat")
    p.draw("M14 70 L86 70 C82 80 76 86 70 86 L30 86 C24 86 18 80 14 70 Z", RED, 3, RED, 0.35)
    p.draw("M22 77 L78 77", WHITE, 1.6, wob=0.1)
    p.draw("M50 70 L50 8", BROWN, 2.6, wob=0.1)
    p.draw("M54 10 C66 24 78 44 84 64 L54 64 Z", WHITE, 2.8, WHITE, 0.3)
    p.draw("M46 22 C40 36 30 52 22 64 L46 64 Z", YELLOW, 2.6, YELLOW, 0.3)
    p.draw("M50 8 L60 5 L50 2", PINK, 1.8, wob=0.05)
    p.draw("M4 92 C12 88 18 88 26 92 C34 96 40 96 48 92 C56 88 62 88 70 92 C78 96 84 96 96 92", BLUE, 2.4, wob=0.2)
    return p.out()


def popsicle():
    p = Hand("summer-popsicle")
    p.draw("M44 70 L44 90 C44 95 56 95 56 90 L56 70", GOLD, 2.4, wob=0.1)
    p.fill("M44 70 L44 90 C44 95 56 95 56 90 L56 70 Z", GOLD, 0.1)
    p.draw("M30 70 L30 28 C30 4 70 4 70 28 L70 62 C70 66 66 66 66 70 Z", ORANGE, 3, ORANGE, 0.35)
    p.fill("M30 44 L70 44 L70 52 L30 52 Z", PINK, 0.1)
    p.draw("M31 44 L69 44 M31 52 L69 52", PINK, 2.4, wob=0.15)
    p.draw("M36 24 C37 18 40 14 44 12", WHITE, 2.2, wob=0.05)
    p.draw(drop(68, 80, 0.7), ORANGE, 1.8, ORANGE, 0)
    return p.out()


def flip_flop(p, dx, dy, color):
    def x(v):
        return f(v + dx)

    def y(v):
        return f(v + dy)
    p.draw(f"M{x(30)} {y(10)} C{x(42)} {y(10)} {x(46)} {y(24)} {x(44)} {y(40)} C{x(43)} {y(52)} {x(46)} {y(62)} {x(46)} {y(74)} "
           f"C{x(46)} {y(86)} {x(38)} {y(92)} {x(30)} {y(92)} C{x(22)} {y(92)} {x(14)} {y(86)} {x(14)} {y(74)} "
           f"C{x(14)} {y(62)} {x(17)} {y(52)} {x(16)} {y(40)} C{x(14)} {y(24)} {x(18)} {y(10)} {x(30)} {y(10)} Z", color, 2.8, color, 0.3)
    p.draw(f"M{x(16.5)} {y(46)} C{x(20)} {y(34)} {x(26)} {y(26)} {x(30)} {y(22)} C{x(34)} {y(26)} {x(40)} {y(34)} {x(43.5)} {y(46)}",
           WHITE, 2.8, wob=0.1)
    for k in range(5):
        a = k * 2 * math.pi / 5 - math.pi / 2
        p.dot(dx + 30 + 3.4 * math.cos(a), dy + 22 + 3.4 * math.sin(a), 2.2, YELLOW)
    p.dot(dx + 30, dy + 22, 1.6, ORANGE)


def flip_flops():
    p = Hand("summer-flip-flops")
    flip_flop(p, -2, -4, PINK)
    flip_flop(p, 40, 6, BLUE)
    return p.out()


def firefly_jar():
    p = Hand("summer-firefly-jar")
    p.draw("M32 24 L68 24 C68 30 78 32 78 42 L78 84 C78 90 74 94 68 94 L32 94 C26 94 22 90 22 84 L22 42 C22 32 32 30 32 24 Z",
           WHITE, 3, "#4A5A6E", 0.4)
    p.draw("M29 12 L71 12 C72 16 72 20 71 24 L29 24 C28 20 28 16 29 12 Z", BROWN, 2.6, BROWN, 0.2)
    for x in (37, 46, 55, 64):
        p.draw(f"M{x} 13 L{x} 23", BROWN, 1.2, wob=0.05)
    p.draw("M28 46 C28 40 31 36 35 34", WHITE, 2, wob=0.05)
    p.draw("M26 92 C30 84 32 80 34 86 C36 78 38 76 40 88 M60 90 C62 82 64 80 66 88 C68 82 70 82 72 90", GREEN, 1.8, wob=0.1)
    for x, y in ((40, 52), (60, 46), (52, 68), (66, 76), (34, 74)):
        p.draw(ellipse(x, y, 6.5), YELLOW, 1, wob=0)
        p.dot(x, y, 3.6, YELLOW)
        p.dot(x, y, 1.6, WHITE)
    return p.out()


def sun_hat():
    p = Hand("summer-sun-hat")
    p.draw("M28 52 C20 50 6 56 6 64 C6 74 28 80 50 80 C72 80 94 74 94 64 C94 56 80 50 72 52 C72 26 28 26 28 52 Z", GOLD, 3, GOLD, 0.4)
    p.draw("M28 52 C40 58 60 58 72 52", GOLD, 2.2, wob=0.15)
    p.fill("M29 45 C40 51 60 51 71 45 L72 52 C60 58 40 58 28 52 Z", PINK, 0.1)
    p.draw("M29 45 C40 51 60 51 71 45", PINK, 2.6, wob=0.15)
    p.draw("M70 50 C76 42 84 44 80 50 C86 50 88 58 80 56 Z", PINK, 2.2, PINK, 0.1)
    p.draw("M74 52 C76 58 80 62 84 64 M74 52 C74 60 72 64 72 68", PINK, 1.8, wob=0.1)
    for k in range(5):
        x = 34 + k * 8
        p.draw(f"M{x} {40 - abs(x - 50) * 0.15} L{x + 3} {36 - abs(x - 50) * 0.15}", BROWN, 1.2, wob=0.05)
    return p.out()


def lemonade():
    p = Hand("summer-lemonade")
    p.draw("M26 24 L74 24 L68 90 C68 92 66 93 64 93 L36 93 C34 93 32 92 32 90 Z", WHITE, 3, None, 0.3)
    p.fill("M28 36 L72 36 L68 90 C68 92 66 93 64 93 L36 93 C34 93 32 92 32 90 Z", YELLOW, 0.2)
    p.draw("M28 36 C40 38 60 34 72 36", WHITE, 1.6, wob=0.2)
    p.draw("M56 24 L56 34 M56 24 L66 5 L74 5", PINK, 2.6, wob=0.05)
    p.draw(ellipse(26, 24, 12, 12, math.pi, 0.5), YELLOW, 2.6, wob=0.1)
    p.draw("M14 24 L38 24", YELLOW, 2.6, wob=0.05)
    p.fill("M14 24 C14 17 20 12 26 12 C32 12 38 17 38 24 Z", LEMON, 0.05)
    for a in (0.25, 0.5, 0.75):
        p.draw([(26, 24), (26 - 10 * math.cos(math.pi * a), 24 - 10 * math.sin(math.pi * a))], WHITE, 1.2, wob=0)
    for x, y, t in ((40, 52, 0.2), (55, 62, -0.15), (44, 74, 0.1)):
        pts = turned([(x, y), (x + 10, y), (x + 10, y + 10), (x, y + 10)], x + 5, y + 5, t)
        p.shape(pts, WHITE, 1.6, BLUE, 0.1)
    return p.out()


# ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: #
# -------- #
# | Fall | #
# -------- #
PUMPKIN = "M50 30 C40 22 12 26 11 58 C10 82 30 92 50 88 C70 92 90 82 89 58 C88 26 60 22 50 30 Z"


def pumpkin_shape(p, inside):
    p.draw(PUMPKIN, ORANGE, 3, inside, 0.4)
    p.draw("M40 29 C28 44 28 76 39 89", ORANGE, 2.2, wob=0.2)
    p.draw("M60 29 C72 44 72 76 61 89", ORANGE, 2.2, wob=0.2)
    p.draw("M45 31 C45 22 47 14 52 9 L57 12 C53 17 53 24 54 31", GREEN, 2.6, wob=0.1)
    p.fill("M45 31 C45 22 47 14 52 9 L57 12 C53 17 53 24 54 31 Z", GREEN, 0.1)


def pumpkin():
    p = Hand("fall-pumpkin")
    pumpkin_shape(p, ORANGE)
    p.draw("M56 18 C64 8 78 8 82 14 C76 22 64 24 56 18 Z", GREEN, 2.2, GREEN, 0.1)
    p.draw("M50 12 C42 6 36 12 40 16 C44 18 44 12 40 12", GREEN, 1.6, wob=0.1)
    p.draw("M22 48 C22 42 25 38 29 36", WHITE, 2, wob=0.05)
    return p.out()


def jack():
    p = Hand("fall-jack-o-lantern")
    pumpkin_shape(p, ORANGE)
    for s in (-1, 1):
        p.draw(f"M{50 + s * 20} 54 L{50 + s * 12} 41 L{50 + s * 4} 54 Z", DARK, 2.2, YELLOW, 0.1)
    p.draw("M47 58 L50 53 L53 58 Z", DARK, 1.8, YELLOW, 0)
    p.draw("M26 64 C34 70 40 70 42 68 L44 73 L48 69 C50 70 52 70 54 69 L58 73 L60 68 C62 70 68 70 76 64 "
           "C72 76 62 82 50 82 C38 82 28 76 26 64 Z", DARK, 2.2, YELLOW, 0.2)
    return p.out()


def acorn():
    p = Hand("fall-acorn")
    p.draw("M28 47 C28 68 40 84 50 93 C60 84 72 68 72 47", BROWN, 3, wob=0.3)
    p.fill("M28 47 C28 68 40 84 50 93 C60 84 72 68 72 47 Z", GOLD, 0.2)
    p.draw("M20 46 C20 30 34 22 50 22 C66 22 80 30 80 46 C80 50 20 50 20 46 Z", BROWN, 3, BROWN, 0.35)
    def top(x):  # (just inside the cap's top edge)
        return 47 - 22 * math.sqrt(max(0, 1 - ((x - 50) / 30) ** 2))
    for k in range(6):
        x = 27 + k * 8.5
        p.draw([(x, top(x)), (x + 7, 46)], GOLD, 1.2, wob=0.05)
        p.draw([(x + 7, top(x + 7)), (x, 46)], GOLD, 1.2, wob=0.05)
    p.draw("M50 22 C50 16 52 11 57 8", BROWN, 3, wob=0.05)
    p.draw("M38 58 C38 66 41 72 44 76", WHITE, 2, wob=0.05)
    return p.out()


def leaf(p, x0, y0, x1, y1, color, fat=0.42):
    L = math.hypot(x1 - x0, y1 - y0)
    a = math.atan2(y1 - y0, x1 - x0)
    side = [(u * L, math.sin(math.pi * u) * L * fat * (1 - 0.35 * u)) for u in [k / 12 for k in range(13)]]
    pts = side + [(x, -y) for x, y in reversed(side[1:-1])]
    pts = [(x0 + x * math.cos(a) - y * math.sin(a), y0 + x * math.sin(a) + y * math.cos(a)) for x, y in pts]
    p.shape(pts, color, 2.2, color, 0.15)
    p.draw([(x0 - 3 * math.cos(a), y0 - 3 * math.sin(a)), (x0 + 0.8 * L * math.cos(a), y0 + 0.8 * L * math.sin(a))], color, 1.2, wob=0.05)


def leaf_pile():
    p = Hand("fall-leaf-pile")
    p.draw("M6 88 C12 70 26 58 40 56 C52 50 66 54 76 60 C88 66 94 78 94 88 Z", BROWN, 2.6, BROWN, 0.4)
    for (x0, y0, x1, y1), c in (((20, 82, 32, 74), RED), ((38, 70, 52, 66), YELLOW), ((60, 80, 74, 76), ORANGE),
                                ((40, 84, 54, 82), YELLOW), ((62, 66, 74, 70), RED)):
        leaf(p, x0, y0, x1, y1, c, 0.38)
    leaf(p, 18, 26, 32, 34, ORANGE)
    leaf(p, 70, 16, 82, 28, YELLOW)
    leaf(p, 48, 34, 58, 44, RED)
    p.draw("M38 22 C42 26 40 32 44 36", WHITE, 1.2, wob=0.1)
    return p.out()


def apple():
    p = Hand("fall-apple")
    p.draw("M50 30 C40 22 16 22 14 50 C12 76 32 94 50 88 C68 94 88 76 86 50 C84 22 60 22 50 30 Z", RED, 3, RED, 0.4)
    p.draw("M50 30 C50 22 51 16 54 11", BROWN, 3, wob=0.05)
    p.draw("M53 20 C58 10 72 8 78 12 C74 20 62 24 53 20 Z", GREEN, 2.2, GREEN, 0.1)
    p.draw("M24 44 C25 38 28 34 33 32", WHITE, 2.2, wob=0.05)
    return p.out()


def crow():
    p = Hand("fall-crow")
    p.draw("M26 30 C34 22 46 26 50 36 C54 44 62 46 72 50 L92 56 L74 60 C66 66 54 70 42 66 C30 62 22 52 22 42 C22 36 23 33 26 30 Z",
           WHITE, 2.4, DARK, 0.3)
    p.draw("M23 33 L10 38 L22 41", YELLOW, 2.2, wob=0.05)
    p.fill("M23 33 L10 38 L22 41 Z", YELLOW, 0)
    p.dot(30, 34, 2.2, YELLOW)
    p.draw("M34 50 C44 44 58 48 70 54", WHITE, 1.6, wob=0.15)
    p.draw("M42 66 L40 80 M40 80 L36 83 M40 80 L44 83 M52 67 L52 80 M52 80 L48 83 M52 80 L56 83", ORANGE, 2, wob=0.05)
    p.draw("M8 82 C30 79 64 84 94 80", BROWN, 3.2, wob=0.4)
    return p.out()


def school_bus():
    p = Hand("fall-school-bus")
    p.draw("M8 30 C8 26 10 24 14 24 L72 24 C76 24 78 26 78 30 L78 44 L90 47 C93 48 94 50 94 53 L94 72 C94 74 93 75 91 75 "
           "L83 75 C83 67 77 62 70 62 C63 62 57 67 57 75 L37 75 C37 67 31 62 24 62 C17 62 11 67 11 75 L10 75 C9 75 8 74 8 72 Z",
           DARK, 2.8, YELLOW, 0.35)
    for x in (13, 29, 45):
        p.draw(f"M{x} 30 L{x + 12} 30 L{x + 12} 42 L{x} 42 Z", WHITE, 2, BLUE, 0.1)
    p.draw("M62 30 L74 30 L74 64", WHITE, 2, wob=0.1)
    p.draw("M62 30 L62 60 M62 46 L74 46", WHITE, 1.4, wob=0.05)
    p.fill("M62 30 L74 30 L74 46 L62 46 Z", BLUE, 0.05)
    p.draw("M9 52 L61 52", DARK, 2, wob=0.1)
    p.draw("M79 52 L93 52", DARK, 2, wob=0.1)
    for cx in (24, 70):
        p.draw(ellipse(cx, 76, 9), DARK, 2.6, DARK, 0.2)
        p.dot(cx, 76, 3, WHITE)
    p.dot(90, 64, 2.6, ORANGE)
    return p.out()


def pencil():
    p = Hand("fall-pencil")
    a = -math.pi / 4

    def t(pts):
        return turned(pts, 50, 50, a)
    p.shape(t([(24, 42), (74, 42), (74, 58), (24, 58)]), YELLOW, 3, YELLOW, 0.3)
    p.draw(t([(26, 50), (72, 50)]), GOLD, 1.4, wob=0.05)
    p.shape(t([(24, 42), (24, 58), (6, 50)]), GOLD, 2.6, GOLD, 0.1)
    p.shape(t([(12, 47.3), (12, 52.7), (6, 50)]), DARK, 2.2, DARK, 0)
    p.shape(t([(74, 42), (82, 42), (82, 58), (74, 58)]), WHITE, 2.4, WHITE, 0.1)
    p.draw(t([(78, 42), (78, 58)]), WHITE, 1.2, wob=0)
    p.draw(t([(82, 42), (92, 42)]) + t([(94, 44), (94, 56)]) + t([(92, 58), (82, 58)]), PINK, 2.6, wob=0.1)
    p.fill("M" + " L".join(f"{f(x)} {f(y)}" for x, y in t([(82, 42), (92, 42), (94, 44), (94, 56), (92, 58), (82, 58)])) + " Z",
           PINK, 0.05)
    return p.out()


def turkey():
    p = Hand("fall-turkey")
    cx, cy, r = 50, 66, 18
    # the tail: rounded feathers fanned out from the body, side by side
    for ang, c in ((200, RED), (234, ORANGE), (306, ORANGE), (340, RED)):
        a = math.radians(ang)
        ln = 15
        d = r + ln
        fx, fy = cx + d * math.cos(a), cy + d * math.sin(a)
        p.shape(turned(ellipse(fx, fy, ln, 8.5), fx, fy, a), c, 2.6, c, 0.25)
        p.draw([(cx + (r + 3) * math.cos(a), cy + (r + 3) * math.sin(a)), (cx + (r + 2 * ln - 6) * math.cos(a),
                                                                          cy + (r + 2 * ln - 6) * math.sin(a))], c, 1.3, wob=0.05)
    p.draw(ellipse(cx, cy, r, r + 1), BROWN, 3, BROWN, 0.3)
    p.draw("M40 72 C44 77 56 77 60 72", GOLD, 1.6, wob=0.1)
    p.draw(ellipse(50, 39, 9), BROWN, 2.8, BROWN, 0.2)
    p.dot(46.5, 37, 1.8, DARK)
    p.dot(53.5, 37, 1.8, DARK)
    p.draw("M47 42 L53 42 L50 47 Z", YELLOW, 1.8, YELLOW, 0)
    p.draw("M53 44 C56 46 56 52 53 53 C51 51 51 47 53 44 Z", RED, 1.8, RED, 0)
    p.draw("M44 84 L42 94 M42 94 L38 96 M42 94 L45 97 M56 84 L57 94 M57 94 L54 97 M57 94 L61 96", ORANGE, 2, wob=0.05)
    return p.out()


def pie():
    p = Hand("fall-pie")
    p.draw("M10 56 L18 82 C34 90 66 90 82 82 L90 56", BROWN, 3, wob=0.3)
    p.fill("M10 56 L18 82 C34 90 66 90 82 82 L90 56 C80 68 20 68 10 56 Z", GOLD, 0.2)
    p.draw(ellipse(50, 56, 40, 13), GOLD, 3, ORANGE, 0.3)
    for k in range(-3, 4):
        x = 50 + k * 10
        h = 13 * math.sqrt(max(0, 1 - ((x - 50) / 40) ** 2)) - 1.5
        if h > 2:
            p.draw(f"M{x} {f(56 - h)} L{x} {f(56 + h)}", GOLD, 2.2, wob=0.05)
    for k in (-1, 0, 1):
        y = 56 + k * 6
        w = 40 * math.sqrt(max(0, 1 - ((y - 56) / 13) ** 2)) - 2
        p.draw(f"M{f(50 - w)} {y} L{f(50 + w)} {y}", GOLD, 2.2, wob=0.05)
    p.draw(" ".join(f"{'M' if k == 0 else 'L'}{f(50 + 40 * math.cos(t))} {f(56 + 13 * math.sin(t) + (1.6 if k % 2 else -0.6))}"
                    for k, t in enumerate([2 * math.pi * j / 40 for j in range(41)])), GOLD, 1.6, wob=0)
    steam(p, 50, 38, 3, 12, 20)
    return p.out()


def cider():
    p = Hand("fall-cider")
    p.draw("M24 36 L68 36 L68 82 C68 88 64 92 58 92 L34 92 C28 92 24 88 24 82 Z", WHITE, 3, ORANGE, 0.4)
    p.draw("M68 46 C84 44 84 74 68 72", WHITE, 3, wob=0.3)
    p.draw("M68 52 C76 52 76 66 68 66", WHITE, 1.6, wob=0.1)
    p.draw("M36 36 L44 12 L49 13 L42 36", BROWN, 2.4, wob=0.05)
    p.fill("M36 36 L44 12 L49 13 L42 36 Z", BROWN, 0)
    p.draw("M52 36 C52 28 64 28 64 36 Z", RED, 2.2, WHITE, 0.05)
    p.dot(58, 33, 1.2, DARK)
    p.draw("M30 44 L30 70", WHITE, 2, wob=0.05)
    steam(p, 46, 26, 2, 14, 16)
    p.draw(ellipse(46, 66, 7), RED, 2, RED, 0.1)
    p.draw("M46 59 C46 57 47 55 49 54", BROWN, 1.4, wob=0)
    return p.out()


def scarecrow_hat():
    p = Hand("fall-scarecrow-hat")
    for x0, x1 in ((10, 6), (18, 15), (26, 26), (74, 76), (82, 86), (90, 95)):
        p.draw(f"M{x0} 70 L{x1} 90", GOLD, 2, wob=0.2)
    p.draw("M28 58 C18 56 4 62 4 68 C4 76 26 80 50 80 C74 80 96 76 96 68 C96 62 82 56 72 58 C74 40 66 18 50 18 "
           "C38 18 26 30 28 58 Z", BROWN, 3, GOLD, 0.45)
    p.draw("M28 58 C40 64 60 64 72 58", BROWN, 2, wob=0.15)
    p.fill("M29 50 C40 55 60 55 71 50 L72 58 C60 64 40 64 28 58 Z", RED, 0.1)
    p.draw("M29 50 C40 55 60 55 71 50", RED, 2.6, wob=0.15)
    p.draw("M54 28 L64 27 L65 38 L55 39 Z", ORANGE, 1.8, ORANGE, 0.1)
    for x, y in ((56.5, 29), (62, 29), (57, 36.5), (63, 36)):
        p.dot(x, y, 0.8, DARK)
    p.draw("M34 30 L42 32 M40 26 L36 36", BROWN, 1.4, wob=0.05)
    return p.out()


# ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: #
# ------------------ #
# | Writing it out | #
# ------------------ #
# Each by its name (served as dd-<name>), in the order its pack shows them,
# and the words it's found by in Pictures' search.
PICTURES = {
    "winter-snowman": snowman,
    "winter-snowflakes": snowflakes,
    "winter-snowflake": snowflake,
    "winter-mittens": mittens,
    "winter-hat": knit_hat,
    "winter-scarf": scarf,
    "winter-cocoa": cocoa,
    "winter-sled": sled,
    "winter-icicles": icicles,
    "winter-pine": pine,
    "winter-party-hat": party_hat,
    "winter-fireworks": fireworks,
    "winter-midnight": midnight,
    "spring-rain-cloud": rain_cloud,
    "spring-umbrella": umbrella,
    "spring-rainbow": rainbow,
    "spring-butterfly": butterfly,
    "spring-bird": bird,
    "spring-nest": nest,
    "spring-sprout": sprout,
    "spring-egg": egg,
    "spring-kite": kite,
    "spring-watering-can": watering_can,
    "spring-ladybug": ladybug,
    "spring-boots": rain_boots,
    "summer-beach-ball": beach_ball,
    "summer-sunglasses": sunglasses,
    "summer-ice-cream": ice_cream,
    "summer-watermelon": watermelon,
    "summer-sandcastle": sandcastle,
    "summer-wave": wave,
    "summer-sailboat": sailboat,
    "summer-popsicle": popsicle,
    "summer-flip-flops": flip_flops,
    "summer-firefly-jar": firefly_jar,
    "summer-sun-hat": sun_hat,
    "summer-lemonade": lemonade,
    "fall-pumpkin": pumpkin,
    "fall-jack-o-lantern": jack,
    "fall-acorn": acorn,
    "fall-leaf-pile": leaf_pile,
    "fall-apple": apple,
    "fall-crow": crow,
    "fall-school-bus": school_bus,
    "fall-pencil": pencil,
    "fall-turkey": turkey,
    "fall-pie": pie,
    "fall-cider": cider,
    "fall-scarecrow-hat": scarecrow_hat,
}

TAGS = {
    "winter-snowman": "snow winter doodle",
    "winter-snowflakes": "snow winter doodle",
    "winter-snowflake": "snow winter doodle",
    "winter-mittens": "gloves snow winter doodle",
    "winter-hat": "knit beanie snow winter doodle",
    "winter-scarf": "snow winter doodle",
    "winter-cocoa": "hot chocolate mug drink winter doodle",
    "winter-sled": "sledding snow winter doodle",
    "winter-icicles": "ice border snow winter doodle",
    "winter-pine": "tree snow winter doodle",
    "winter-party-hat": "new year party winter doodle",
    "winter-fireworks": "new year celebrate winter doodle",
    "winter-midnight": "clock new year winter doodle",
    "spring-rain-cloud": "rain weather spring doodle",
    "spring-umbrella": "rain spring doodle",
    "spring-rainbow": "rain weather spring doodle",
    "spring-butterfly": "bug insect spring doodle",
    "spring-bird": "robin spring doodle",
    "spring-nest": "bird eggs spring doodle",
    "spring-sprout": "plant seedling garden spring doodle",
    "spring-egg": "easter spring doodle",
    "spring-kite": "wind spring doodle",
    "spring-watering-can": "garden spring doodle",
    "spring-ladybug": "bug insect spring doodle",
    "spring-boots": "rain wellies spring doodle",
    "summer-beach-ball": "beach pool summer doodle",
    "summer-sunglasses": "sun beach summer doodle",
    "summer-ice-cream": "cone treat summer doodle",
    "summer-watermelon": "fruit picnic summer doodle",
    "summer-sandcastle": "beach sand summer doodle",
    "summer-wave": "ocean sea beach summer doodle",
    "summer-sailboat": "boat sea lake summer doodle",
    "summer-popsicle": "treat summer doodle",
    "summer-flip-flops": "sandals beach summer doodle",
    "summer-firefly-jar": "fireflies lightning bugs night summer doodle",
    "summer-sun-hat": "beach summer doodle",
    "summer-lemonade": "drink summer doodle",
    "fall-pumpkin": "autumn harvest fall doodle",
    "fall-jack-o-lantern": "halloween pumpkin autumn fall doodle",
    "fall-acorn": "autumn nut oak fall doodle",
    "fall-leaf-pile": "leaves autumn fall doodle",
    "fall-apple": "fruit school autumn fall doodle",
    "fall-crow": "bird autumn fall doodle",
    "fall-school-bus": "back to school autumn fall doodle",
    "fall-pencil": "back to school autumn fall doodle",
    "fall-turkey": "thanksgiving autumn fall doodle",
    "fall-pie": "thanksgiving pumpkin autumn fall doodle",
    "fall-cider": "drink mug apple autumn fall doodle",
    "fall-scarecrow-hat": "harvest autumn fall doodle",
}
