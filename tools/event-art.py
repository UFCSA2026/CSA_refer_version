"""Draws the ink and watercolour pictures of the Events page as SVG files: python3 tools/event-art.py <folder>.
The site uses them as WebP, rendered from a browser at twice their size (public/art/*.webp)."""
import json, math, os, random, sys, re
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
def over(name, w, h, ink):
    """The same spray without its washes and in solid colours, to lie over a photo."""
    mix = lambda m: 'fill="#' + "".join(f"{round(int(m[1][i:i+2], 16) * float(m[2]) + p * (1 - float(m[2]))):02x}" for i, p in zip((0, 2, 4), (255, 249, 236))) + '"'
    save(name + "-over", w, h, "", re.sub(r'fill="#(\w{6})" fill-opacity="([.\d]+)"', mix, ink))
def sprigs():
    def save(name, w, h, wash, ink): globals()["save"](name, w, h, wash, ink); over(name, w, h, ink)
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

def lanterns():
    """Painted silk lanterns: close bamboo ribs, slim wooden rings, a blossom in white and a long tassel."""
    W, H = 240, 400
    for name, rx, ry, light, mid, deep in [("a", 92, 78, "#e8795a", "#c23f2d", "#98291d"), ("b", 80, 92, "#eeb46c", "#cf7a33", "#a6521f"), ("c", 96, 70, "#7fa99f", "#4b7d76", "#2f5a57")]:
        cx, cy = 120, 142; top, foot = cy - ry, cy + ry; r = 34
        a = math.asin(r / rx); y0 = ry * math.cos(a)
        body = f"M{cx-r} {cy-y0:.1f}A{rx} {ry} 0 0 0 {cx-r} {cy+y0:.1f}H{cx+r}A{rx} {ry} 0 0 0 {cx+r} {cy-y0:.1f}Z"
        d = f'<defs><radialGradient id="g" cx=".44" cy=".42" r=".68"><stop stop-color="{light}"/><stop offset=".5" stop-color="{mid}"/><stop offset="1" stop-color="{deep}"/></radialGradient><filter id="silk" x="-6%" y="-6%" width="112%" height="112%"><feTurbulence type="fractalNoise" baseFrequency=".022 .03" numOctaves="4" seed="11" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5" result="d"/><feColorMatrix in="n" values="0 0 0 0 1 0 0 0 0 .93 0 0 0 0 .82 .7 0 0 0 -.26"/><feComposite in2="d" operator="in"/><feBlend in2="d" mode="screen"/></filter><filter id="glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="20"/></filter></defs>'
        d += f'<ellipse cx="{cx}" cy="{cy}" rx="{rx*.9}" ry="{ry*.9}" fill="{light}" opacity=".3" filter="url(#glow)"/><path d="{body}" fill="url(#g)" filter="url(#silk)"/>'
        line = f'<g filter="url(#hand)" fill="none" stroke-linecap="round" stroke-linejoin="round">'
        for i in range(-9, 10):
            k = math.sin(i / 9.6 * math.pi / 2); x = cx + k * r; b = cx + k * rx * 1.0
            q = (b - x) * 4 / 3
            line += path(f"M{x:.1f} {cy-y0:.1f}C{x+q:.1f} {cy-y0*.62:.1f} {x+q:.1f} {cy+y0*.62:.1f} {x:.1f} {cy+y0:.1f}", stroke="#4a150c", stroke_width=".8", opacity=f"{.36*(1-abs(k)**6*.75):.2f}")
        line += path(body, stroke="#6b2a16", stroke_width="1.3", opacity=".8")
        # slim rings
        for y, t in ((cy - y0, -1), (cy + y0, 1)):
            line += f'<path d="M{cx-r-3} {y:.1f}q{r+3} {5} {2*r+6} 0v{7*t}q{-r-3} {5} {-2*r-6} 0Z" fill="#6a3b22" stroke="#43210f" stroke-width="1"/>' + path(f"M{cx-r} {y+3.4*t:.1f}q{r} 5 {2*r} 0", stroke="#dcb876", stroke_width="1.5")
        # hanger
        hy = cy - y0 - 7
        line += path(f"M{cx} 0V{hy-20:.1f}M{cx} {hy-20:.1f}C{cx-8} {hy-13:.1f} {cx-20} {hy-8:.1f} {cx-23} {hy+1:.1f}M{cx} {hy-20:.1f}C{cx+8} {hy-13:.1f} {cx+20} {hy-8:.1f} {cx+23} {hy+1:.1f}", stroke="#8c2a1c", stroke_width="2") + f'<circle cx="{cx}" cy="{hy-20:.1f}" r="4" fill="#dcb876" stroke="#7d5326" stroke-width="1"/>'
        # knot, bead and tassel
        fy = cy + y0 + 9
        line += path(f"M{cx} {fy:.1f}v12", stroke="#a5301f", stroke_width="2.2") + f'<circle cx="{cx}" cy="{fy+17:.1f}" r="5.500" fill="#7fa79a" stroke="#3f6a60" stroke-width="1"/>' + path(f"M{cx} {fy+23:.1f}v5", stroke="#a5301f", stroke_width="2.2")
        ky = fy + 38
        for u in (-1, 1): line += path(f"M{cx} {ky-9:.1f}c{u*7} -5 {u*17} 1 {u*12} 9 {u*-3} 6 {u*-9} 5 {u*-12} 9M{cx} {ky-9:.1f}c{u*5} 6 {u*10} 5 {u*14} 9", stroke="#b5392a", stroke_width="2.1")
        ty = ky + 10
        line += path(f"M{cx} {ky+4:.1f}V{ty+4:.1f}", stroke="#b5392a", stroke_width="2.2") + f'<path d="M{cx-5} {ty+3:.1f}h10l1.500 9h-13Z" fill="#dcb876" stroke="#7d5326" stroke-width=".9"/>'
        for i in range(-7, 8):
            e = 68 - abs(i) * 1.1 + R.uniform(-3, 3); line += path(f"M{cx+i*.8:.1f} {ty+12:.1f}q{i*.75:.1f} {e*.5:.1f} {i*.95+R.uniform(-.6,.6):.1f} {e:.1f}", stroke=R.choice(["#a5301f", "#c04a35", "#8c2a1c"]), stroke_width="1")
        # blossoms painted in white at the shoulder and the foot
        IV = "#fff1da"
        def bloom(x, y, q, o=.85):
            p = f'<g transform="translate({x} {y})" stroke="{IV}" opacity="{o}">'
            for j in range(5): p += f'<path transform="rotate({72*j+8})" d="M0 0C{-q*.7:.1f} {-q*.3:.1f} {-q*.5:.1f} {-q} 0 {-q}C{q*.5:.1f} {-q} {q*.7:.1f} {-q*.3:.1f} 0 0" fill="{IV}" fill-opacity=".42" stroke-width=".9"/>'
            return p + "".join(f'<circle cx="{q*.42*math.cos(j):.1f}" cy="{q*.42*math.sin(j):.1f}" r=".8" fill="{IV}" stroke="none"/>' for j in range(6)) + "</g>"
        by = cy + ry * .48
        line += path(f"M{cx-54} {by-22:.1f}q22 24 52 24 26 1 48-12M{cx-32} {by-4:.1f}q-2 8-10 11M{cx+14} {by+1:.1f}q8 8 18 7", stroke=IV, stroke_width="1.5", opacity=".72") + bloom(cx - 34, by - 3, 11) + bloom(cx - 4, by + 4, 13) + bloom(cx + 28, by - 2, 9.500) + "".join(f'<circle cx="{cx+x}" cy="{by+y:.1f}" r="2.400" fill="{IV}" opacity=".8"/>' for x, y in [(-55, -24), (47, -11), (33, 8), (-43, 8)])
        open(f"{out}/lantern-{name}.svg", "w").write(HEAD.format(w=W, h=H).replace('scale="3.4"', 'scale="2.200"') + d + line + "</g></svg>")

def icons():
    """The picture of each kind of event: its plain drawing in tools/event-icons.json, inked and washed."""
    for key, d in json.load(open(os.path.join(os.path.dirname(__file__), "event-icons.json"))).items():
        f = '<defs><filter id="tint" x="-15%" y="-15%" width="130%" height="130%"><feTurbulence type="fractalNoise" baseFrequency=".022" numOctaves="4" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="13" result="d"/><feColorMatrix in="d" values=".62 .13 .05 0 .19 .08 .66 .05 0 .17 .06 .15 .52 0 .17 0 0 0 1 0" result="c"/><feColorMatrix in="n" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.5 0 0 0 .02" result="m"/><feComposite in="c" in2="m" operator="in"/><feGaussianBlur stdDeviation=".7"/></filter><filter id="pen" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="3" seed="6"/><feDisplacementMap in="SourceGraphic" scale="4.500"/></filter></defs>'
        ink = f'<style>.i *{{stroke:{INK};stroke-width:.42px;fill:none;stroke-linecap:round;stroke-linejoin:round}}</style>'
        open(f"{out}/event-{key}.svg", "w").write(HEAD.format(w=280, h=280) + f + ink + f'<g filter="url(#tint)"><g transform="translate(20 20) scale(5)">{d}</g></g><g filter="url(#pen)"><g class="i" transform="translate(20 20) scale(5)">{d}</g></g></svg>')

def bust(x, y, s, c, headset=False, back=False):
    """Head and shoulders; seen from behind when back."""
    d = f'<g transform="translate({x} {y}) scale({s})">' + f'<path d="M-24 40C-24 18-14 10 0 10S24 18 24 40Z" fill="{c}" fill-opacity=".5"/><path d="M-9 -6C-10 6-5 13 0 13S10 6 9-6 5-18 0-18-8-15-9-6Z" fill="#f7e4cf"/>'
    short = back and R.random() < .5
    hair = "M-10-6C-13-18-7-25 0-25S13-18 10-6C8-2-8-2-10-6Z" if short else "M-10-2C-13-18-6-25 1-24S13-15 10-2C9-9 6-12 2-13-3-11-8-10-10-2Z" if not back else "M-10 2C-14-16-7-25 0-25S14-16 10 2C8 10-8 10-10 2Z"
    d += f'<path d="{hair}" fill="#4a3325" fill-opacity=".85"/>'
    if headset: d += path("M-11-4C-12-22-6-28 0-28S12-22 11-4", stroke_width=1.8) + '<rect x="-14" y="-7" width="5" height="10" rx="2" fill="#7d5326"/><rect x="9" y="-7" width="5" height="10" rx="2" fill="#7d5326"/>' + path("M-11 3Q-8 10-2 9")
    if not back and not headset: d += path("M-4-3h1M4-3h1M-2 5q2 2 4 0")
    if headset: d += path("M-4-2h1.500M3-2h1.500M-1 6h3")
    return d + "</g>"
def crowd(y, n, W, sticks):
    s = ""
    for i in range(n):
        x = (i + .5) * W / n + R.uniform(-8, 8); k = R.uniform(1, 1.18); yy = y + R.uniform(-6, 8)
        if sticks and i % 2 == 0:
            c = R.choice(["#d8624e", "#e0ad55", "#7fa7a0"]); t = R.uniform(-12, 12)
            s += f'<g transform="translate({x+24:.1f} {yy-6:.1f}) rotate({t:.1f})"><path d="M-3 22V-6M3 22V-6" /><rect x="-3" y="-38" width="6" height="32" rx="3" fill="{c}" fill-opacity=".7"/></g>'
        s += bust(round(x, 1), round(yy, 1), round(k, 2), R.choice(["#a98768", "#8d9c8a", "#b0725c", "#98866a"]), back=True)
    return s
def note(x, y, s, r=0): return f'<g transform="translate({x} {y}) rotate({r}) scale({s})">' + '<path d="M0 0a6 4.500-20 1 0 .1 0M6-1V-30Q12-22 18-20 20-14 15-8" /><ellipse cx="0" cy="4" rx="6" ry="4.500" transform="rotate(-20)" fill="#7d5326" fill-opacity=".6"/></g>'
def stage(W, G):
    """Curtains, a beam with a valance and hanging lanterns, and boards."""
    s = path(f"M20 34H{W-20}V52H20ZM20 58H{W-20}", stroke_width=1.7)
    n = 13; w = (W - 40) / n
    for i in range(n): x = 20 + i * w; s += f'<path d="M{x:.1f} 58Q{x+w/2:.1f} 104 {x+w:.1f} 58Z" fill="#cf5a3c" fill-opacity=".34"/>' + path(f"M{x+w*.3:.1f} 60q4 12 {w*.12:.1f} 18M{x+w*.7:.1f} 60q-4 12-{w*.12:.1f} 18", stroke_width=.8)
    for u, x0 in ((1, 20), (-1, W - 20)):
        s += f'<path d="M{x0} 58H{x0+u*96}Q{x0+u*92} 190 {x0+u*40} 272 {x0+u*62} 340 {x0+u*58} {G}H{x0}Z" fill="#cf5a3c" fill-opacity=".38"/>'
        for k in (18, 36, 54, 74): s += path(f"M{x0+u*k} 62Q{x0+u*k*.98} 190 {x0+u*k*.42:.1f} 272 {x0+u*k*.66:.1f} 340 {x0+u*k*.6:.1f} {G-4}", stroke_width=.9)
        s += path(f"M{x0} 268Q{x0+u*22} 280 {x0+u*42} 268M{x0} 276Q{x0+u*22} 288 {x0+u*42} 276", stroke="#b8872f", stroke_width=2.4) + path(f"M{x0+u*40} 274l{u*3} 26M{x0+u*40} 274l{u*8} 24M{x0+u*40} 274l{u*-2} 25", stroke="#b8872f", stroke_width=1.4)
    s += path(f"M20 {G}H{W-20}M20 {G+9}H{W-20}M20 {G+30}H{W-20}", stroke_width=1.5)
    for i in range(18): x = 34 + i * (W - 68) / 17; s += path(f"M{x:.1f} {G+13}h20v12h-20Z" if i < 17 else "", stroke_width=.7)
    return s
PAPER = '<rect width="{0}" height="{1}" fill="#fbf4e6"/>'
def singers():
    W, H, G = 800, 630, 452
    w = blob(400, 250, 168, 164, OCHRE, .62) + blob(90, 240, 90, 200, RED, .42) + blob(710, 240, 90, 200, RED, .42) + blob(400, 470, 330, 30, OCHRE, .5) + blob(400, 70, 380, 34, RED, .36) + blob(200, 560, 190, 60, TEAL, .4) + blob(600, 560, 190, 60, SAGE, .42)
    s = stage(W, G) + path("M262 250a138 138 0 1 0 276 0a138 138 0 1 0-276 0M274 250a126 126 0 1 0 252 0", stroke_width=1.2) + cloud(262, 372, 1) + cloud(470, 384, .86)
    for x, k in ((206, 1.5), (250, 1.1), (594, 1.5), (550, 1.1)): s += f'<ellipse cx="{x}" cy="{128+11*k}" rx="{12*k}" ry="{9*k}" fill="#cf5a3c" fill-opacity=".6" stroke="none"/>' + lamp(x, 128, k, 70)
    # the singer
    s += '<path d="M352 448C356 384 366 338 378 306 366 326 352 340 338 352L326 336C344 316 356 286 376 270 388 262 412 262 424 270 438 280 448 300 462 306L456 325C440 322 430 314 422 304 434 340 446 388 450 448Z" fill="#c23f2d" fill-opacity=".62" stroke-width="1.700"/>'
    s += path("M389 268 401 292 413 268M401 292V448M378 306Q400 318 422 304M366 350Q400 366 434 350M360 400Q374 408 384 448M440 400Q428 410 420 448M392 330q9 6 18 0", stroke_width=1) + path("M384 312Q401 322 418 311", stroke="#b8872f", stroke_width=2.6)
    s += '<path d="M392 254V268Q401 276 410 268V254Z" fill="#f7e4cf"/><path d="M380 226C378 248 388 262 401 262S424 248 422 226 414 200 401 200 382 206 380 226Z" fill="#f7e4cf"/><path d="M378 236C368 204 384 184 403 186 426 186 434 208 424 238 422 222 414 214 404 210 396 218 384 220 378 236Z" fill="#4a3325" fill-opacity=".88"/><path d="M390 186C384 170 404 162 410 176 416 180 412 188 406 189Z" fill="#4a3325" fill-opacity=".88"/>' + path("M414 176 430 166M430 166l4 9M430 166l-1 11", stroke="#b8872f", stroke_width=1.8) + path("M388 230q4-3 8 0M406 230q4-3 8 0M401 234l-2 8h4M395 249q6 7 12 0-6-3-12 0", stroke_width=1.3)
    s += '<path d="M326 336q-9 3-10 12 5 6 14 5l8-2Z" fill="#f7e4cf"/><path d="M456 325l6-19q10 0 13 7-3 10-12 13Z" fill="#f7e4cf"/>'
    # the microphone on its stand
    s += '<path d="M334 448 340 296" stroke-width="3.200"/><path d="M308 448q26-9 52 0" stroke-width="2.400"/><path d="M336 298 350 268 360 272 346 302Z" fill="#7d5326" fill-opacity=".7"/><ellipse cx="359" cy="256" rx="13" ry="16" transform="rotate(24 359 256)" fill="#e0ad55" fill-opacity=".9"/>' + path("M349 248l19 8M347 256l19 9M354 241l16 8M363 241l-14 29M370 249l-12 24", stroke_width=.8)
    s += note(230, 262, 1.5, -8) + note(560, 236, 1.7, 8) + note(512, 176, 1.1, -10) + note(292, 178, 1.1, 12) + burst(180, 330, 20, 14) + burst(622, 322, 24, 16)
    s += crowd(532, 9, W, True) + crowd(596, 8, W, False)
    save("singers", W, H, PAPER.format(W, H) .replace("rect", "rect x='-60' y='-60'").replace(f'width="{W}" height="{H}"', f'width="{W+120}" height="{H+120}"') + w, s)
def esports():
    W, H, G = 800, 630, 452
    w = blob(232, 300, 150, 130, RED, .5) + blob(568, 300, 150, 130, TEAL, .66) + blob(400, 210, 110, 126, OCHRE, .7) + blob(400, 470, 340, 30, OCHRE, .46) + blob(400, 70, 380, 34, RED, .34) + blob(400, 580, 380, 50, SAGE, .42)
    s = stage(W, G)
    # a hanging scroll with the trophy
    s += '<path d="M306 104H494V392H306Z" fill="#fdf7ea" fill-opacity=".8" stroke-width="1.700"/>' + path("M316 114H484V382H316ZM298 98H502V106H298ZM298 390H502V398H298ZM294 97v10M506 97v10M294 389v10M506 389v10M400 60 340 98M400 60 460 98", stroke_width=1.3) + burst(400, 214, 84, 34)
    s += '<path d="M352 160H448C448 224 432 258 408 266V300H392V266C368 258 352 224 352 160Z" fill="#e0ad55" fill-opacity=".95" stroke-width="1.900"/><path d="M352 172C322 168 320 214 362 230M448 172C478 168 480 214 438 230M360 180C338 178 336 208 366 218M440 180C462 178 464 208 434 218" stroke-width="1.700"/><path d="M374 300H426L434 318H366ZM358 318H442V342H358Z" fill="#b8872f" fill-opacity=".7"/><ellipse cx="400" cy="160" rx="48" ry="8" fill="#f6dca3"/>' + path("M364 178Q366 220 382 246M374 178Q374 214 386 240M388 306h24M372 326h56v10h-56Z", stroke_width=.9) + flower(400, 208, 19, "#cf5a3c") + cloud(326, 374, .56) + cloud(424, 374, .56)
    for u, c in ((-1, "#cf5a3c"), (1, "#5f9690")):
        for i, dx in enumerate((124, 194, 264)):
            x = 400 + u * dx; s += bust(x, 330 + i * 4, 1.22, c, headset=True)
        a, b = 400 + u * 88, 400 + u * 306; l = min(a, b)
        s += f'<path d="M{l} 392H{l+218}V{G}H{l}Z" fill="{c}" fill-opacity=".34" stroke-width="1.600"/><path d="M{l-6} 384H{l+224}V393H{l-6}Z" fill="#fbf4e6"/>' + path(f"M{l+10} 402H{l+208}V{G-8}H{l+10}Z", stroke_width=.8) + cloud(l + 72, 436, .84)
        for i, dx in enumerate((124, 194, 264)):
            x = 400 + u * dx; s += f'<path d="M{x-25} 350H{x+25}V380H{x-25}Z" fill="#fdf7ea" stroke-width="1.500"/>' + path(f"M{x-21} 354H{x+21}V376H{x-21}ZM{x-5} 380v4h10v-4") + f'<circle cx="{x}" cy="365" r="5" fill="{c}" fill-opacity=".6"/>'
        # team banners
        x = 400 + u * 194; s += f'<path d="M{x-32} 118H{x+32}V232L{x} 214 {x-32} 232Z" fill="{c}" fill-opacity=".55" stroke-width="1.500"/>' + path(f"M{x-40} 114H{x+40}M{x-27} 124H{x+27}V223L{x} 208 {x-27} 223ZM{x} 60V114", stroke_width=1)
    # a tiger and a crane's wing stand for the teams
    s += path("M190 162q-3-14 6-17 5 5 10 5t10-5q9 3 6 17 2 18-16 24-18-6-16-24ZM200 165h3M209 165h3M203 175q3 3 6 0M206 150v6M200 150l2 5M212 150l-2 5M191 168l6 1M221 168l-6 1", stroke_width=1.6) + path("M578 188q-8-16 6-30 12-12 30-12-4 8-10 10 8-1 12-3-4 9-13 12 7 0 10-1-5 9-14 10 5 1 7 1-8 11-28 13ZM584 182q6-14 20-22", stroke_width=1.6)
    for i in range(34): x, y = R.uniform(120, 680), R.uniform(112, 330); s += "" if 296 < x < 504 else f'<path transform="translate({x:.0f} {y:.0f}) rotate({R.randint(0,180)})" d="M0 0h7v4H0Z" fill="{R.choice([RED, OCHRE, SAGE, TEAL])}" fill-opacity=".7" stroke-width=".6"/>'
    s += crowd(540, 10, W, False) + crowd(600, 9, W, False)
    save("esports", W, H, PAPER.format(W, H).replace("rect", "rect x='-60' y='-60'").replace(f'width="{W}" height="{H}"', f'width="{W+120}" height="{H+120}"') + w, s)

def town():
    """Gainesville at the foot of the page: Century Tower, brick halls, palms, mossy oaks, a Chinese gate and a gator."""
    W, H, G = 2000, 300, 284
    w = s = ""
    def gable(x, wd, h, floors, bays, c=RED):
        nonlocal w, s
        w += blob(x + wd / 2, G - h * .5, wd * .5, h * .56, c, .42)
        s += path(f"M{x} {G}V{G-h}H{x+wd}V{G}M{x-6} {G-h}H{x+wd+6}L{x+wd-14} {G-h-26}H{x+14}Z", stroke_width=1.5)
        for i in range(int(wd // 9)): s += path(f"M{x+16+i*9*(wd-32)/wd:.1f} {G-h-25}L{x+i*9+2} {G-h-1}", stroke_width=.6, opacity=.7)
        m = x + wd / 2; s += f'<path d="M{m-24} {G-h}V{G-h-20}L{m} {G-h-46} {m+24} {G-h-20}V{G-h}Z" fill="#fcf6ea" stroke-width="1.500"/>' + path(f"M{m-7} {G-h-4}v-14q7-8 14 0v14Z")
        for f in range(floors):
            for b in range(bays):
                x0 = x + (b + .5) * wd / bays - 5; y0 = G - h + 12 + f * (h - 12) / floors
                if f == floors - 1 and abs(x0 + 5 - m) < 14: continue
                s += path(f"M{x0:.1f} {y0+17:.1f}V{y0+4:.1f}q5-6 10 0V{y0+17:.1f}ZM{x0+5:.1f} {y0+2:.1f}v15M{x0:.1f} {y0+10:.1f}h10", stroke_width=.8)
        s += path(f"M{m-10} {G}v-24q10-11 20 0v24M{m} {G}v-29")
        for i in range(14): bx, by = x + R.uniform(6, wd - 16), G - R.uniform(4, h - 8); s += path(f"M{bx:.0f} {by:.0f}h8M{bx+4:.0f} {by+3:.0f}h7", stroke_width=.5, opacity=.6)
    gable(70, 230, 92, 3, 9); gable(720, 200, 84, 2, 8, OCHRE); gable(1530, 250, 90, 3, 10)
    # Century Tower
    x = 480; w += blob(x + 30, 170, 40, 130, RED, .46)
    s += path(f"M{x} {G}V74H{x+60}V{G}M{x+9} {G}V74M{x+51} {G}V74M{x-3} 74H{x+63}M{x-1} 74V56H{x+61}V74M{x} 56l5-22 5 22M{x+50} 56l5-22 5 22M{x+20} 56l10-32 10 32", stroke_width=1.5)
    for y in (88, 134, 180): s += path(f"M{x+16} {y+38}V{y+6}q5.500-9 11 0V{y+38}ZM{x+33} {y+38}V{y+6}q5.500-9 11 0V{y+38}ZM{x+21.5} {y}v38M{x+38.5} {y}v38") + path(f"M{x+9} {y+43}H{x+51}", stroke_width=.8)
    for i in range(30): s += path(f"M{x+R.uniform(11,42):.0f} {R.uniform(80,276):.0f}h7", stroke_width=.5, opacity=.55)
    s += path(f"M{x+20} {G}v-34q10-12 20 0v34")
    # the stadium
    w += blob(1200, 252, 120, 40, OCHRE, .5) + blob(1200, 240, 100, 20, RED, .24)
    s += path(f"M1080 {G}Q1088 206 1204 202T1330 {G}M1094 246Q1200 216 1316 246M1088 262Q1200 236 1322 262", stroke_width=1.5) + "".join(path(f"M{1100+i*17} {G}v-{18+math.sin(i/12*math.pi)*8:.0f}q5-6 10 0V{G}", stroke_width=.9) for i in range(13))
    for px in (1104, 1308): s += path(f"M{px} 238V176M{px-9} 176h18v9h-18ZM{px-3} 176v9M{px+3} 176v9")
    # the gate
    w += blob(1010, 226, 80, 50, RED, .34)
    s += roof(1010, 212, 150, 22) + path(f"M952 {G}V218M962 {G}V218M1058 {G}V218M1068 {G}V218M946 228H1074M946 236H1074M986 228v8M1034 228v8M946 {G}h22M1052 {G}h22", stroke_width=1.5) + lamp(984, 250, .6, 13) + lamp(1036, 250, .6, 13)
    def palm(x, h, s0=1):
        nonlocal w, s
        t = G - h; w += blob(x + 3, t, 38 * s0, 24 * s0, SAGE, .62); s += path(f"M{x-4} {G}Q{x+3} {G-h*.5} {x} {t}M{x+5} {G}Q{x+9} {G-h*.5} {x+5} {t}", stroke_width=1.4)
        for i in range(int(h // 9)): s += path(f"M{x-2} {G-8-i*9}q5 3 9 0", stroke_width=.6)
        for a in (-172, -150, -122, -90, -58, -30, -8):
            r = math.radians(a); L = 40 * s0; ex, ey = x + 2 + L * math.cos(r), t + L * .6 * math.sin(r) + 12; mx, my = x + 2 + L * .62 * math.cos(r), t + L * .95 * math.sin(r) - 3
            s += path(f"M{x+2} {t}Q{mx:.1f} {my:.1f} {ex:.1f} {ey:.1f}", stroke_width=1.2)
            for k in range(2, 9):
                q = k / 9; bx = (1-q)**2*(x+2) + 2*q*(1-q)*mx + q*q*ex; b_y = (1-q)**2*t + 2*q*(1-q)*my + q*q*ey; s += path(f"M{bx:.1f} {b_y:.1f}l{3*math.cos(r):.1f} {9*s0:.1f}", stroke_width=.6)
    def oak(x, k):
        nonlocal w, s
        w += blob(x, G - 82 * k, 72 * k, 36 * k, SAGE, .7) + blob(x - 30 * k, G - 70 * k, 44 * k, 26 * k, "#6f9468", .4)
        s += path(f"M{x-10*k} {G}Q{x-3*k} {G-26*k} {x-6*k} {G-44*k}Q{x-22*k} {G-60*k} {x-44*k} {G-62*k}M{x+11*k} {G}Q{x+4*k} {G-26*k} {x+7*k} {G-44*k}Q{x+22*k} {G-60*k} {x+46*k} {G-64*k}M{x-1*k} {G-46*k}Q{x} {G-66*k} {x+4*k} {G-84*k}", stroke_width=1.6)
        d = f"M{x-74*k:.0f} {G-58*k:.0f}"
        for ax, ay in [(-84, -78), (-62, -100), (-34, -114), (-2, -122), (32, -114), (60, -100), (82, -78), (74, -58)]: d += f"Q{x+(ax*1.16)*k:.0f} {G+(ay*1.1-2)*k:.0f} {x+ax*k:.0f} {G+ay*k:.0f}"
        s += path(d, stroke_width=1.3) + "".join(path(f"M{x+R.uniform(-60,56)*k:.0f} {G-R.uniform(66,106)*k:.0f}q5-7 10 0t9 0", stroke_width=.8) for _ in range(16)) + "".join(path(f"M{x+i*k:.0f} {G-58*k:.0f}q3 {8*k:.0f}-1 {R.uniform(12,24)*k:.0f}", stroke_width=.7) for i in range(-66, 70, 9))
    for a in ((18, 1.1), (368, .95), (1430, 1), (1850, 1.05), (1985, 1.1)): oak(*a)
    for a in ((430, 128, 1), (590, 150, 1.1), (636, 104, .86), (900, 116, .9), (1348, 126, 1), (1802, 120, .95), (690, 88, .8)): palm(*a)
    # the gator strolls with a lantern
    gx = 862
    w += blob(gx + 578, 288, 60, 9, SAGE, .7)
    s += f'<g transform="translate({gx+500} 262) scale(.92)"><path d="M0 24C16 20 28 6 48 4 66 0 88 2 100 6 106 0 114 0 118 5 132 6 146 9 152 12 154 16 150 18 146 18L118 20C112 25 104 26 98 26L101 33H91L87 27H54L56 33H46L41 25C28 28 12 28 0 24Z" fill="#8fae86" stroke-width="1.600"/><path d="M120 13h26M124 13l2 3 2-3M131 13l2 3 2-3M138 13l2 3 2-3M112 5h1M46 5l4-5 4 4 4-5 5 4 5-5 5 5 5-4 5 5M22 15l4-5 4 2 4-5 5 2" stroke-width="1.100"/></g>'
    s += path(f"M{gx+596} 268Q{gx+610} 246 {gx+622} 234") + f'<ellipse cx="{gx+622}" cy="244" rx="8" ry="6.500" fill="#cf5a3c" fill-opacity=".8" stroke="none"/>' + lamp(gx + 622, 236, .62, 3)
    s += cloud(300, 60, .8) + cloud(860, 96, .66) + cloud(1640, 76, .84) + "".join(path(f"M{a} {b}q6-7 11 0q5-7 11 0") for a, b in [(200, 50), (224, 40), (1190, 120), (1214, 110), (1440, 60)])
    xx = -4
    while xx < W: s += path(f"M{xx} {G+R.randint(0,4)}q10-2 {R.randint(12,30)} 0", stroke_width=1) + path(f"M{xx} {G+R.randint(0,6)}q3-8 5-10M{xx+4} {G+2}q2-6 6-8", stroke_width=.8); xx += R.randint(11, 26)
    save("gainesville", W, H, w, s)
for draw in (frieze, sprigs, lanterns, icons, singers, esports, town): draw()
