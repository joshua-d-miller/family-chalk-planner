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
     pie). Drawn the way clipart/doodles.py draws (its chalk line, gone over
     twice, softly colored in), and written out with its doodles; each
     season's pack in clipart/packs.json shows them first. Drawn for the
     board, free for anyone to use (CC0).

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

from doodles import (BLUE, GREEN, ORANGE, PINK, PURPLE, RED, WHITE, YELLOW, Pic, dense, heart_pts, leaf_pts,
                     petal, ring, sparkle_pts, star_pts)

BROWN, DARK, GOLD = "#B08458", "#3A3A36", "#E8C15C"


def rect(x0, y0, x1, y1, step=10):
    return dense([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], step)


def flake(p, cx, cy, r, color=WHITE, width=2.2):
    """A snowflake: three bars, and a little V at each end."""
    for k in range(6):
        a = k * math.pi / 3
        ex, ey = cx + r * math.cos(a), cy + r * math.sin(a)
        if k < 3:
            p.line([(cx - r * math.cos(a), cy - r * math.sin(a)), (ex, ey)], color, width, False, 0.3)
        mx, my = cx + 0.62 * r * math.cos(a), cy + 0.62 * r * math.sin(a)
        for s in (-0.6, 0.6):
            p.line([(mx, my), (mx + 0.3 * r * math.cos(a + s), my + 0.3 * r * math.sin(a + s))], color, width * 0.8, False, 0.2)


def burst(p, cx, cy, r, color, n=10):
    for k in range(n):
        a = 2 * math.pi * k / n
        p.line([(cx + 0.3 * r * math.cos(a), cy + 0.3 * r * math.sin(a)), (cx + r * math.cos(a), cy + r * math.sin(a))], color, 2.4, False, 0.4)
        p.dot(cx + 1.15 * r * math.cos(a), cy + 1.15 * r * math.sin(a), 1.8, color)


def steam(p, x, y, n=3, gap=10, h=22):
    for k in range(n):
        x0 = x + (k - (n - 1) / 2) * gap
        p.line([(x0, y), (x0 - 3, y - h / 3), (x0 + 3, y - 2 * h / 3), (x0, y - h)], WHITE, 1.8, False, 0.3)


# ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: #
# ---------- #
# | Winter | #
# ---------- #
def snowman():
    p = Pic("winter-snowman")
    p.line(ring(50, 74, 22), WHITE, 3.2, True, 0.7, BLUE)
    p.line(ring(50, 40, 15), WHITE, 3, True, 0.6, BLUE)
    p.line(rect(38, 6, 62, 22, 8), DARK, 2.6, True, 0.3, DARK)
    p.line([(32, 24), (68, 24)], DARK, 3, False, 0.3)
    p.dot(44, 37, 2, DARK)
    p.dot(56, 37, 2, DARK)
    p.line([(50, 42), (62, 45), (50, 46)], ORANGE, 2.4, True, 0.2, ORANGE)
    p.line([(37, 52), (50, 57), (64, 52), (60, 62)], RED, 3.4, False, 0.4)
    for y in (66, 76, 86):
        p.dot(50, y, 2.2, DARK)
    p.line([(30, 64), (16, 54), (10, 46)], BROWN, 2.4, False, 0.6)
    p.line([(70, 64), (84, 54), (90, 46)], BROWN, 2.4, False, 0.6)
    return p.out()


def snowflakes():
    p = Pic("winter-snowflakes")
    flake(p, 40, 56, 30, WHITE, 2.8)
    flake(p, 80, 22, 13, BLUE, 2.2)
    flake(p, 82, 80, 9, WHITE, 1.8)
    for x, y in ((14, 16), (60, 12), (92, 50), (20, 92)):
        p.dot(x, y, 1.8)
    return p.out()


def snowflake():
    p = Pic("winter-snowflake")
    flake(p, 50, 50, 40, BLUE, 3.2)
    p.dot(50, 50, 3, WHITE)
    return p.out()


def mittens():
    p = Pic("winter-mittens")
    for dx, c in ((0, RED), (44, BLUE)):
        hand = [(10 + dx, 72), (8 + dx, 40), (14 + dx, 22), (26 + dx, 16), (38 + dx, 22), (42 + dx, 40), (42 + dx, 56), (48 + dx, 48),
                (52 + dx, 50), (48 + dx, 62), (42 + dx, 72)]
        p.line(hand, c, 2.8, True, 0.5, c)
        p.line(rect(8 + dx, 72, 44 + dx, 86, 8), WHITE, 2.6, True, 0.3, WHITE)
    p.line([(26, 86), (30, 96), (60, 96), (70, 86)], WHITE, 1.8, False, 0.6)
    return p.out()


def knit_hat():
    p = Pic("winter-hat")
    dome = [(14, 72), (16, 46), (30, 28), (50, 22), (70, 28), (84, 46), (86, 72)]
    p.line(dome, PURPLE, 3, True, 0.6, PURPLE)
    p.line(rect(10, 70, 90, 88, 10), WHITE, 2.8, True, 0.4, WHITE)
    for x in range(18, 86, 8):
        p.line([(x, 72), (x + 3, 86)], PINK, 1.4, False, 0.2)
    p.line(ring(50, 14, 10, n=16), WHITE, 2.4, True, 0.8, WHITE)
    p.line([(26, 50), (40, 44), (60, 44), (74, 50)], PINK, 2, False, 0.4)
    return p.out()


def scarf():
    p = Pic("winter-scarf")
    loop = [(16, 30), (30, 22), (50, 26), (70, 22), (84, 30), (84, 44), (70, 38), (50, 42), (30, 38), (16, 44)]
    p.line(loop, RED, 3, True, 0.5, RED)
    tail = [(56, 40), (68, 42), (74, 86), (62, 88)]
    p.line(tail, RED, 3, True, 0.4, RED)
    for y in (58, 70):
        p.line([(60, y), (71, y + 1)], WHITE, 2.2, False, 0.2)
    for x in (62, 66, 70):
        p.line([(x, 88), (x, 96)], RED, 2, False, 0.3)
    return p.out()


def cocoa():
    p = Pic("winter-cocoa")
    mug = [(20, 34), (72, 34), (68, 86), (24, 86)]
    p.line(dense(mug, 10), WHITE, 3, True, 0.5, BROWN)
    p.line(ring(76, 58, 12, 14, n=18, turn=0.55, start=-1.6), WHITE, 3, False, 0.3)
    for x in (32, 46, 58):
        p.line(ring(x, 34, 5, n=10), WHITE, 2, True, 0.3, WHITE)
    steam(p, 46, 24, 3, 12, 18)
    p.line(heart_pts(46, 62, 0.5), PINK, 2, True, 0.2, PINK)
    return p.out()


def sled():
    p = Pic("winter-sled")
    p.line([(14, 50), (78, 38), (82, 46), (18, 58)], RED, 3, True, 0.4, RED)
    p.line([(8, 72), (70, 62), (86, 56), (94, 46), (90, 38)], BROWN, 3, False, 0.5)
    for x in (28, 58):
        p.line([(x, 54), (x - 2, 68)], BROWN, 2.4, False, 0.3)
    p.line([(80, 42), (90, 22)], WHITE, 1.8, False, 0.4)
    for x, y in ((20, 20), (44, 12), (66, 24), (12, 88), (52, 86)):
        p.dot(x, y, 1.8)
    return p.out()


def icicles():
    p = Pic("winter-icicles", 240, 70)
    p.line([(4, 10), (60, 8), (120, 12), (180, 8), (236, 11)], WHITE, 3, False, 0.6)
    x, k = 12, 0
    while x < 228:
        h = (30, 46, 22, 58, 34)[k % 5]
        p.line([(x - 5, 11), (x, 11 + h), (x + 5, 11)], BLUE, 2.2, True, 0.3, BLUE)
        x += (18, 22, 16, 24, 20)[k % 5]
        k += 1
    return p.out()


def pine():
    p = Pic("winter-pine")
    p.line(rect(44, 80, 56, 94, 6), BROWN, 2.4, True, 0.2, BROWN)
    for (y0, y1, w) in ((8, 36, 18), (24, 56, 28), (42, 80, 38)):
        p.line([(50, y0), (50 + w, y1), (50 - w, y1)], GREEN, 3, True, 0.6, GREEN)
        p.line([(50 - w + 4, y1 - 3), (50 - w / 2, y1 - 8), (50, y1 - 4), (50 + w / 2, y1 - 8), (50 + w - 4, y1 - 3)], WHITE, 2.6, False, 0.4)
    for x, y in ((14, 20), (86, 14), (88, 60), (10, 60)):
        p.dot(x, y, 1.8)
    return p.out()


def party_hat():
    p = Pic("winter-party-hat")
    p.line([(50, 12), (78, 84), (22, 84)], YELLOW, 3, True, 0.5, YELLOW)
    for (a, b) in (((40, 40), (60, 36)), ((32, 58), (68, 54)), ((26, 74), (74, 70))):
        p.line([a, b], PINK, 2.4, False, 0.4)
    p.line(ring(50, 10, 6, n=10), PINK, 2.4, True, 0.3, PINK)
    p.line([(22, 84), (36, 92), (50, 86), (64, 92), (78, 84)], BLUE, 2.4, False, 0.5)
    for x, y, c in ((14, 30, PINK), (86, 28, BLUE), (88, 64, YELLOW), (10, 62, GREEN)):
        p.line(ring(x, y, 2.4, n=8), c, 1.6, True, 0.2, c)
    return p.out()


def fireworks():
    p = Pic("winter-fireworks")
    burst(p, 36, 40, 26, PINK, 12)
    burst(p, 74, 28, 16, YELLOW, 10)
    burst(p, 72, 74, 14, BLUE, 9)
    p.line([(36, 66), (34, 96)], WHITE, 1.6, False, 0.6)
    return p.out()


def midnight():
    p = Pic("winter-midnight")
    p.line(ring(50, 54, 38), WHITE, 3.2, True, 0.6, PURPLE)
    for k in range(12):
        a = k * math.pi / 6
        p.line([(50 + 30 * math.cos(a), 54 + 30 * math.sin(a)), (50 + 35 * math.cos(a), 54 + 35 * math.sin(a))], WHITE, 2)
    p.line([(50, 54), (50, 26)], YELLOW, 3.2, False, 0.2)
    p.line([(50, 54), (51, 34)], WHITE, 3.6, False, 0.2)
    p.dot(50, 54, 3, YELLOW)
    p.line(sparkle_pts(86, 12, 9), YELLOW, 2, True, 0.2, YELLOW)
    return p.out()


# ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: #
# ---------- #
# | Spring | #
# ---------- #
def rain_cloud():
    p = Pic("spring-rain-cloud")
    pts = []
    for k in range(32):
        t = 2 * math.pi * k / 32
        bump = 1 + (0.22 * abs(math.sin(2.5 * t)) if math.sin(t) < 0.2 else 0)
        pts.append((50 + 38 * bump * math.cos(t), 38 + 20 * bump * min(math.sin(t), 0.75)))
    p.line(pts, WHITE, 3, True, 0.5, BLUE)
    for x, y in ((28, 70), (48, 78), (68, 70), (38, 90), (60, 92)):
        p.line([(x, y - 6), (x - 3, y + 2), (x, y + 4), (x + 3, y + 2)], BLUE, 2.2, True, 0.2, BLUE)
    return p.out()


def umbrella():
    p = Pic("spring-umbrella")
    canopy = [(8, 50)] + [(50 + 42 * math.cos(a), 50 - 38 * math.sin(a)) for a in [math.pi * k / 12 for k in range(12, -1, -1)]]
    canopy = list(reversed(canopy))
    scallop = [(92 - 84 * k / 16, 50 + 6 * abs(math.sin(math.pi * k / 4))) for k in range(17)]
    p.line(canopy[:-1] + scallop, PINK, 3, True, 0.5, PINK)
    p.line([(50, 12), (50, 84), (48, 92), (40, 92), (38, 86)], WHITE, 3, False, 0.4)
    p.line([(50, 12), (36, 50)], WHITE, 1.6, False, 0.3)
    p.line([(50, 12), (64, 50)], WHITE, 1.6, False, 0.3)
    return p.out()


def rainbow():
    p = Pic("spring-rainbow")
    for k, c in enumerate((RED, ORANGE, YELLOW, GREEN, BLUE, PURPLE)):
        r = 42 - 5 * k
        p.line(ring(50, 70, r, n=22, turn=0.5, start=math.pi), c, 4, False, 0.4)
    for cx in (14, 86):
        p.line(ring(cx, 72, 10, 7, n=14), WHITE, 2.6, True, 0.4, WHITE)
    return p.out()


def butterfly():
    p = Pic("spring-butterfly")
    for s in (-1, 1):
        p.line([(50, 46), (50 + s * 10, 22), (50 + s * 30, 12), (50 + s * 42, 22), (50 + s * 36, 44), (50, 50)], PURPLE, 2.8, True, 0.5, PURPLE)
        p.line([(50, 52), (50 + s * 32, 58), (50 + s * 34, 76), (50 + s * 18, 82), (50, 62)], PINK, 2.6, True, 0.5, PINK)
        p.dot(50 + s * 26, 28, 3.4, YELLOW)
        p.line([(50, 36), (50 + s * 8, 16), (50 + s * 12, 12)], WHITE, 1.6, False, 0.3)
    p.line([(50, 34), (50, 74)], DARK, 4, False, 0.3)
    return p.out()


def bird():
    p = Pic("spring-bird")
    body = [(18, 56), (24, 40), (40, 30), (58, 32), (70, 44), (88, 40), (78, 54), (66, 66), (44, 72), (26, 68)]
    p.line(body, BLUE, 3, True, 0.5, BLUE)
    p.line([(36, 50), (48, 44), (60, 48), (50, 58), (38, 58)], WHITE, 2.2, True, 0.4, WHITE)
    p.line([(18, 44), (8, 46), (18, 50)], ORANGE, 2.4, True, 0.2, ORANGE)
    p.dot(28, 42, 2.4, DARK)
    p.line([(40, 72), (38, 86)], ORANGE, 2)
    p.line([(52, 72), (52, 86)], ORANGE, 2)
    p.line([(10, 90), (90, 88)], BROWN, 3, False, 0.6)
    return p.out()


def nest():
    p = Pic("spring-nest")
    for cx, c in ((36, BLUE), (52, WHITE), (66, BLUE)):
        p.line(ring(cx, 48, 9, 12, n=16), c, 2.4, True, 0.3, c)
    bowl = [(8, 52), (20, 76), (50, 84), (80, 76), (92, 52), (50, 60)]
    p.line(bowl, BROWN, 3, True, 0.8, BROWN)
    for y in (62, 70):
        p.line([(18, y), (40, y + 4), (64, y + 2), (84, y - 2)], GOLD, 1.6, False, 1.2)
    return p.out()


def sprout():
    p = Pic("spring-sprout")
    p.line([(18, 78), (82, 78), (74, 96), (26, 96)], ORANGE, 3, True, 0.4, ORANGE)
    p.line([(14, 72), (86, 72), (86, 80), (14, 80)], ORANGE, 2.6, True, 0.3, ORANGE)
    p.line([(50, 72), (50, 50), (52, 34)], GREEN, 3, False, 0.4)
    p.line(leaf_pts(52, 40, 84, 22, 0.45), GREEN, 2.6, True, 0.5, GREEN)
    p.line(leaf_pts(50, 50, 18, 34, 0.45), GREEN, 2.6, True, 0.5, GREEN)
    return p.out()


def egg():
    p = Pic("spring-egg")
    pts = [(50 + 30 * math.cos(t), 54 + (40 if math.sin(t) > 0 else 44) * math.sin(t) * (1 - 0.0 * math.sin(t))) for t in
           [2 * math.pi * k / 30 for k in range(30)]]
    pts = [(x, y if y > 54 else 54 - (54 - y)) for x, y in pts]
    p.line(pts, PINK, 3, True, 0.5, PINK)
    p.line([(22, 46), (34, 40), (46, 46), (58, 40), (70, 46), (80, 40)], YELLOW, 2.6, False, 0.3)
    p.line([(20, 66), (80, 66)], BLUE, 2.6, False, 0.4)
    for x in (32, 50, 68):
        p.dot(x, 78, 2.6, PURPLE)
    return p.out()


def kite():
    p = Pic("spring-kite")
    k = [(56, 6), (80, 30), (56, 64), (34, 30)]
    p.line(dense(k, 10), YELLOW, 3, True, 0.5, YELLOW)
    p.line([(56, 6), (56, 64)], WHITE, 1.6, False, 0.2)
    p.line([(34, 30), (80, 30)], WHITE, 1.6, False, 0.2)
    tail = [(56, 64), (48, 74), (54, 82), (44, 90), (36, 96)]
    p.line(tail, WHITE, 1.8, False, 0.6)
    for x, y, c in ((50, 72, PINK), (50, 84, BLUE), (40, 94, GREEN)):
        p.line([(x - 5, y - 3), (x + 5, y + 3), (x + 5, y - 3), (x - 5, y + 3)], c, 2.2, True, 0.2, c)
    return p.out()


def watering_can():
    p = Pic("spring-watering-can")
    p.line([(22, 40), (66, 40), (70, 84), (18, 84)], BLUE, 3, True, 0.5, BLUE)
    p.line([(66, 56), (88, 30), (94, 30)], BLUE, 3, False, 0.4)
    p.line(ring(22, 60, 14, 18, n=16, turn=0.5, start=math.pi / 2), WHITE, 2.6, False, 0.4)
    for x, y in ((94, 40), (98, 50), (90, 52)):
        p.line([(x, y - 3), (x - 2, y + 2), (x + 2, y + 2)], BLUE, 1.8, True, 0.2, BLUE)
    p.line(ring(44, 62, 7, n=12), PINK, 2, True, 0.3, PINK)
    return p.out()


def ladybug():
    p = Pic("spring-ladybug")
    p.line(ring(52, 56, 30, 32), RED, 3, True, 0.5, RED)
    p.line(ring(52, 22, 13, 10, n=16), DARK, 2.6, True, 0.3, DARK)
    p.line([(52, 30), (52, 88)], DARK, 2.4, False, 0.3)
    for x, y in ((38, 46), (64, 48), (36, 68), (66, 70), (52, 78)):
        p.dot(x, y, 4, DARK)
    p.line([(46, 14), (38, 4)], DARK, 1.8)
    p.line([(58, 14), (66, 4)], DARK, 1.8)
    return p.out()


def rain_boots():
    p = Pic("spring-boots")
    for dx, c in ((0, YELLOW), (40, GREEN)):
        p.line([(10 + dx, 14), (34 + dx, 14), (34 + dx, 68), (52 + dx, 74), (52 + dx, 88), (10 + dx, 88)], c, 2.8, True, 0.4, c)
        p.line([(8 + dx, 14), (36 + dx, 14)], WHITE, 3, False, 0.3)
    p.line(ring(84, 30, 9, 4, n=14), BLUE, 2, True, 0.4, BLUE)
    return p.out()


# ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: #
# ---------- #
# | Summer | #
# ---------- #
def beach_ball():
    p = Pic("summer-beach-ball")
    p.line(ring(50, 50, 40), WHITE, 3, True, 0.5, WHITE)
    for a0, c in ((-1.9, RED), (0.2, BLUE), (2.3, YELLOW)):
        seg = [(50, 50)] + [(50 + 38 * math.cos(a0 + 0.9 * k / 6), 50 + 38 * math.sin(a0 + 0.9 * k / 6)) for k in range(7)]
        p.line(seg, c, 2.4, True, 0.3, c)
    p.dot(50, 50, 3, WHITE)
    return p.out()


def sunglasses():
    p = Pic("summer-sunglasses")
    for cx in (28, 72):
        p.line([(cx - 20, 38), (cx + 18, 38), (cx + 16, 60), (cx, 68), (cx - 16, 62)], DARK, 3, True, 0.4, DARK)
        p.line([(cx - 10, 44), (cx - 2, 44)], WHITE, 2, False, 0.2)
    p.line([(46, 42), (50, 38), (54, 42)], PINK, 3, False, 0.3)
    p.line([(8, 40), (2, 34)], PINK, 3)
    p.line([(92, 40), (98, 34)], PINK, 3)
    return p.out()


def ice_cream():
    p = Pic("summer-ice-cream")
    p.line([(30, 50), (70, 50), (50, 96)], GOLD, 3, True, 0.4, GOLD)
    for a, b in (((36, 58), (58, 78)), ((48, 54), (62, 64)), ((64, 58), (44, 82))):
        p.line([a, b], BROWN, 1.6, False, 0.2)
    p.line(ring(50, 42, 20, 14, n=20), PINK, 3, True, 0.6, PINK)
    p.line(ring(50, 22, 14, 12, n=18), WHITE, 3, True, 0.5, WHITE)
    p.line(ring(54, 6, 4.4, n=10), RED, 2, True, 0.2, RED)
    for x, y, c in ((40, 40, YELLOW), (58, 46, BLUE), (46, 22, PINK)):
        p.line([(x, y), (x + 4, y - 2)], c, 2.2, False, 0.1)
    return p.out()


def watermelon():
    p = Pic("summer-watermelon")
    arc = [(50 + 44 * math.cos(a), 30 + 50 * math.sin(a)) for a in [math.pi * k / 16 for k in range(17)]]
    p.line(arc, GREEN, 4, True, 0.5, GREEN)
    inner = [(50 + 38 * math.cos(a), 30 + 43 * math.sin(a)) for a in [math.pi * k / 16 for k in range(17)]]
    p.line(inner, RED, 2.6, True, 0.4, RED)
    for x, y in ((30, 44), (44, 56), (58, 54), (70, 42), (50, 40)):
        p.line([(x, y - 3), (x + 2, y + 3)], DARK, 2.6, False, 0.1)
    return p.out()


def sandcastle():
    p = Pic("summer-sandcastle")
    p.line([(8, 90), (92, 90)], GOLD, 3, False, 0.8)
    p.line(rect(22, 54, 78, 90, 10), GOLD, 3, True, 0.5, GOLD)
    for x0 in (14, 62):
        p.line(rect(x0, 36, x0 + 24, 90, 10), GOLD, 2.8, True, 0.4, GOLD)
        for k in range(3):
            p.line(rect(x0 + 8 * k, 30, x0 + 8 * k + 5, 36, 4), GOLD, 2, True, 0.2, GOLD)
    p.line([(42, 90), (42, 72), (50, 64), (58, 72), (58, 90)], BROWN, 2.4, True, 0.3, BROWN)
    p.line([(26, 30), (26, 10)], WHITE, 1.8, False, 0.2)
    p.line([(26, 10), (40, 15), (26, 20)], RED, 2.2, True, 0.2, RED)
    return p.out()


def wave():
    p = Pic("summer-wave")
    crest = [(4, 88), (14, 70), (28, 50), (44, 32), (62, 20), (80, 18), (92, 26), (94, 38), (86, 46), (76, 42), (74, 34),
             (66, 36), (60, 50), (62, 66), (72, 78), (96, 86), (96, 92), (4, 92)]
    p.line(crest, WHITE, 3, True, 0.5, BLUE)
    p.line([(20, 76), (34, 58), (50, 42), (66, 30), (80, 28)], WHITE, 1.6, False, 0.4)
    for x, y in ((84, 8), (94, 14), (70, 8)):
        p.dot(x, y, 1.8)
    return p.out()


def sailboat():
    p = Pic("summer-sailboat")
    p.line([(14, 70), (86, 70), (72, 86), (26, 86)], RED, 3, True, 0.4, RED)
    p.line([(50, 70), (50, 8)], BROWN, 2.6, False, 0.2)
    p.line([(54, 12), (84, 62), (54, 62)], WHITE, 2.8, True, 0.4, WHITE)
    p.line([(46, 22), (22, 62), (46, 62)], YELLOW, 2.6, True, 0.4, YELLOW)
    p.line([(4, 92), (20, 88), (36, 92), (52, 88), (68, 92), (84, 88), (96, 92)], BLUE, 2.4, False, 0.4)
    return p.out()


def popsicle():
    p = Pic("summer-popsicle")
    top = ring(50, 26, 22, 18, n=14, turn=0.5, start=math.pi)
    p.line(top + [(72, 70), (28, 70)], ORANGE, 3, True, 0.5, ORANGE)
    p.line([(28, 46), (72, 46)], PINK, 2.6, False, 0.3)
    p.line(rect(44, 70, 56, 94, 6), GOLD, 2.4, True, 0.2, GOLD)
    p.line([(36, 36), (38, 54)], WHITE, 2.2, False, 0.2)
    p.line([(64, 70), (66, 80), (62, 84)], ORANGE, 2, False, 0.2)
    return p.out()


def flip_flops():
    p = Pic("summer-flip-flops")
    for cx, c in ((32, PINK), (70, BLUE)):
        sole = [(cx + 14 * math.cos(t), 52 + 38 * math.sin(t) * (1.1 if math.sin(t) < 0 else 0.95)) for t in [2 * math.pi * k / 22 for k in range(22)]]
        p.line(sole, c, 2.8, True, 0.4, c)
        p.line([(cx - 12, 52), (cx, 26), (cx + 12, 52)], WHITE, 2.6, False, 0.3)
        p.dot(cx, 26, 2.6, YELLOW)
    return p.out()


def firefly_jar():
    p = Pic("summer-firefly-jar")
    jar = [(28, 26), (72, 26), (78, 40), (78, 86), (70, 94), (30, 94), (22, 86), (22, 40)]
    p.line(jar, WHITE, 3, True, 0.5, "#4A5A6E")
    p.line(rect(30, 12, 70, 26, 8), BROWN, 2.6, True, 0.3, BROWN)
    for x, y in ((40, 52), (60, 46), (50, 70), (66, 78), (34, 78)):
        p.dot(x, y, 5, YELLOW)
        p.dot(x, y, 2.2, WHITE)
    return p.out()


def sun_hat():
    p = Pic("summer-sun-hat")
    p.line(ring(50, 62, 46, 16, n=28), GOLD, 3, True, 0.6, GOLD)
    dome = ring(50, 58, 24, 26, n=14, turn=0.5, start=math.pi)
    p.line(dome, GOLD, 3, True, 0.5, GOLD)
    p.line([(26, 54), (50, 58), (74, 54)], PINK, 4, False, 0.3)
    p.line(ring(78, 52, 6, n=10), PINK, 2.2, True, 0.3, PINK)
    return p.out()


def lemonade():
    p = Pic("summer-lemonade")
    p.line([(24, 22), (76, 22), (70, 92), (30, 92)], WHITE, 3, True, 0.5, YELLOW)
    p.line([(26, 36), (74, 36)], WHITE, 1.8, False, 0.4)
    p.line([(60, 22), (72, 4), (80, 4)], PINK, 2.6, False, 0.2)
    p.line(ring(26, 24, 14, n=16, turn=0.5, start=math.pi), YELLOW, 2.6, True, 0.4, YELLOW)
    for x, y in ((40, 54), (56, 66), (44, 78)):
        p.line(rect(x, y, x + 9, y + 9, 5), WHITE, 1.6, True, 0.3, BLUE)
    return p.out()


# ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: #
# -------- #
# | Fall | #
# -------- #
def pumpkin_shape(p, face=False):
    for cx, rx in ((50, 18), (34, 18), (66, 18)):
        p.line(ring(cx, 58, rx, 30, n=20), ORANGE, 3, True, 0.5, ORANGE)
    p.line([(50, 30), (48, 16), (56, 8)], GREEN, 3, False, 0.3)
    if face:
        for x in (36, 64):
            p.line([(x - 7, 52), (x, 42), (x + 7, 52)], DARK, 2.2, True, 0.2, YELLOW)
        p.line([(30, 66), (38, 72), (44, 66), (50, 74), (56, 66), (62, 72), (70, 66), (60, 80), (40, 80)], DARK, 2.2, True, 0.3, YELLOW)
    else:
        p.line(leaf_pts(54, 20, 76, 12, 0.45), GREEN, 2.2, True, 0.3, GREEN)


def pumpkin():
    p = Pic("fall-pumpkin")
    pumpkin_shape(p)
    return p.out()


def jack():
    p = Pic("fall-jack-o-lantern")
    pumpkin_shape(p, True)
    return p.out()


def acorn():
    p = Pic("fall-acorn")
    nut = [(30, 46), (70, 46), (68, 66), (58, 84), (50, 92), (42, 84), (32, 66)]
    p.line(nut, BROWN, 3, True, 0.5, GOLD)
    cap = ring(50, 46, 24, 18, n=16, turn=0.5, start=math.pi)
    p.line(cap, BROWN, 3, True, 0.5, BROWN)
    p.line([(50, 28), (54, 16), (60, 12)], BROWN, 2.6, False, 0.2)
    for x in (36, 46, 56, 64):
        p.line([(x, 34), (x + 4, 44)], GOLD, 1.4, False, 0.2)
    return p.out()


def leaf_pile():
    p = Pic("fall-leaf-pile")
    p.line([(6, 88), (20, 64), (40, 54), (60, 52), (80, 62), (94, 88)], BROWN, 2.6, True, 0.8, BROWN)
    for (x0, y0, x1, y1), c in (((18, 76, 36, 62), RED), ((40, 64, 58, 50), YELLOW), ((60, 72, 80, 60), ORANGE),
                                ((30, 84, 50, 80), ORANGE), ((62, 86, 80, 82), RED), ((48, 60, 44, 40), RED)):
        p.line(leaf_pts(x0, y0, x1, y1, 0.42), c, 2.2, True, 0.4, c)
    for x0, y0, c in ((20, 20, ORANGE), (74, 30, YELLOW)):
        p.line(leaf_pts(x0, y0, x0 + 14, y0 + 8, 0.42), c, 2, True, 0.3, c)
    return p.out()


def apple():
    p = Pic("fall-apple")
    pts = [(50 + 36 * math.cos(t) * (1 - 0.12 * math.sin(t)), 56 + 34 * math.sin(t)) for t in [2 * math.pi * k / 30 for k in range(30)]]
    pts = [(x, y + (6 if abs(x - 50) < 8 and y < 40 else 0)) for x, y in pts]
    p.line(pts, RED, 3, True, 0.5, RED)
    p.line([(50, 26), (52, 10)], BROWN, 2.8, False, 0.2)
    p.line(leaf_pts(53, 16, 74, 10, 0.45), GREEN, 2.2, True, 0.3, GREEN)
    p.line([(30, 46), (34, 38)], WHITE, 2.2, False, 0.2)
    return p.out()


def crow():
    p = Pic("fall-crow")
    body = [(16, 44), (26, 34), (44, 36), (58, 50), (90, 52), (70, 62), (50, 66), (30, 60)]
    p.line(body, WHITE, 2.4, True, 0.5, DARK)
    p.line([(16, 40), (4, 44), (16, 48)], YELLOW, 2.2, True, 0.2, YELLOW)
    p.dot(24, 40, 2, YELLOW)
    p.line([(34, 50), (52, 46), (70, 54)], WHITE, 1.6, False, 0.4)
    for x in (40, 50):
        p.line([(x, 64), (x, 80), (x + 5, 82)], ORANGE, 2)
    p.line([(10, 82), (92, 80)], BROWN, 3, False, 0.6)
    return p.out()


def school_bus():
    p = Pic("fall-school-bus")
    p.line([(6, 30), (78, 30), (80, 48), (94, 52), (94, 76), (6, 76)], DARK, 2.8, True, 0.4, YELLOW)
    for x in (12, 28, 44, 60):
        p.line(rect(x, 36, x + 12, 50, 6), WHITE, 2, True, 0.2, BLUE)
    p.line([(6, 60), (94, 60)], DARK, 2, False, 0.3)
    for cx in (24, 74):
        p.line(ring(cx, 78, 8, n=14), DARK, 2.6, True, 0.3, DARK)
    p.dot(90, 66, 2.4, ORANGE)
    return p.out()


def pencil():
    p = Pic("fall-pencil")
    p.line([(14, 70), (64, 20), (80, 36), (30, 86)], YELLOW, 3, True, 0.4, YELLOW)
    p.line([(14, 70), (30, 86), (8, 92)], GOLD, 2.6, True, 0.3, GOLD)
    p.line([(10, 86), (14, 90), (8, 92)], DARK, 2.4, True, 0.1, DARK)
    p.line([(64, 20), (70, 14), (86, 30), (80, 36)], PINK, 2.6, True, 0.3, PINK)
    p.line([(60, 24), (76, 40)], WHITE, 2, False, 0.2)
    return p.out()


def turkey():
    p = Pic("fall-turkey")
    for k, c in enumerate((RED, ORANGE, YELLOW, ORANGE, RED)):
        a = math.pi + math.pi * (k + 0.5) / 5
        p.line(leaf_pts(50, 58, 50 + 40 * math.cos(a), 58 + 40 * math.sin(a), 0.38), c, 2.4, True, 0.4, c)
    p.line(ring(50, 64, 20, 22, n=20), BROWN, 3, True, 0.4, BROWN)
    p.line(ring(50, 42, 10, n=14), BROWN, 2.6, True, 0.3, BROWN)
    p.dot(46, 40, 1.8, DARK)
    p.dot(54, 40, 1.8, DARK)
    p.line([(47, 46), (53, 46), (50, 51)], YELLOW, 2, True, 0.1, YELLOW)
    p.line([(52, 48), (54, 56)], RED, 2.4, False, 0.1)
    for x in (42, 58):
        p.line([(x, 84), (x, 94), (x + 4, 96)], ORANGE, 2)
    return p.out()


def pie():
    p = Pic("fall-pie")
    p.line([(8, 62), (92, 62), (84, 84), (16, 84)], BROWN, 3, True, 0.4, GOLD)
    p.line(ring(50, 60, 42, 14, n=24, turn=0.5, start=math.pi), ORANGE, 3, True, 0.5, ORANGE)
    for k in range(10):
        x = 12 + 8.5 * k
        p.line(ring(x, 62, 4.6, 3.4, n=10, turn=0.5), GOLD, 2, False, 0.2)
    p.line(ring(50, 44, 8, 5, n=12), WHITE, 2.4, True, 0.5, WHITE)
    steam(p, 50, 34, 3, 12, 20)
    return p.out()


def cider():
    p = Pic("fall-cider")
    mug = [(24, 34), (70, 34), (66, 88), (28, 88)]
    p.line(dense(mug, 10), WHITE, 3, True, 0.5, ORANGE)
    p.line(ring(74, 60, 11, 13, n=18, turn=0.55, start=-1.6), WHITE, 3, False, 0.3)
    p.line([(38, 40), (44, 14)], BROWN, 3, False, 0.2)
    p.line(ring(56, 36, 8, 5, n=12), RED, 2.2, True, 0.3, RED)
    steam(p, 52, 26, 2, 12, 16)
    return p.out()


def scarecrow_hat():
    p = Pic("fall-scarecrow-hat")
    p.line(ring(50, 70, 46, 12, n=26), GOLD, 3, True, 0.6, GOLD)
    p.line([(26, 68), (32, 28), (50, 18), (68, 28), (74, 68)], BROWN, 3, True, 0.5, BROWN)
    p.line([(28, 56), (50, 60), (72, 56)], RED, 4, False, 0.3)
    for x in (14, 24, 76, 86):
        p.line([(x, 76), (x - 2, 92)], GOLD, 2, False, 0.4)
    p.line(rect(56, 34, 66, 44, 5), GOLD, 1.8, True, 0.3)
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
