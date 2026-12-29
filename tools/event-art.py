"""Draws the ink and watercolour pictures of the Events page as SVG files: python3 tools/event-art.py <folder>.
The site uses them as WebP, rendered from a browser at twice their size (public/art/*.webp)."""
import math, random, sys
R = random.Random(7)
out = sys.argv[1]
INK = "#7d5326"
HEAD = '''<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><defs>
<filter id="hand" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="3"/><feDisplacementMap in="SourceGraphic" scale="3.4"/></filter>
<filter id="wash" x="-30%" y="-30%" width="160%" height="160%"><feTurbulence type="fractalNoise" baseFrequency=".018" numOctaves="4" seed="8" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="26" result="d"/><feGaussianBlur in="d" stdDeviation="2.2" result="b"/><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="3" seed="5"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.7 -.1"/><feComposite in="b" operator="in"/></filter></defs>'''
def save(name, w, h, wash, ink):
    open(f"{out}/{name}.svg", "w").write(HEAD.format(w=w, h=h) + f'<g filter="url(#wash)">{wash}</g><g filter="url(#hand)" fill="none" stroke="{INK}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">{ink}</g></svg>')
L = lambda *p: "M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in p)
path = lambda d, **a: f'<path d="{d}"' + "".join(f' {k.replace("_", "-")}="{v}"' for k, v in a.items()) + "/>"
blob = lambda x, y, rx, ry, c, o: f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{c}" opacity="{o}"/>'
RED, OCHRE, SAGE, TEAL = "#cf5a3c", "#e0ad55", "#8fae86", "#7fa7a0"

def roof(x, y, w, h):
    """A tiled roof with lifted eaves. x is the middle, y the eaves."""
    a, t = w / 2, w * .3
    d = f"M{x-a} {y}Q{x-t-6} {y-h*.25} {x-t} {y-h}H{x+t}Q{x+t+6} {y-h*.25} {x+a} {y}Q{x+a*.7} {y-3} {x+a*.55} {y+3}H{x-a*.55}Q{x-a*.7} {y-3} {x-a} {y}Z"
    s = path(d, stroke_width=1.7)
    n = int(w / 7)
    for i in range(1, n):
        k = -1 + 2 * i / n
        s += path(f"M{x+k*t:.1f} {y-h+3:.1f}Q{x+k*(t+a)/2*.98:.1f} {y-h*.3:.1f} {x+k*a*.92:.1f} {y+1-abs(k)**4*2:.1f}", stroke_width=.7, opacity=.75)
    s += path(f"M{x-t-5} {y-h-3}H{x+t+5}M{x-t-5} {y-h-3}q-5-1-5-7M{x+t+5} {y-h-3}q5-1 5-7", stroke_width=1.8)
    return s
def lattice(x, y, w, h, n=3):
    s = path(f"M{x} {y}h{w}v{h}h{-w}Z")
    for i in range(1, n): s += path(f"M{x+w*i/n:.1f} {y}v{h}M{x} {y+h*i/n:.1f}h{w}", stroke_width=.7)
    return s + path(f"M{x+w*.33:.1f} {y+h*.33:.1f}h{w*.34:.1f}v{h*.34:.1f}h{-w*.34:.1f}Z", stroke_width=.9)
def lamp(x, y, s=1, line=14):
    return path(f"M{x} {y-line}V{y}") + f'<g transform="translate({x} {y}) scale({s})">' + path("M-5 0H5V3H-5ZM-5 20H5V23H-5ZM-5 3C-15 7-15 16-5 20M5 3C15 7 15 16 5 20M-2 3C-6 9-6 14-2 20M2 3C6 9 6 14 2 20M0 23v3M-2 26v9M0 26v11M2 26v9") + "</g>"
def cloud(x, y, s):
    return f'<g transform="translate({x} {y}) scale({s})">' + path("M-6 0H92M0-1c-9-9 2-20 12-15 0-13 20-17 27-6 8-11 28-6 27 7 12-2 17 10 9 14M12-16c7 2 9 11 1 12-6 0-7-8-1-7M39-22c10 1 12 15 1 16-8 0-9-10-1-10M66-15c6 2 6 10 0 10M20 6h50M36 11h22") + "</g>"
def burst(x, y, r, n):
    s = ""
    for i in range(n):
        t = 2 * math.pi * i / n + R.uniform(-.06, .06); q = r * R.uniform(.82, 1.08)
        s += path(f"M{x+r*.22*math.cos(t):.1f} {y+r*.22*math.sin(t):.1f}Q{x+q*.7*math.cos(t):.1f} {y+q*.7*math.sin(t)-2:.1f} {x+q*math.cos(t):.1f} {y+q*math.sin(t)+3:.1f}", stroke_width=.9)
        s += f'<circle cx="{x+q*1.1*math.cos(t):.1f}" cy="{y+q*1.1*math.sin(t)+4:.1f}" r="1.1" fill="{INK}" stroke="none"/>'
    return s
def water(x0, x1, y, rows):
    s = ""
    for r in range(rows):
        x = x0 + R.randint(0, 40)
        while x < x1:
            w = R.randint(16, 46); s += path(f"M{x} {y+r*8}q{w/4} -4 {w/2} 0t{w/2} 0", stroke_width=.9, opacity=round(.9 - r * .16, 2)); x += w + R.randint(12, 54)
    return s
def pine(x, y, s):
    d = path("M0 0C-3-22 10-34 2-58S14-92 8-112M3-52C-12-60-24-58-36-66M6-80C22-86 28-84 42-94M4-30C16-36 24-34 34-40", stroke_width=2)
    for cx, cy, w in [(-40, -68, 24), (46, -97, 24), (8, -118, 26), (38, -42, 18), (-14, -88, 17)]:
        for i in range(11):
            t = math.pi * (1 + i / 10); d += path(f"M{cx} {cy}L{cx+w*math.cos(t):.1f} {cy+w*.62*math.sin(t):.1f}", stroke_width=.8)
        d += path(f"M{cx-w} {cy}Q{cx} {cy+5} {cx+w} {cy}", stroke_width=.9)
    return f'<g transform="translate({x} {y}) scale({s})">{d}</g>'
def person(x, y, s, arm):
    d = "M0-27a4 4.500 0 1 0 .1 0M-4-17Q0-19 4-17L7 0H-7ZM-2 0V8M3 0V8" + ("M4-15 12-22" if arm else "M4-15 9-7")
    return f'<g transform="translate({x} {y}) scale({s})">{path(d)}{lamp(13, -20, .3, 3) if arm else ""}</g>'

def frieze():
    G = 408  # the ground
    w = blob(170, 330, 120, 46, RED, .3) + blob(180, 300, 70, 40, OCHRE, .4) + blob(395, 356, 80, 50, SAGE, .42) + blob(620, 384, 150, 22, TEAL, .42) + blob(625, 340, 90, 24, OCHRE, .32)
    w += blob(905, 340, 120, 52, RED, .32) + blob(905, 285, 66, 30, OCHRE, .42) + blob(1120, 360, 60, 44, SAGE, .42) + blob(1310, 320, 40, 82, RED, .3) + blob(1310, 270, 34, 40, OCHRE, .36) + blob(1480, 366, 74, 40, OCHRE, .32) + blob(1480, 330, 60, 18, RED, .34)
    w += blob(520, 170, 46, 44, OCHRE, .32) + blob(1130, 160, 38, 36, RED, .2) + blob(760, 236, 34, 32, RED, .2)
    s = ""
    # a two-storey hall
    s += roof(170, 336, 236, 34) + roof(170, 288, 160, 32) + path("M104 296V304M236 296V304M118 290V302M222 290V302M112 302H228")
    for x in (84, 122, 218, 256): s += path(f"M{x-3} 341V{G}M{x+3} 341V{G}M{x-7} {G-4}h14")
    s += lattice(132, 352, 34, 52, 4) + lattice(174, 352, 34, 52, 4) + path(f"M70 {G}H270M62 {G+6}H278M92 356h24M224 356h24M92 361h24M224 361h24") + lamp(103, 356, .62, 14) + lamp(237, 356, .62, 14) + path("M146 308h48v12h-48Z")
    s += pine(330, G, 1) + pine(420, G + 2, .8)
    # an arched bridge over water with strung lamps
    s += path(f"M480 {G}Q625 306 770 {G}M492 {G}Q625 324 758 {G}M572 {G+2}Q625 334 678 {G+2}M582 {G+2}Q625 346 668 {G+2}", stroke_width=1.6)
    pts = [(480 + 290 * k / 14, G - 2 * 51 * 2 * (k / 14) * (1 - k / 14)) for k in range(1, 14)]
    for x, y in pts: s += path(f"M{x:.1f} {y:.1f}V{y-17:.1f}")
    s += path("M" + "L".join(f"{x:.1f} {y-17:.1f}" for x, y in pts) + "M" + "L".join(f"{x:.1f} {y-9:.1f}" for x, y in pts), stroke_width=1.1)
    s += person(585, 353, 1, 1) + person(628, 349, 1, 0) + person(642, 349, .86, 1) + person(690, 358, 1, 0) + water(476, 776, 416, 3)
    # a theatre with an open stage
    s += roof(905, 320, 270, 40) + path("M848 278q57-30 114 0M862 282V276M948 282V276") + roof(905, 270, 110, 26)
    for x in (802, 846, 964, 1008): s += path(f"M{x-4} 326V384M{x+4} 326V384M{x-8} 384h16", stroke_width=1.4)
    s += path(f"M784 384H1026V{G}H784ZM784 391H1026M850 330q-2 32-10 52M860 330q-3 30-12 50M870 330q-6 26-16 44M960 330q2 32 10 52M950 330q3 30 12 50M940 330q6 26 16 44M850 330H960M850 336q14 10 27 0t28 0 28 0 27 0") + "".join(path(f"M{x} 394q8 10 16 0") for x in range(792, 1016, 17))
    s += person(890, 376, 1.12, 0) + person(922, 376, 1.12, 1) + lamp(824, 344, .72, 16) + lamp(986, 344, .72, 16)
    for i, x in enumerate(range(842, 976, 15)): s += path(f"M{x} {G+8}a5 5.500 0 1 1 .1 0M{x-8} {G+18}q8-13 16 0")
    s += pine(1100, G, 1.05) + pine(1160, G + 2, .72)
    # a pagoda
    for i, (y, wd) in enumerate([(372, 132), (330, 116), (290, 100), (252, 84), (216, 68)]):
        s += roof(1310, y, wd, 17); h = 21 if i else 30
        s += path(f"M{1310-wd*.27:.1f} {y+4}V{y+h}M{1310+wd*.27:.1f} {y+4}V{y+h}M{1310-wd*.3:.1f} {y+h}h{wd*.6:.1f}") + path(f"M1303 {y+h}V{y+10}q7-7 14 0V{y+h}")
        s += path(f"M{1310-wd/2+3} {y+1}v5M{1310+wd/2-3} {y+1}v5")
    s += path("M1310 199V166M1306 192h8M1305 186h10M1307 180h6M1308 174h4") + path(f"M1246 {G}H1374M1256 {G-6}H1364")
    # a lantern stall
    s += path(f"M1424 {G}V338M1536 {G}V338M1414 372H1546V{G}H1414ZM1420 379H1540V{G-5}H1420Z", stroke_width=1.4) + path("M1408 340 1424 316H1536L1552 340H1408")
    for i in range(8): s += path(f"M{1424+i*14} 316L{1408+i*18} 340q9 10 18 0", stroke_width=.9)
    for i, x in enumerate((1440, 1462, 1484, 1506, 1524)): s += lamp(x, 352 + i % 2 * 3, .5, 9)
    s += person(1482, 372, 1, 0) + person(1392, G - 8, 1.2, 1) + person(1572, G - 8, 1.1, 0)
    # the sky
    s += path("M476 170a44 44 0 1 0 88 0a44 44 0 1 0-88 0M484 170a36 36 0 1 0 72 0", stroke_width=1.1) + cloud(494, 206, .72) + burst(1130, 160, 40, 26) + burst(760, 236, 30, 22) + burst(1200, 214, 18, 16) + cloud(20, 220, .7) + cloud(1400, 236, .8)
    for x, y in [(300, 180), (322, 168), (346, 182), (930, 176), (952, 164)]: s += path(f"M{x} {y}q6-7 11 0q5-7 11 0")
    for x0, x1 in [(280, 470), (1030, 1240), (1380, 1410), (1552, 1596), (4, 56)]:
        x = x0
        while x < x1: s += path(f"M{x} {G+R.randint(-1,3)}q3-8 5-10M{x+4} {G}q2-6 6-8", stroke_width=.8); x += R.randint(11, 24)
    save("festival", 1600, 440, w, s)

def flower(x, y, r, c, rot=0, heart="#a33a1c"):
    p = f'<g transform="translate({x} {y}) rotate({rot})">'
    for i in range(5): p += f'<path transform="rotate({72*i})" d="M0 0C{-r*.75:.1f} {-r*.35:.1f} {-r*.55:.1f} {-r*1.1:.1f} 0 {-r}C{r*.55:.1f} {-r*1.1:.1f} {r*.75:.1f} {-r*.35:.1f} 0 0Z" fill="{c}" fill-opacity=".6" stroke-width="1"/>'
    for i in range(9): t = 2 * math.pi * i / 9; p += path(f"M0 0L{r*.42*math.cos(t):.1f} {r*.42*math.sin(t):.1f}", stroke=heart, stroke_width=.8) + f'<circle cx="{r*.48*math.cos(t):.1f}" cy="{r*.48*math.sin(t):.1f}" r="1" fill="{heart}" stroke="none"/>'
    return p + "</g>"
def sprigs():
    W, H = 260, 110
    branch = path("M262 14C232 20 220 34 190 34S150 58 118 56 84 72 52 70", stroke_width=3.4) + path("M190 34C176 22 168 20 150 20M150 50C140 66 132 74 116 82M222 28C214 44 210 52 200 66M92 62C84 52 74 48 60 48", stroke_width=1.9) + path("M214 33l4 5M172 40l5 4M130 58l3 5", stroke_width=1.2)
    buds = lambda c: "".join(f'<circle cx="{x}" cy="{y}" r="4.500" fill="{c}" fill-opacity=".75"/>' for x, y in [(48, 70), (56, 46), (112, 85), (146, 19), (197, 70)])
    save("spray-winter", W, H, blob(190, 40, 50, 22, "#d8624e", .3) + blob(110, 64, 46, 20, "#d8624e", .24), branch + buds("#c23b2c") + flower(180, 32, 15, "#d6452f", 10) + flower(134, 54, 17, "#dd5a45", 40) + flower(86, 66, 13, "#d6452f", 75) + flower(216, 48, 13, "#e27a66", 22) + flower(160, 66, 10, "#d6452f", 55))
    leaf = lambda x, y, a, c="#7f9f6d": f'<g transform="translate({x} {y}) rotate({a})"><path d="M0 0Q10-9 26 0 10 9 0 0ZM0 0H22" fill="{c}" fill-opacity=".55" stroke-width=".9"/></g>'
    save("spray-spring", W, H, blob(180, 40, 56, 24, "#ec9aa4", .4) + blob(100, 66, 50, 20, "#b8cf9f", .4), branch + "".join(leaf(*p) for p in [(150, 20, 190), (60, 48, 200), (116, 82, 140), (200, 66, 100), (72, 70, 40), (232, 22, 70), (166, 42, 60)]) + flower(188, 34, 17, "#f0a3ae", 10, "#b5556a") + flower(140, 52, 15, "#f3b4bc", 44, "#b5556a") + flower(94, 62, 16, "#f0a3ae", 70, "#b5556a") + flower(222, 34, 12, "#f3b4bc", 20, "#b5556a"))
    pad = lambda x, y, rx, ry: f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="#7fa57c" fill-opacity=".45"/>' + "".join(path(f"M{x} {y}L{x+rx*.93*math.cos(t):.1f} {y+ry*.93*math.sin(t):.1f}", stroke_width=.8) for t in [i * math.pi / 7 for i in range(14)])
    def lotus(x, y, s):
        p = f'<g transform="translate({x} {y}) scale({s})" fill="#f0a9b0" fill-opacity=".75">'
        for a in (-68, 68, -44, 44, -20, 20, 0): p += f'<path transform="rotate({a})" d="M0 0C-13-12-11-32 0-44 11-32 13-12 0 0ZM0-6V-34" stroke-width="1"/>'
        return p + "</g>"
    save("spray-summer", W, H, blob(170, 74, 74, 22, "#8fb792", .45) + blob(200, 46, 34, 24, "#f0a9b0", .4), path("M196 56C194 76 198 92 192 110M120 70C122 86 118 98 122 110M74 46C80 70 76 90 82 110", stroke_width=1.7) + pad(222, 82, 44, 15) + pad(122, 74, 48, 15) + pad(48, 92, 30, 9) + lotus(196, 58, 1) + lotus(74, 48, .5) + water(20, 250, 102, 1))
    fan = lambda x, y, a, s, c="#dfa53c": f'<g transform="translate({x} {y}) rotate({a}) scale({s})"><path d="M0 0V14M0 14C-12 18-20 26-22 36-14 40-8 34-1 38L0 30 1 38C8 34 14 40 22 36 20 26 12 18 0 14Z" fill="{c}" fill-opacity=".65"/>' + "".join(path(f"M0 15L{k} {36-abs(k)*.08:.1f}", stroke_width=.6) for k in (-17, -12, -7, 7, 12, 17)) + "</g>"
    save("spray-autumn", W, H, blob(186, 48, 60, 28, "#e6b04a", .4) + blob(100, 74, 50, 22, "#d98a3c", .26), branch + "".join(fan(*p) for p in [(190, 34, 12, 1), (150, 24, 60, .7), (150, 48, -14, 1), (222, 28, -8, .9), (116, 58, 24, .95), (84, 66, -18, .85, "#d98a3c"), (60, 48, 120, .7), (52, 70, 34, .7, "#d98a3c")]))
frieze(); sprigs()
