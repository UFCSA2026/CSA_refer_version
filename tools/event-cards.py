"""Puts the starting picture cards of the Signature Events together from the Student Hub's drawings:
python3 tools/event-cards.py <folder with hub-*.png, the drawings of hub-art.py rendered from a browser>."""
import sys
from PIL import Image, ImageDraw, ImageFilter
D = sys.argv[1] + "/hub-"; A = "public/art/"
spots=dict(news=(298,428,.95),games=(112,692,.86),buddy=(946,716,.88),eats=(1056,612,.9),carpool=(322,718,.94),vote=(1172,428,.94),raffle=(1362,498,.92),forum=(410,596,.82),market=(1256,676,1),survey=(114,460,.82))
K=2
def scene(m, moon=None, without=()):
    a,b=((251,246,234),(243,229,203)) if m=='day' else ((13,27,51),(36,58,96))
    col=Image.new('RGB',(1,1520));[col.putpixel((0,y),tuple(int(p+(q-p)*y/1520) for p,q in zip(a,b))) for y in range(1520)]
    c=col.resize((4800,1520)).convert('RGBA')
    c.alpha_composite(Image.open(D+f'far-{m}.png').convert('RGBA').resize((4800,1520),Image.LANCZOS))
    if moon:
        x,y,r,f=moon;x=(x+480)*K;y*=K;r*=K
        g=Image.new('RGBA',c.size);ImageDraw.Draw(g).ellipse((x-r*1.3,y-r*1.3,x+r*1.3,y+r*1.3),fill=f+(70,));c.alpha_composite(g.filter(ImageFilter.GaussianBlur(50)))
        g=Image.new('RGBA',(int(r*8),int(r*8)));ImageDraw.Draw(g).ellipse((0,0,r*8-1,r*8-1),fill=f+(255,));c.alpha_composite(g.resize((int(r*2),int(r*2)),Image.LANCZOS),(int(x-r),int(y-r)))
    c.alpha_composite(Image.open(D+f'near-{m}.png').convert('RGBA').resize((4800,1520),Image.LANCZOS))
    for k,(x,y,s) in sorted(spots.items(),key=lambda v:v[1][1]):
        if k in without: continue
        im=Image.open(D+k+f'-{m}.png').convert('RGBA');q=s*.92*K/3;im=im.resize((int(im.width*q),int(im.height*q)),Image.LANCZOS);c.alpha_composite(im,(int((x+480)*K-im.width/2),int(y*K-im.height)))
    return c.convert('RGB')
def crop(im,n,x,y,w):
    h=w*3.15/4;x=(x+480)*K;im.crop((int(x),int(y*K),int(x+w*K),int((y+h)*K))).resize((960,756),Image.LANCZOS).save(A+f'card-{n}.webp',quality=78,method=6)
moon = lambda x, y, r: (x, y, r, (246, 228, 184))
crop(scene("day", (500, 262, 62, (204, 98, 69)), ("games",)), "campus", 30, 150, 560)
crop(scene("day", without=("vote", "raffle")), "fair", 950, 372, 470)
crop(scene("night", moon(690, 250, 92), ("vote",)), "reunion", 420, 130, 760)
crop(scene("night", moon(1060, 262, 40), ("eats",)), "swamp", 1000, 176, 440)
crop(scene("night", moon(1330, 440, 46), ("vote", "raffle")), "night-fair", 950, 372, 470)
crop(scene("night", moon(300, 430, 44), ("news", "carpool", "survey")), "pavilion", 226, 366, 400)
