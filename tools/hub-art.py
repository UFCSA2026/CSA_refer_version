"""Draws the Student Hub's landscape and landmarks as SVG files: python3 tools/hub-art.py <folder>.
Everything exists twice: by day in ink and mineral colours on silk, by night in gold ink on indigo paper.
The site uses them as WebP, rendered from a browser (public/art/hub-*.webp)."""
import math, random, sys
out = sys.argv[1]
R = random.Random(1)
DAY = dict(ink="#3f2f22", fine="#6b5138", ridge="#2f4a50", azure="#356c86", jade="#79a791", pale="#dcdcc0", tile="#3e5f68", tile2="#6f939a", tileline="#24393f", brick="#b5674c", brick2="#93492f",
  wood="#6e4430", wood2="#9a6b49", stone="#e9dfc8", stone2="#cdbf9f", plaster="#f3e8d2", window="#5d4a3c", red="#a92f22", gold="#b88a3e", cloth="#f0e4cb", leaf=["#5f8468", "#7c9c74", "#46705c", "#93ab7c"], bark="#5b4030",
  land=("#ece4c9", "#dcdcba"), bank=("#e2dfbf", "#bccaa6"), water=("#e3e8dc", "#9fc0bd"), path="#f5ecd6", mist="#f6eedd", blossom="#d98a86", far=("#7fa3a8", "#c5d2c4"), glow=0, shade="#3f2f22")
NIGHT = dict(ink="#d9b878", fine="#b8975c", ridge="#e0bf80", azure="#23507a", jade="#1d4360", pale="#152c4c", tile="#1c3a5c", tile2="#34608a", tileline="#c9a661", brick="#5a3440", brick2="#452636",
  wood="#4a2f34", wood2="#6d4a40", stone="#33486a", stone2="#24385a", plaster="#2b3f60", window="#f3c777", red="#b23a2a", gold="#e0b45f", cloth="#8d7f6c", leaf=["#1f4d58", "#2a5d62", "#183f50", "#34696a"], bark="#8a6a48",
  land=("#17304f", "#132a47"), bank=("#1a3853", "#0d1e37"), water=("#2b557c", "#10294b"), path="#2f486a", mist="#1b335a", blossom="#c98a80", far=("#1c3c63", "#132a4c"), glow=1, shade="#060d1f")
P = DAY

def F(d, fill="none", w=1.1, o=1, s=None, **a):
    return f'<path d="{d}" fill="{fill}" stroke="{s or P["ink"]}" stroke-width="{w}"' + (f' opacity="{o}"' if o != 1 else "") + "".join(f' {k.replace("_","-")}="{v}"' for k, v in a.items()) + "/>"
def T(d, w=.7, o=.8): return F(d, w=w, o=o, s=P["fine"])
def box(x, y, w, h, fill, sw=1.1): return F(f"M{x:.1f} {y:.1f}h{w:.1f}v{h:.1f}h{-w:.1f}Z", fill, sw)
def glow(x, y, r, o=.6): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="url(#glow)" opacity="{o}"/>' if P["glow"] else ""
def save(name, w, h, body, view=None, strong=2.2):
    v = view or f"0 0 {w} {h}"
    d = f'''<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="{v}"><defs>
<filter id="paint" x="-4%" y="-4%" width="108%" height="108%"><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="3" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="{strong}" result="d"/><feTurbulence type="fractalNoise" baseFrequency=".02 .035" numOctaves="5" seed="8"/><feColorMatrix values="0 0 0 0 {1 if P is DAY else .75} 0 0 0 0 {.97 if P is DAY else .8} 0 0 0 0 {.88 if P is DAY else 1} {".55 0 0 0 -.19" if P is DAY else ".16 0 0 0 -.06"}" result="g"/><feComposite in="g" in2="d" operator="in" result="g2"/><feMerge><feMergeNode in="d"/><feMergeNode in="g2"/></feMerge></filter>
<filter id="soft2" x="-30%" y="-200%" width="160%" height="500%"><feGaussianBlur stdDeviation="5"/></filter>
<radialGradient id="glow"><stop stop-color="#ffc873" stop-opacity=".75"/><stop offset=".45" stop-color="#ffb255" stop-opacity=".26"/><stop offset="1" stop-color="#ffb255" stop-opacity="0"/></radialGradient>
<radialGradient id="mist"><stop stop-color="{P["mist"]}"/><stop offset=".45" stop-color="{P["mist"]}" stop-opacity=".72"/><stop offset="1" stop-color="{P["mist"]}" stop-opacity="0"/></radialGradient>
<linearGradient id="tile" x2="0" y2="1"><stop stop-color="{P["tile"]}"/><stop offset="1" stop-color="{P["tile2"]}"/></linearGradient>
<linearGradient id="brick" x2="0" y2="1"><stop stop-color="{P["brick"]}"/><stop offset="1" stop-color="{P["brick2"]}"/></linearGradient>
{"".join(f'<linearGradient id="{k}" x2="0" y2="1"><stop stop-color="{P[k][0]}"/><stop offset="1" stop-color="{P[k][1]}"/></linearGradient>' for k in ("land", "bank", "water"))}
</defs><g stroke-linejoin="round" stroke-linecap="round">{body}</g></svg>'''
    open(f"{out}/hub-{name}-{'day' if P is DAY else 'night'}.svg", "w").write(d)
paint = lambda body: f'<g filter="url(#paint)">{body}</g>'

# Buildings
def roof(x, y, w, h, top=.27):
    a, t = w / 2, w * top
    d = f"M{x-a:.1f} {y-h*.16:.1f}C{x-a*.78:.1f} {y-h*.04:.1f} {x-t*1.32:.1f} {y-h*.42:.1f} {x-t:.1f} {y-h:.1f}H{x+t:.1f}C{x+t*1.32:.1f} {y-h*.42:.1f} {x+a*.78:.1f} {y-h*.04:.1f} {x+a:.1f} {y-h*.16:.1f}Q{x+a*.9:.1f} {y+3:.1f} {x+a*.78:.1f} {y+3.5:.1f}H{x-a*.78:.1f}Q{x-a*.9:.1f} {y+3:.1f} {x-a:.1f} {y-h*.16:.1f}Z"
    s = F(d, "url(#tile)", 1.3); n = max(9, int(w / 5.2))
    for i in range(1, n):
        k = -1 + 2 * i / n; e = y + 1.5 - abs(k) ** 5 * h * .1
        s += F(f"M{x+k*t:.1f} {y-h+1:.1f}Q{x+k*t*1.18:.1f} {y-h*.42:.1f} {x+k*a*.84:.1f} {e:.1f}", w=.55, o=.6, s=P["tileline"]) + f'<circle cx="{x+k*a*.84:.1f}" cy="{e+1.4:.1f}" r="1.1" fill="{P["gold"]}"/>'
    s += F(f"M{x-t-3:.1f} {y-h-2.5:.1f}H{x+t+3:.1f}v3H{x-t-3:.1f}Z", P["tile"], 1) + F(f"M{x-t-3:.1f} {y-h-2:.1f}q-6-1-5-8M{x+t+3:.1f} {y-h-2:.1f}q6-1 5-8", w=1.7)
    return s + F(f"M{x-a*.78:.1f} {y+4.5:.1f}H{x+a*.78:.1f}", w=1.5, s=P["gold"])
def bricks(x, y, w, h, n):
    return "".join(T(f"M{x+R.uniform(2,w-9):.1f} {y+R.uniform(4,h-3):.1f}h{R.uniform(4,7):.1f}", .6, .5) for _ in range(n))
def arch(x, y, w, h, bars=True):
    s = F(f"M{x} {y+h}V{y+w*.62:.1f}Q{x} {y+w*.2:.1f} {x+w/2} {y}Q{x+w} {y+w*.2:.1f} {x+w} {y+w*.62:.1f}V{y+h}Z", P["window"], 1)
    c = P["stone"] if P is DAY else P["brick2"]
    return s + (F(f"M{x+w/2} {y+1}V{y+h}M{x} {y+h*.5:.1f}h{w}M{x} {y+h*.75:.1f}h{w}", w=.8, s=c) if bars else "")
def lattice(x, y, w, h, nx, ny):
    s = box(x, y, w, h, P["window"] if P is NIGHT else P["cloth"]); d = ""
    for i in range(1, nx): d += f"M{x+w*i/nx:.1f} {y}v{h}"
    for i in range(1, ny): d += f"M{x} {y+h*i/ny:.1f}h{w}"
    return s + F(d, w=.8, s=P["wood"]) + F(f"M{x} {y}h{w}v{h}h{-w}Z", w=1.6, s=P["wood"])
def lamp(x, y, s=1, line=8, c=None):
    return glow(x, y + 9 * s, 26 * s, .9) + f'<g transform="translate({x} {y}) scale({s})">' + F(f"M0 {-line/s:.1f}V0", w=.9) + F("M-4 0H4V2.500H-4ZM-4 17H4V19.500H-4Z", P["gold"], .7) + F("M-4 2.500C-12 5-12 14.500-4 17H4C12 14.500 12 5 4 2.500Z", c or P["red"], .9) + F("M-2 3C-5 8-5 12-2 17M2 3C5 8 5 12 2 17", w=.5, o=.7, s="#e9b98a") + F("M0 19.500v8M-1.500 20v7M1.500 20v7", w=.7, s=P["red"]) + "</g>"
def post(x, y0, y1, w=5): return box(x - w / 2, y0, w, y1 - y0, P["red"] if P is DAY else P["wood2"], .9) + F(f"M{x-w/2-2} {y1}h{w+4}v3h{-w-4}Z", P["stone2"], .8)
def base(x, y, w, h=6): return F(f"M{x} {y}h{w}v{h}h{-w}Z", P["stone"]) + "".join(T(f"M{x+i} {y+1}v{h-2}", .5) for i in range(12, int(w), 15))
def word(x, y, size, text, c): return f'<text x="{x}" y="{y}" font-size="{size}" font-family="Huiwen ZhengKai" font-weight="700" text-anchor="middle" fill="{c}">{text}</text>'

# Plants
def leaves(cx, cy, rx, ry, n, size=2.6, colours=None):
    c = colours or P["leaf"]; s = f'<ellipse cx="{cx}" cy="{cy}" rx="{rx*.92:.1f}" ry="{ry*.9:.1f}" fill="{c[2]}" opacity=".62"/>'
    pts = []
    for _ in range(n):
        a, r = R.uniform(0, 2 * math.pi), math.sqrt(R.random()); pts.append((cy + ry * r * math.sin(a), cx + rx * r * math.cos(a)))
    for y, x in sorted(pts, reverse=True):
        k = R.uniform(.7, 1.3) * size; hi = (cy + ry - y) / (2 * ry)
        col = c[3] if hi > .72 and R.random() < .6 else R.choice(c[:3])
        s += f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{k:.1f}" ry="{k*.55:.1f}" transform="rotate({R.randint(-40,40)} {x:.1f} {y:.1f})" fill="{col}" stroke="{P["ink"]}" stroke-width=".25"/>'
    return s
def pine(x, y, k):
    s = F("M-3 0C-4-26 8-38 0-64S10-96 6-118L9-118C15-96 6-84 7-64S14-26 4 0Z", P["bark"], 1) + F("M2-56C-12-64-22-62-38-70M6-82C20-90 30-88 44-98M5-34C18-40 26-40 36-46M4-100C-6-108-12-106-20-110", w=2, s=P["bark"])
    for cx, cy, w in [(36, -48, 20), (-40, -73, 25), (46, -101, 25), (-20, -112, 18), (10, -122, 26), (14, -88, 18)]:
        s += f'<ellipse cx="{cx}" cy="{cy-4}" rx="{w}" ry="{w*.34:.1f}" fill="{P["leaf"][2]}" opacity=".8"/>'
        for i in range(17): t = math.pi * (1 + i / 16); s += F(f"M{cx+w*.72*math.cos(t)*R.uniform(.2,1):.1f} {cy}l{7*math.cos(t):.1f} {-w*.44:.1f}", w=.6, o=.8, s=P["ink"] if P is DAY else P["leaf"][3])
        s += F(f"M{cx-w} {cy}Q{cx} {cy+4} {cx+w} {cy}", w=.8)
    return f'<g transform="translate({x} {y}) scale({k})">{s}</g>'
def palm(x, y, h, k=1):
    s = F(f"M{x-4*k} {y}Q{x+2} {y-h*.5} {x-1} {y-h}H{x+4*k}Q{x+8*k} {y-h*.5} {x+5*k} {y}Z", P["bark"], .9) + "".join(T(f"M{x-2*k:.1f} {y-6-i*6}q{4*k:.1f} 2 {8*k:.1f} 0", .5) for i in range(int(h // 6)))
    t = y - h
    for a in (-176, -160, -140, -116, -90, -64, -40, -20, -4):
        r = math.radians(a); L = 40 * k; ex, ey = x + 2 + L * math.cos(r), t + L * .6 * math.sin(r) + 13 * k; mx, my = x + 2 + L * .62 * math.cos(r), t + L * .98 * math.sin(r) - 3
        s += F(f"M{x+2} {t}Q{mx:.1f} {my:.1f} {ex:.1f} {ey:.1f}", w=1.1, s=P["leaf"][2])
        for q in [i / 13 for i in range(2, 13)]:
            bx = (1-q)**2*(x+2) + 2*q*(1-q)*mx + q*q*ex; by = (1-q)**2*t + 2*q*(1-q)*my + q*q*ey; s += F(f"M{bx:.1f} {by:.1f}l{4*math.cos(r):.1f} {10*k:.1f}", w=1, s=R.choice(P["leaf"]))
    return s
def shrub(x, y, k, flower=True):
    s = leaves(x, y - 9 * k, 26 * k, 11 * k, int(60 * k), 2.2)
    return s + ("".join(f'<circle cx="{x+R.uniform(-22,22)*k:.1f}" cy="{y-9*k+R.uniform(-9,7)*k:.1f}" r="{R.uniform(1.1,1.9):.1f}" fill="{P["blossom"]}"/>' for _ in range(int(26 * k))) if flower else "")
def reeds(x, y, n, h, spread):
    s = ""
    for _ in range(n): a = x + R.uniform(-spread, spread); q = h * R.uniform(.6, 1.1); b = R.uniform(-10, 10); s += F(f"M{a:.1f} {y}q{b*.2:.1f} {-q*.6:.1f} {b:.1f} {-q:.1f}", w=.9, s=R.choice(P["leaf"]))
    return s
def lotus(x, y, k, bloom=False):
    s = F(f"M{x-24*k} {y}q{24*k} {-9*k} {48*k} 0q{-24*k} {9*k} {-48*k} 0Z", P["leaf"][1], .8) + "".join(T(f"M{x} {y}L{x+22*k*math.cos(a):.1f} {y+4*k*math.sin(a):.1f}", .5) for a in [i * math.pi / 5 for i in range(10)])
    if bloom: s += f'<g transform="translate({x+4*k} {y-2*k}) scale({k*.5})">' + "".join(F("M0 0C-12-11-10-30 0-40 10-30 12-11 0 0Z", P["blossom"], 1.4, transform=f"rotate({a})") for a in (-64, 64, -40, 40, -18, 18, 0)) + "</g>"
    return s

# A range is many bell-shaped peaks, tall ones behind, each folded with dry strokes that follow its slopes
def peak(cx, foot, w, h, r, far):
    n = 46; wob = [r.uniform(-1, 1) for _ in range(9)]; lean = r.uniform(-.14, .14)
    def y(t):  # t from -1 to 1
        u = t - lean * (1 - abs(t)); k = (abs(u) + 1) * 4 * (.5 if u < 0 else 1); i = int(k) % 8
        return h * max(0, math.exp(-(abs(u) * 1.6) ** 1.9) - .08 * abs(t)) * (1 + .05 * (wob[i] + (wob[i + 1] - wob[i]) * (k % 1)))
    pts = [(cx + w / 2 * (i / n * 2 - 1), foot - y(i / n * 2 - 1) - (r.uniform(-1, 1) * h * .007)) for i in range(n + 1)]
    line = "M" + "L".join(f"{a:.1f} {b:.1f}" for a, b in pts); g = f"m{r.getrandbits(40)}"
    top, mid, low = (P["far"][0], P["far"][1], P["far"][1]) if far else (P["azure"], P["jade"], P["pale"])
    s = f'<defs><linearGradient id="{g}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="{foot-h:.0f}" y2="{foot}"><stop stop-color="{top}"/><stop offset=".42" stop-color="{mid}"/><stop offset=".8" stop-color="{low}"/><stop offset="1" stop-color="{low}" stop-opacity="{0 if far else .6}"/></linearGradient></defs><path d="{line}Z" fill="url(#{g})"/>'
    if far: return s + F(line, w=.8, o=.4, s=P["ridge"])
    for side in (-1, 1):  # spurs running down from the top
        for k in range(3):
            t = side * (.07 + k * .15); x0 = cx + (lean + t) * w / 2 * .9; y0 = foot - y(lean + t) * .97 + 2; d = f"M{x0:.1f} {y0:.1f}"
            for j in range(5): x0 += side * w * r.uniform(.008, .034); y0 += (foot - y0) * r.uniform(.13, .22); d += f"L{x0:.1f} {y0:.1f}"
            s += F(d, w=.95, o=.55, s=P["ridge"])
    for _ in range(int(w * h / 95)):
        t = r.uniform(-.85, .85); E = y(t)
        if E < h * .14: continue
        d = r.random() ** 1.4 * .7; u = 1 if t > lean else -1; q = E * r.uniform(.05, .15); a = cx + w / 2 * t; b = foot - E * (1 - d) + 2
        s += F(f"M{a:.1f} {b:.1f}q{u*q*.1:.1f} {q*.5:.1f} {u*q*r.uniform(.2,.5):.1f} {q:.1f}", w=round(r.uniform(.45, .95), 2), o=round((.55 if P is DAY else .4) * (1 - d), 2), s=P["ridge"])
    for _ in range(int(w / 7)):  # moss dots
        t = r.uniform(-.6, .6); E = y(t); a = cx + w / 2 * t; b = foot - E * r.uniform(.45, 1)
        s += f'<ellipse cx="{a:.1f}" cy="{b:.1f}" rx="{r.uniform(1.2,2.4):.1f}" ry="{r.uniform(.7,1.2):.1f}" fill="{P["ridge"]}" opacity=".6"/>'
    return s + F(line, w=1.35, o=.9, s=P["ridge"]) + F("M" + "L".join(f"{a:.1f} {b+4:.1f}" for a, b in pts[9:-9]), w=.8, o=.6, s=P["gold"])
def mountain(x, foot, w, h, seed, far=False):
    r = random.Random(seed); s = ""
    shapes = [(x + w * r.uniform(-.05, .05), w * .74, h)] + [(x + w * c + r.uniform(-12, 12), w * q * r.uniform(.9, 1.1), h * k * r.uniform(.9, 1.1)) for c, q, k in ((-.2, .54, .76), (.21, .56, .7), (-.35, .42, .46), (.36, .42, .44), (.07, .46, .5), (-.13, .42, .34), (.24, .4, .25), (-.42, .34, .24), (.46, .34, .22))]
    for cx, pw, ph in shapes[:3] if far else shapes: s += peak(cx, foot, pw * (1.3 if far else 1), ph, r, far)
    return s
mist = lambda x, y, rx, ry, o: f'<ellipse cx="{x}" cy="{y}" rx="{rx*1.25:.0f}" ry="{ry*2.6:.0f}" fill="url(#mist)" opacity="{o}"/>'

def scenery():
    R.seed(4)
    far = "".join(mountain(*m, far=True) for m in [(-400, 510, 560, 250, 11), (-70, 510, 520, 330, 12), (300, 510, 460, 250, 13), (560, 510, 360, 150, 17), (890, 510, 360, 160, 18), (1150, 510, 480, 270, 14), (1500, 510, 560, 345, 15), (1850, 510, 520, 270, 16)])
    far += mist(-200, 470, 420, 40, .8) + mist(380, 450, 380, 36, .8) + mist(1130, 450, 380, 36, .8) + mist(1640, 470, 420, 40, .8)
    save("far", 2400, 760, f'<g opacity="{.6 if P is DAY else .8}">{far}</g>', "-480 0 2400 760", 3)
    s = "".join(mountain(*m) for m in [(-330, 530, 440, 262, 21), (40, 530, 420, 268, 23), (-130, 530, 340, 190, 22), (330, 530, 350, 196, 24), (520, 530, 250, 118, 25), (1420, 530, 420, 272, 28), (1130, 530, 370, 208, 27), (930, 530, 250, 122, 26), (1610, 530, 340, 196, 29), (1810, 530, 440, 268, 30)])
    s = paint(s) + mist(-250, 500, 330, 24, .85) + mist(210, 498, 330, 22, .85) + mist(720, 492, 330, 18, .8) + mist(1230, 498, 330, 22, .85) + mist(1700, 500, 330, 24, .85)
    g = '<path d="M-480 474Q-200 428 60 446T470 476Q610 490 720 490T980 474Q1200 436 1420 450T1920 458V760H-480Z" fill="url(#land)"/>'
    g += "".join(T(d, .9, .55) for d in ("M-480 478Q-200 432 60 450T470 480", "M970 478Q1200 440 1420 454T1920 462", "M-480 548Q-160 512 120 528T450 566", "M990 560Q1210 512 1440 524T1920 532", "M-300 600Q-60 566 130 574T400 600", "M1060 604Q1260 566 1470 574T1840 590"))
    for _ in range(46):
        x = R.uniform(-480, 1920); y = R.uniform(500, 600); g += f'<ellipse cx="{x:.0f}" cy="{y:.0f}" rx="{R.uniform(50,130):.0f}" ry="{R.uniform(7,16):.0f}" fill="{P["jade"]}" opacity="{R.uniform(.14,.34):.2f}" filter="url(#soft2)"/>'
    # paths of pale stone
    for d in ("M-480 520Q-100 486 140 494T420 520Q500 540 560 566", "M1920 520Q1500 486 1300 492T1030 516Q940 540 884 566", "M298 436Q286 470 330 500", "M1172 436Q1190 470 1130 500"):
        g += F(d, w=13, s=P["fine"], o=.45) + F(d, w=11.6, s=P["path"])
    for x, y, k in [(16, 486, .62), (212, 486, .66), (196, 492, .46), (505, 510, .62), (536, 520, .44), (932, 512, .6), (985, 502, .72), (1296, 474, .6), (1470, 494, .78), (1540, 486, .56), (-70, 486, .8), (-190, 490, .66), (-330, 486, .8), (1690, 490, .74), (1820, 490, .62)]: g += pine(x, y, k)
    for x, y, w in ((114, 460, 92), (298, 428, 56), (1172, 428, 138), (1362, 498, 82), (410, 596, 84), (1056, 612, 96), (112, 690, 70), (1256, 676, 108)):
        g += f'<ellipse cx="{x}" cy="{y-1}" rx="{w}" ry="7" fill="{P["shade"]}" opacity=".26" filter="url(#soft2)"/>'
    # the lake
    g += '<path d="M690 490Q640 524 560 562 440 620 410 690 400 730 420 760H1036Q1052 716 1026 676 990 616 890 566 800 524 752 490Z" fill="url(#water)"/>' + T("M690 490Q640 524 560 562 440 620 410 690 400 730 420 760M752 490Q800 524 890 566 990 616 1026 676 1052 716 1036 760", 1.2, .8)
    for _ in range(54):
        y = R.uniform(520, 752); half = (y - 488) * 1.18; x = 722 + R.uniform(-half, half) * .86; q = R.uniform(14, 44); g += F(f"M{x:.0f} {y:.0f}q{q*.25:.0f}-3 {q*.5:.0f} 0t{q*.5:.0f} 0", w=.8, o=.5, s=P["ridge"] if P is DAY else P["fine"])
    if P["glow"]: g += '<ellipse cx="720" cy="712" rx="150" ry="60" fill="url(#glow)" opacity=".4"/>'
    g += '<path d="M-480 644Q-160 570 120 594T412 680Q384 722 398 760H-480Z" fill="url(#bank)"/><path d="M1920 636Q1620 564 1330 588T1026 672Q1056 718 1040 760H1920Z" fill="url(#bank)"/>'
    g += T("M-480 644Q-160 570 120 594T412 680M1920 636Q1620 564 1330 588T1026 672", 1.3, .9) + T("M-480 700Q-160 640 90 652T380 716M1920 694Q1560 634 1330 650T1052 712", .8, .5)
    for d in ("M-480 738Q-60 706 200 722T392 664Q440 610 540 580", "M1920 732Q1500 700 1240 714T1034 652Q990 604 900 580"): g += F(d, w=17, s=P["fine"], o=.45) + F(d, w=15.4, s=P["path"])
    for _ in range(44):
        x = R.choice((R.uniform(-480, 350), R.uniform(1090, 1920))); y = R.uniform(640, 750); g += f'<ellipse cx="{x:.0f}" cy="{y:.0f}" rx="{R.uniform(50,120):.0f}" ry="{R.uniform(7,15):.0f}" fill="{P["jade"]}" opacity="{R.uniform(.16,.36):.2f}" filter="url(#soft2)"/>'
    for _ in range(330):
        x = R.uniform(-480, 1920)
        if 380 < x < 1060: continue
        y = R.uniform(520, 752); g += T(f"M{x:.0f} {y:.0f}q1-5 3-7M{x+3:.0f} {y:.0f}q0-4 0-8M{x+6:.0f} {y:.0f}q-1-5 -3-6", .6, .5)
    for a in [(-28, 640, 104, .95), (6, 654, 76, .72), (1452, 634, 112, 1), (1494, 652, 78, .74), (-206, 664, 118, 1.05), (-250, 676, 84, .8), (1704, 656, 116, 1.05), (-392, 690, 100, .95), (1856, 676, 102, .95)]: g += palm(*a)
    for a in [(-420, 566, 1.1), (-130, 596, 1.2), (214, 594, .9), (246, 604, .6), (1158, 606, .8), (1402, 594, .9), (1606, 602, 1.1), (-300, 744, 1.2), (540, 540, .5), (902, 540, .5)]: g += shrub(*a)
    rock = lambda x, y, k: F(f"M{x-17*k:.1f} {y}l{3*k}-{10*k} {7*k}-{9*k} {8*k} {2*k} {8*k} {8*k} {7*k} {9*k}Z", P["stone2"], 1) + T(f"M{x-6*k:.1f} {y-17*k:.1f}l{2*k} {9*k} {-4*k} {7*k}M{x+3*k:.1f} {y-14*k:.1f}l{4*k} {6*k} {-1*k} {7*k}", .7)
    bamboo = lambda x, y, h: "".join(F(f"M{x+i*6} {y}q{i-1} {-h*.5:.0f} {(i-1)*3} {-h*(1-.12*abs(i-1)):.0f}", w=1.8, s=P["leaf"][1]) + "".join(F(f"M{x+i*6+(i-1)*2} {y-h*q:.0f}q{u*9} -3 {u*17} 5q{-u*9} 0 {-u*17}-5Z", R.choice(P["leaf"]), .3) for q in (.45, .58, .7, .8, .9) for u in (-1, 1)) for i in range(4))
    for x, y, w in ((-330, 668, 210), (-40, 560, 190), (250, 640, 130), (1190, 560, 130), (1420, 640, 200), (1700, 560, 220), (1840, 690, 190), (60, 524, 150), (1500, 540, 170)): g += mist(x, y, w, 9, .75)
    g += bamboo(306, 606, 62) + bamboo(1140, 628, 56) + bamboo(1338, 690, 60) + bamboo(-96, 640, 74) + bamboo(1580, 660, 74)
    for a in ((328, 610, .8), (346, 613, .5), (1130, 632, .6), (1376, 694, .85), (1398, 697, .5), (24, 700, .8), (6, 702, .45), (-110, 648, .9), (1574, 668, .9), (202, 500, .5), (1008, 520, .6)): g += rock(*a)
    for a in ((492, 604, .55), (318, 616, .5), (1146, 634, .5), (200, 700, .8), (222, 706, .5), (1196, 682, .5), (1322, 694, .6), (190, 470, .5), (40, 470, .5), (1064, 444, .5), (1288, 444, .5)): g += shrub(*a)
    g += reeds(430, 716, 26, 44, 20) + reeds(1022, 700, 26, 44, 18) + reeds(424, 756, 20, 40, 16) + reeds(1036, 752, 20, 40, 14)
    for a in [(476, 724, .9, True), (520, 746, .75, False), (986, 716, .9, True), (946, 744, .75, False), (560, 616, .5, False), (882, 616, .5, True), (1006, 750, .6, False)]: g += lotus(*a)
    # the bridge
    top = lambda x: 640 - 84 * (1 - ((x - 720) / 250) ** 2) ** 1 if abs(x - 720) <= 250 else 640
    g += f'<ellipse cx="720" cy="676" rx="236" ry="14" fill="{P["shade"]}" opacity=".16" filter="url(#soft2)"/>'
    b = F("M470 640Q560 566 720 556T970 640V666H930Q900 612 846 612T780 666H756Q750 606 720 606T684 666H660Q650 612 594 612T510 666H470Z", P["stone"], 1.4)
    b += T("M500 666Q532 603 594 603T668 666M676 666Q684 597 720 597T764 666M772 666Q788 603 846 603T940 666", .9, .8)
    for _ in range(46):
        x = R.uniform(486, 954); lo = top(x) + 9; y = lo + R.uniform(0, 26)
        if y < 600 or abs(x - 657) < 14 or abs(x - 783) < 14 or x < 520 or x > 920: b += T(f"M{x:.0f} {min(y,658):.0f}h{R.uniform(7,14):.0f}v4", .6, .55)
    b += F("M466 641Q560 561 720 551T974 641L970 648Q880 568 720 559T470 648Z", P["stone2"], 1.2)
    posts = [482, 512, 543, 575, 608, 641, 799, 832, 865, 897, 928, 958]
    ph = lambda x: 641 - 90 * (1 - (abs(x - 720) / 254) ** 1.75)
    for l in (posts[:6], posts[6:]):
        for x0, x1 in zip(l, l[1:]):
            a, c = ph(x0), ph(x1); b += F(f"M{x0} {a-22:.1f}L{x1} {c-22:.1f}V{c-1:.1f}L{x0} {a-1:.1f}Z", P["stone"], .9) + T(f"M{x0+6} {a-17+(c-a)*.2:.1f}L{x1-6} {c-17-(c-a)*.2:.1f}V{c-7-(c-a)*.2:.1f}L{x0+6} {a-7+(c-a)*.2:.1f}Z", .7) + T(f"M{(x0+x1)/2-5:.1f} {(a+c)/2-12:.1f}q5-6 10 0q-5 6-10 0", .7)
        for x in l: a = ph(x); b += box(x - 3, a - 28, 6, 29, P["stone"], 1) + F(f"M{x-4} {a-28:.1f}q-1-5 4-8 5 3 4 8Z", P["stone2"], .9)
    g += b
    for x in (482, 958): g += F(f"M{x} 606V548", w=2.6, s=P["wood"]) + F(f"M{x} 550h{16 if x < 720 else -16}", w=2, s=P["wood"]) + lamp(x + (14 if x < 720 else -14), 556, 1.05, 6)
    g += mist(720, 494, 210, 13, .9)
    # rocks at the water's edge
    for x, y, k in ((436, 690, 1), (1014, 684, .9), (548, 574, .5), (894, 574, .5)): g += F(f"M{x-16*k} {y}l{3*k}-{9*k} {8*k}-{7*k} {9*k} {3*k} {7*k} {6*k} {5*k} {7*k}Z", P["stone2"], 1) + T(f"M{x-5*k} {y-15*k}l{2*k} {8*k} {-4*k} {6*k}M{x+4*k} {y-12*k}l{3*k} {8*k}", .7)
    save("near", 2400, 760, s + paint(g), "-480 0 2400 760", 2.4)

def ridge():
    s = "".join(mountain(*m) for m in [(1130, 176, 330, 140, 41), (760, 176, 330, 112, 42), (950, 176, 300, 92, 43)])
    save("ridge", 1200, 170, f'<defs><linearGradient id="l"><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset=".72" stop-color="#fff"/></linearGradient><mask id="k"><rect width="1200" height="170" fill="url(#l)"/></mask></defs><g mask="url(#k)">{paint(s)}{mist(900, 168, 400, 16, .8)}</g>')

def landmarks():
    R.seed(9)
    # Century Tower
    s = base(24, 288, 102, 10) + F("M42 288V74H108V288Z", "url(#brick)", 1.4) + F("M42 288V74H50V288ZM100 288V74H108V288Z", P["brick2"], 1) + bricks(50, 78, 50, 206, 70)
    for y in (104, 166, 228): s += F(f"M50 {y+52}H100", w=1.4, s=P["stone2"]) + arch(55, y, 16, 46) + arch(79, y, 16, 46)
    s = s + F("M36 74H114V66H36Z", P["stone"], 1.2) + F("M42 66V46H108V66Z", "url(#brick)", 1.2) + "".join(F(f"M{x} 66V54q4-6 8 0V66Z", P["window"], .8) for x in (52, 64, 78, 90))
    for x in (52, 63.5, 75, 86.5, 98): s += F(f"M{x-3} 46v-10h6v10ZM{x-3.5} 36l3.500-9 3.500 9Z", P["stone"], .9)
    s += F("M50 46v-7h50v7Z", P["stone2"], 1) + "".join(T(f"M{x} 46v-4q2.500-3 5 0v4", .7) for x in (55, 67, 78, 90))
    for x in (42, 101): s += F(f"M{x-1} 66V28h9V66Z", "url(#brick)", 1.1) + F(f"M{x-2.5} 28h12v-4h-12Z", P["stone"], 1) + F(f"M{x} 24 {x+3.5} 4 {x+7} 24Z", P["tile"], 1) + F(f"M{x+3.5} 4v-4", w=1.2, s=P["gold"])
    s = s + F("M64 288v-24q11-14 22 0v24Z", P["wood"], 1.1) + F("M75 288v-30", w=.8)
    if P["glow"]: s = glow(75, 190, 74, .5) + s
    s += shrub(30, 292, .5, False) + shrub(122, 292, .55, False); save("news", 150, 300, paint(s))
    # an old live oak with moss and riddle lanterns
    s = F("M112 222C124 190 116 166 100 146C86 134 66 132 48 122L52 116C74 122 92 124 106 132C104 112 96 94 88 78L95 75C106 92 114 108 122 122C126 100 128 84 126 62L134 62C138 84 138 104 138 124C150 112 166 100 180 82L186 86C178 104 164 122 152 138C170 132 188 130 208 120L212 126C194 138 170 142 154 152C146 172 146 196 158 222Q134 216 112 222Z", P["bark"], 1.3)
    s += "".join(T(f"M{x} 216q{R.uniform(-3,3):.0f}-26 {R.uniform(-2,6):.0f}-{R.randint(34,58)}", .8) for x in range(122, 150, 5))
    for a in [(48, 102, 44, 26, 190), (212, 100, 44, 27, 190), (130, 40, 58, 30, 260), (82, 64, 46, 28, 200), (178, 62, 46, 28, 200), (130, 78, 40, 18, 90)]: s += leaves(*a)
    for x in (16, 30, 46, 64, 84, 170, 188, 206, 226, 242): y = 118 + R.uniform(-4, 6); s += "".join(F(f"M{x+i*2.4:.1f} {y:.1f}q{R.uniform(-3,3):.1f} 12 {R.uniform(-2,2):.1f} {R.uniform(18,34):.1f}", w=.8, o=.75, s=P["leaf"][3] if P is NIGHT else "#8a9b7d") for i in range(4))
    for x, y, k in ((60, 142, .95), (92, 154, .8), (176, 152, .85), (208, 140, 1)): s += lamp(x, y, k, 18) + F(f"M{x-3} {y+27*k:.1f}h6v14h-6Z", P["cloth"], .7) + T(f"M{x} {y+29*k:.1f}v9", .7)
    save("games", 260, 224, paint(s + reeds(136, 222, 30, 9, 46)))
    # a covered boat under a willow lamp
    s = f'<ellipse cx="106" cy="120" rx="96" ry="7" fill="{P["shade"]}" opacity=".18" filter="url(#soft2)"/>' + F("M6 86Q30 98 60 98H150Q184 98 206 78Q198 116 166 120H50Q18 116 6 86Z", P["wood"], 1.4) + T("M14 98Q40 108 64 108H150Q182 107 199 94M26 109Q48 114 66 114H152Q172 113 186 106") + F("M6 86Q30 98 60 98H150Q184 98 206 78", w=2.2, s=P["gold"])
    s += F("M62 98V72Q64 48 108 46Q150 48 152 72V98Z", P["wood2"], 1.3) + "".join(T(f"M{x} 97V{72-24*math.sqrt(max(0,1-((x-107)/45)**2)):.1f}", .7) for x in range(68, 150, 6)) + F("M56 74Q60 40 107 38T158 74L152 74Q146 50 107 48T62 74Z", "url(#tile)", 1.1) + F("M80 98V74q0-9 9-9h36q9 0 9 9v24Z", P["window"], 1) + F("M92 65V98M107 65V98M122 65V98M80 82H134", w=.8, s=P["wood"])
    s += F("M28 94V34Q30 26 40 26", w=2, s=P["wood"]) + lamp(42, 32, .85, 6) + F("M166 96h16v-7h-16ZM170 89v-4h8v4", P["stone"], 1) + F("M186 108 152 60M186 108l6 12q5 3 5-3Z", w=1.8, s=P["wood"])
    s += "".join(F(f"M{x} {y}q8-4 16 0t16 0 16 0", w=.9, o=.7, s=P["ridge"] if P is DAY else P["fine"]) for x, y in ((6, 124), (72, 127), (142, 124))); save("buddy", 210, 132, paint(s))
    # a two-storey restaurant
    s = base(16, 234, 194, 10) + box(34, 170, 158, 64, P["plaster"], 1.3) + "".join(post(x, 166, 232) for x in (36, 78, 148, 190)) + lattice(42, 180, 32, 44, 4, 5) + lattice(152, 180, 32, 44, 4, 5) + F("M84 234V182H142V234Z", P["window"], 1.2) + F("M84 182h58v12q-7 7-14.500 0t-14.500 0-14.500 0-14.500 0Z", P["red"], 1) + box(88, 216, 50, 18, P["wood2"]) + F("M94 216v-5h9v5M108 216v-8q4-4 8 0v8M122 216v-5h10v5", P["stone"], .9)
    s += roof(113, 166, 222, 36) + box(52, 96, 122, 34, P["plaster"], 1.2) + "".join(post(x, 92, 128, 4.4) for x in (54, 90, 136, 172)) + lattice(60, 100, 26, 24, 4, 3) + lattice(140, 100, 26, 24, 4, 3) + lattice(95, 100, 36, 24, 5, 3) + F("M46 130H180M46 122H180" + "".join(f"M{x} 122v8" for x in range(46, 184, 9)), w=1.1, s=P["wood"]) + roof(113, 92, 168, 34) + roof(113, 58, 84, 26)
    s += F("M113 32V20M109 26h8", w=1.3, s=P["gold"]) + F("M100 134h26v24h-26Z", P["wood"], 1.3) + F("M102.500 136.500h21v19h-21Z", w=.8, s=P["gold"]) + word(113, 152.5, 17, "食", P["gold"] if P is NIGHT else "#f0d090") + lamp(24, 178, .95, 10) + lamp(202, 178, .95, 10); save("eats", 226, 246, paint(s))
    # a vintage car with luggage
    s = f'<ellipse cx="104" cy="101" rx="92" ry="6" fill="{P["shade"]}" opacity=".22" filter="url(#soft2)"/>' + F("M66 21h34v-13h-34ZM104 21h30V11h-30Z", P["wood2"], 1.1) + T("M74 8v13M92 8v13M112 11v10M126 11v10") + F("M56 24H146M60 24v6M142 24v6", w=1.5)
    s += F("M10 84V66Q12 56 30 54L52 51Q62 32 78 30H140Q160 31 172 52L188 56Q198 60 198 72V84Q198 88 192 88H16Q10 88 10 84Z", "url(#tile)", 1.5) + F("M60 51Q68 37 80 36H102V52ZM108 36H138Q152 38 162 52H108Z", P["window"] if P is NIGHT else "#d5dfd6", 1.2) + T("M105 34V86M62 58V86M150 58Q152 74 144 86M112 60h8M68 60h8M14 72H196") + F("M10 74H198", w=1.6, s=P["gold"])
    s += F("M28 88a20 20 0 0 1 40 0ZM136 88a20 20 0 0 1 40 0Z", P["shade"] if P is NIGHT else P["tileline"], 1)
    for x in (48, 156): s += f'<circle cx="{x}" cy="88" r="14" fill="{P["shade"]}" stroke="{P["ink"]}" stroke-width="1.2"/><circle cx="{x}" cy="88" r="8.500" fill="{P["stone"]}" stroke="{P["ink"]}"/>' + T("".join(f"M{x} 88L{x+8*math.cos(a):.1f} {88+8*math.sin(a):.1f}" for a in [i * math.pi / 4 for i in range(8)]))
    s += glow(194, 66, 26) + F("M190 60q8 0 8 6t-8 6Z", "#f6e3b0", 1) + F("M10 62h5v8h-5Z", P["red"], .9) + F("M4 84h18M186 84h18", w=2.6, s=P["stone2"]); save("carpool", 206, 112, paint(s))
    # the stadium
    s = F("M20 140Q8 66 155 54Q302 66 290 140Z", P["stone2"], 1.3)
    for i in range(8): k = 1 - i * .085; s += F(f"M{155-133*k:.1f} 138Q{155-146*k:.1f} {138-76*k:.1f} 155 {138-82*k:.1f}Q{155+146*k:.1f} {138-76*k:.1f} {155+133*k:.1f} 138", [P["brick"], P["tile2"]][i % 2] if i < 7 else P["leaf"][1], .8)
    for i in range(-6, 7): a = math.pi / 2 + i * .2; s += T(f"M{155+62*math.cos(a):.1f} {138-40*math.sin(a):.1f}L{155+138*math.cos(a):.1f} {140-82*math.sin(a):.1f}", .8, .7)
    s += box(10, 134, 290, 62, "url(#brick)", 1.4) + F("M6 134H304V126H6Z", P["stone"], 1.2) + bricks(12, 138, 286, 54, 90) + "".join(arch(x, 146, 16, 48, False) for x in [22, 46, 70, 94, 200, 224, 248, 272]) + "".join(T(f"M{x} 126v-7h8v7") for x in range(12, 298, 14))
    s += F("M116 196V112H194V196Z", "url(#brick)", 1.3) + roof(155, 112, 108, 26) + arch(138, 134, 34, 62) + F("M104 116v60h-10v-60ZM206 116v60h10v-60Z", P["red"], 1) + T("M99 122v46M211 122v46") + "".join(F(f"M{x} {y}V{y-26}", w=1.2) + F(f"M{x} {y-26}q8-4 14 0t10-1v10q-6 3-11 1t-13 0Z", c, .9) for x, y, c in ((40, 96, P["red"]), (96, 66, P["tile"]), (212, 66, P["red"]), (268, 96, P["tile"]))) + base(2, 196, 306, 8)
    save("vote", 310, 206, paint((glow(155, 100, 96, .5)) + s))
    # the bat house on its stilts
    s = "".join(box(x, 118, 7, 90, P["wood"], 1.1) for x in (32, 66, 107, 141)) + F("M36 200 70 140M144 200 110 140M36 140 70 200M144 140 110 200", w=2.2, s=P["wood2"]) + F("M26 156H154", w=3, s=P["wood"])
    s += box(20, 66, 140, 54, P["wood2"], 1.4) + "".join(T(f"M20 {y}H160", .8) for y in range(72, 120, 7)) + "".join(F(f"M{x} 108h20v12h-20Z", P["shade"], .9) for x in (30, 60, 100, 130)) + roof(90, 66, 172, 42) + F("m90 72 19 19-19 19-19-19Z", P["red"], 1.3) + F("m90 76.500 14.500 14.500-14.500 14.500-14.500-14.500Z", w=.8, s="#e2bd77") + word(90, 97.5, 18, "福", "#f3d79c")
    for x, y, k in ((160, 14, 1), (18, 20, .8), (142, 134, .6), (174, 32, .6)): s += f'<g transform="translate({x} {y}) scale({k})">' + F("M0 3Q-3-5-13-6q3 3 2 7 4-2 6 1 3-2 5 3 2-5 5-3 2-3 6-1-1-4 2-7Q3-5 0 3Z", P["ink"], .4) + "</g>"
    save("raffle", 180, 214, paint(s + reeds(90, 212, 60, 13, 76)))
    # a tea pavilion
    s = base(12, 188, 190, 11) + base(24, 180, 166, 8) + F("M34 122H180", w=2, s=P["wood"]) + F("M36 100V116Q50 128 64 114M178 100V116Q164 128 150 114", P["cloth"], 1) + "".join(post(x, 98, 178) for x in (36, 74, 140, 178)) + F("M36 158H74M140 158H178M36 166H74M140 166H178" + "".join(f"M{x} 158v20" for x in (*range(42, 74, 7), *range(146, 178, 7))), w=1.2, s=P["wood"])
    s += F("M86 158H128V163H86ZM102 163h10l3 15h-16Z", P["stone"], 1.1) + F("M80 178v-8h12v8ZM122 178v-8h12v8Z", P["stone2"], 1) + F("M99 158q-3-9 5-10 9 1 6 10ZM110 152l6-3M99 151q-6 0-4 5", P["tile2"], 1) + F("M119 158v-4h5v4Z", P["stone"], .8) + lamp(107, 112, .8, 12)
    s += roof(107, 98, 208, 42, .24) + F("M66 56H148V46H66Z", P["wood"], 1) + roof(107, 48, 118, 32, .12) + F("M107 14q-6-4 0-13 6 9 0 13Z", P["gold"], 1); save("forum", 214, 204, paint(s))
    # a market stall
    s = "".join(box(x, 46, 4.5, 108, P["wood"], 1) for x in (22, 150)) + F("M22 62H154M22 74H154", w=1.2, s=P["wood"]) + lamp(40, 66, .7, 4) + lamp(136, 66, .7, 4, P["tile2"]) + F("M66 63v26h16V63Z", P["cloth"], 1) + T("M70 68v14M74 68v17M78 68v12") + F("M100 63q-9 6-7 18 7 5 14 0 2-12-7-18Z", P["wood2"], 1) + T("M94 72h12M93 78h14")
    s += F("M14 50 26 18H150L162 50Z", P["cloth"], 1.3) + "".join(F(f"M{26+i*13.8:.1f} 18h6.900L{20.8+i*16.45+8.2:.1f} 50h-8.200Z", P["red"] if i % 2 == 0 else P["tile"], .8) for i in range(9)) + "".join(F(f"M{14+i*14.8:.1f} 50q7.400 11 14.800 0Z", P["cloth"] if i % 2 else P["red"], .9) for i in range(10)) + F("M20 18H156", w=2.4, s=P["wood"])
    s += box(16, 108, 146, 46, P["wood2"], 1.3) + T("M16 118H162M52 118V154M88 118V154M126 118V154") + F("M12 108H166V103H12Z", P["wood"], 1.1) + F("M30 103q-5-11 2-17h8q7 6 2 17Z", P["stone"], 1) + T("M29 95q7 4 14 0") + F("M56 103V92h20v11ZM60 92v-5h14v5", P["tile2"], 1) + F("M112 103q-9-9 0-15h9q9 6 0 15Z", P["red"], 1) + F("M134 103l3-14h12l3 14Z", P["wood2"], 1) + T("M136 95h14")
    s += F("M196 152V54", w=2.2, s=P["wood"]) + F("M164 74Q170 40 196 38T228 74Q212 66 196 74 180 66 164 74Z", P["tile"], 1.2) + T("M196 38V74M196 38Q182 50 180 69M196 38Q210 50 212 69") + F("M176 154l4-24h32l4 24Z", P["wood2"], 1.2) + T("M178 142h36") + "".join(f'<circle cx="{x}" cy="{y}" r="5" fill="{P["red"]}" stroke="{P["ink"]}" stroke-width=".9"/>' for x, y in ((186, 126), (196, 126), (206, 126), (191, 119), (201, 119))) + F("M96 122h22v26h-22Z", P["cloth"], .1, 0); save("market", 230, 158, paint(s))
    # Smathers Library
    s = base(6, 190, 224, 9) + box(14, 92, 208, 98, "url(#brick)", 1.4) + bricks(16, 96, 204, 90, 110) + F("M10 92H226V86H10Z", P["stone"], 1.2) + F("M12 86 30 52H206L224 86Z", "url(#tile)", 1.3) + "".join(T(f"M{32+i*9.1:.1f} 53L{15+i*10.95:.1f} 85", .6) for i in range(20)) + "".join(arch(x, 106, 17, 58) for x in (24, 50, 169, 195)) + F("M14 172H222", w=1.6, s=P["stone2"])
    s += F("M80 190V62L118 20 156 62V190Z", "url(#brick)", 1.4) + F("M74 66 118 16 162 66 157 70 118 26 79 70Z", P["stone"], 1.2) + bricks(84, 80, 68, 106, 40) + arch(94, 74, 48, 62) + F("M106 80V136M130 80V136M94 100H142", w=1, s=P["stone"] if P is DAY else P["brick2"]) + F("M100 190V160q18-20 36 0v30Z", P["wood"], 1.3) + F("M118 190V150", w=1) + T("M105 162v24M111 158v28M125 158v28M131 162v24") + F("M108 42a10 10 0 1 0 20 0a10 10 0 1 0-20 0", P["stone"], 1.1) + F("M118 42v-6M118 42l4 3", w=1.1)
    save("survey", 236, 200, paint((glow(118, 120, 78, .45)) + s + shrub(20, 194, .7, False) + shrub(216, 194, .7, False)))

for P in (DAY, NIGHT):
    scenery(); ridge(); landmarks()
