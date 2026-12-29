# Chinese font · 中文字体

Chinese text on the site uses **汇文正楷 (Huiwen ZhengKai)**. English text keeps its existing fonts.
The chalk writing on the Events page's board uses **Schoolbell** for English (`public/fonts/schoolbell`, Apache License 2.0).

- `public/fonts/huiwen-zhengkai/huiwen-zhengkai.css` defines the font as `"Huiwen ZhengKai"` with a
  `unicode-range` limited to Chinese characters and punctuation. That's why it can be listed first in every
  font stack in the site's CSS without changing Latin letters or numbers.
- The 13.8 MB font is split into 28 WOFF2 chunks (8.3 MB in total). A browser downloads only the chunks that
  hold characters on the page it shows. `kai-00` (185 KB) has every Chinese character in the site's code and
  default content, so most pages need nothing else. Long posts may fetch a few more 120 KB chunks.
- Bold text uses the browser's synthetic bold, because the font has one weight.
- Post article bodies keep the fonts they were pasted with, so Xiumi and WeChat layouts look as designed.
- License: free for commercial use, see `public/fonts/huiwen-zhengkai/LICENSE.md`.

## Rebuilding the chunks

Rebuild after adding a lot of new fixed Chinese text to the code, so it lands in the core chunk:

```bash
python3 -m venv /tmp/fontenv && /tmp/fontenv/bin/pip install fonttools brotli
curl -sL https://registry.npmjs.org/@fontpkg/huiwen-zheng-kai/-/huiwen-zheng-kai-1.0.0.tgz | tar -xz -C /tmp
/tmp/fontenv/bin/python scripts/split-font.py /tmp/package . public/fonts/huiwen-zhengkai
```
