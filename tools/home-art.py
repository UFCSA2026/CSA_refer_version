"""Draws the paper edge and crayon ring used by public/home.css. Run: python3 tools/home-art.py"""
import math, random
from pathlib import Path

art = Path(__file__).resolve().parent.parent / "public/art"
random.seed(26)

def tear(base, swing):
    """A torn edge that repeats sideways without a seam."""
    waves = [(n, random.uniform(0, 6.28), swing / n ** .7) for n in (2, 3, 5, 9)]
    points = [(x, base + sum(a * math.sin(2 * math.pi * n * x / 1200 + p) for n, p, a in waves) + (random.uniform(-1.3, 1.3) if 0 < x < 1200 else 0)) for x in range(0, 1201, 8)]
    return "M0 40V" + f"{points[0][1]:.1f}" + "".join(f"L{x} {y:.1f}" for x, y in points[1:]) + "V40Z"

random.seed(26); back = tear(13, 3.4)
random.seed(26); front = tear(19, 3.4)
(art / "torn-paper.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="34" viewBox="0 0 1200 34"><path fill="#e9e1cf" d="{back}"/><path fill="#fcfaf5" d="{front}"/></svg>\n')

def ring(turns, wobble, start):
    steps = int(turns * 40)
    out = []
    for i in range(steps + 1):
        a = start + i / 40 * 2 * math.pi
        grow = 1 - .05 * i / steps
        out.append(f"{110 + 101 * grow * math.cos(a) + random.uniform(-wobble, wobble):.1f} {48 + 40 * grow * math.sin(a) + random.uniform(-wobble, wobble):.1f}")
    return "M" + "L".join(out)

random.seed(8)
lines = "".join(f'<path stroke-width="{w}" stroke-opacity="{o}" d="{ring(1.12, .8, -2.5 + i * .03)}"/>' for i, (w, o) in enumerate([(3.4, .75), (1.6, .6), (1.1, .5)]))
(art / "crayon-ring.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 96" fill="none" stroke="#e8622a" stroke-linecap="round" stroke-linejoin="round">{lines}</svg>\n')
