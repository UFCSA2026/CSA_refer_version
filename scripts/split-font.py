import glob, os, sys, re
from fontTools.ttLib import TTFont
from fontTools import subset
src = glob.glob(sys.argv[1] + '/*.ttf')[0]; repo = sys.argv[2]; out = sys.argv[3]
os.makedirs(out, exist_ok=True)
cmap = TTFont(src).getBestCmap()
def zh(c): return (0x3000 <= c <= 0x303F or 0xFF01 <= c <= 0xFFEF or 0x2E80 <= c <= 0x2FDF or 0x3100 <= c <= 0x31BF
                   or 0x3400 <= c <= 0x4DBF or 0x4E00 <= c <= 0x9FFF or 0xF900 <= c <= 0xFAFF or 0x20000 <= c <= 0x2FA1F)
avail = {c for c in cmap if zh(c)}
# 1. Characters already on the site.
used = set()
for path in glob.glob(repo + '/public/**/*', recursive=True) + glob.glob(repo + '/*.js') + glob.glob(repo + '/*.json'):
    if os.path.isfile(path) and path.endswith(('.js', '.json', '.html', '.md')) and '/vendor/' not in path and '/fonts/' not in path:
        used |= {ord(ch) for ch in open(path, encoding='utf-8', errors='ignore').read()}
core = sorted(avail & used)
# 2. GB2312 level 1 (3755 most common) then level 2, then everything else.
def gb(rows):
    s = []
    for r in rows:
        for c in range(0xA1, 0xFF):
            try: s.append(ord(bytes([r + 0xA0, c]).decode('gb2312')))
            except Exception: pass
    return s
done = set(core); groups = [core]
for seq, size in ((gb(range(16, 56)), 400), (gb(range(56, 88)), 600)):
    seq = [c for c in seq if c in avail and c not in done]; done |= set(seq)
    groups += [seq[i:i + size] for i in range(0, len(seq), size)]
rest = sorted(avail - done)
groups += [rest[i:i + 1200] for i in range(0, len(rest), 1200)]
def ranges(cs):
    cs = sorted(cs); parts = []; start = prev = cs[0]
    for c in cs[1:] + [None]:
        if c is not None and c == prev + 1: prev = c; continue
        parts.append(f'U+{start:X}' if start == prev else f'U+{start:X}-{prev:X}')
        if c is not None: start = prev = c
    return ', '.join(parts)
css = []; total = 0
for i, cs in enumerate(groups):
    if not cs: continue
    name = f'kai-{i:02d}.woff2'
    opts = subset.Options(); opts.flavor = 'woff2'; opts.layout_features = ['*']; opts.name_IDs = ['*']; opts.notdef_outline = False; opts.hinting = False
    font = TTFont(src); s = subset.Subsetter(opts); s.populate(unicodes=cs); s.subset(font)
    font.flavor = 'woff2'; font.save(os.path.join(out, name)); size = os.path.getsize(os.path.join(out, name)); total += size
    css.append(f'@font-face{{font-family:"Huiwen ZhengKai";font-style:normal;font-weight:400;font-display:swap;src:url("/fonts/huiwen-zhengkai/{name}") format("woff2");unicode-range:{ranges(cs)}}}')
    print(name, len(cs), size // 1024, 'KB')
open(os.path.join(out, 'huiwen-zhengkai.css'), 'w').write('/* 汇文正楷 Huiwen ZhengKai by TerryWang, free for commercial use (see LICENSE.md). Split by character so pages load only what they use. */\n' + '\n'.join(css) + '\n')
print('total', total // 1024, 'KB', len(groups), 'files; core chars', len(core))
