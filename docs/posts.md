# Posts · 文章

Posts are articles, such as recaps and announcements, that are often first written in Xiumi (秀米) or a WeChat Official Account. The home page shows the newest posts first, from left to right, right below **Upcoming Events**. Each card shows the cover image on top and the title and subtitle below it. A card opens the article at `/en/posts/<slug>` or `/zh/posts/<slug>`.

## Write and publish

1. Sign in at `/admin`, open **Admin dashboard → Posts → All posts** and choose **New post**.
2. Enter a **Title** and optional **Subtitle**. Both appear on the home card.
3. In Xiumi, open the finished article and choose **Copy (复制)**. In WeChat, open the article in a browser and select and copy the content. Click in the editor box and press Ctrl+V or ⌘V.
4. Read the yellow paste report. It counts what was pasted, lists any code that was removed, and warns about images that load from other websites. Choose **Undo paste** to go back.
5. Choose **Import images to UFCSA**, under **Images** or in the paste report. Each external image is downloaded, optimized and saved to the media library, and the article then points to the copy. Images that can't be downloaded stay external and are listed.
6. Set a **Cover image**: upload one, choose **Use first article image**, or paste an address. Add alt text.
7. Choose **Preview**. Use **Desktop**, **Mobile** and **Home card** to check the article before it goes public.
8. Under **Publishing**, choose one of:
   - **Draft**: not public.
   - **Published**: public right away.
   - **Schedule**: published automatically at the chosen time. The time uses your computer's time zone, and the post appears on its first request after that time. No background job is needed.
9. Choose **Save draft**, **Publish**, **Schedule** or **Update**. Ctrl+S or ⌘S also saves.

In **All posts**, use **Duplicate** to copy a post as a new draft, or **Delete** to remove one. Deleting a published post requires publish permission. Editors without publish permission can save drafts only.

### Pinned posts · 置顶

In **All posts**, choose **Pin (置顶)** to put a post at the front of the home Posts row, ahead of newer posts. It gets a 📌 badge on its card. Up to **2** posts can be pinned. When two are pinned, the other **Pin** buttons turn grey until you **Unpin** one. If both are pinned, the one pinned most recently comes first. Pinning needs publish permission, because it changes the public home page. Draft and scheduled posts can be pinned too. They only show on the home page once published, and until then they still use one of the two slots. Deleting a pinned post frees its slot.

The editor shows the article in the same 677px column as the published post, so what you see while editing matches the post page. Publishing, cover and detail settings sit above the editor. Images you upload or import stay private until the post is published or scheduled. The editor, cover box and preview show them through your admin sign-in, and the saved post keeps the normal `/media/…` address.

The toolbar has paragraph styles, bold, italic, underline, strikethrough, text and highlight colors, alignment, lists, links, images, a divider, clear formatting, and undo and redo. **</>** switches to HTML source mode, with **Copy HTML** and **Download .html** for export. Source changes are cleaned when you switch back to the visual editor or save.

## How content is stored and kept safe

- **Database:** D1 (`ufcsa-production`), table `ufcsa_posts`. The schema is in [posts-schema.sql](posts-schema.sql), and the article body is a `TEXT` column holding HTML. The Worker creates the table on the first `/api/posts` request, so no manual migration is needed. Posts live outside the 350 KB site document, so they are **not** part of website version history or the site backup JSON. Use [D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/) to restore the table to an earlier point within the last 30 days.
- **Sanitizing:** HTML goes through one allowlist, [public/post-policy.js](../public/post-policy.js), in three places:
  1. In the browser when you paste, with DOMPurify.
  2. On the Worker before saving, with Cloudflare's HTMLRewriter. This is the check that counts, because the server never trusts what the browser sends.
  3. Again in the visitor's browser before display, with DOMPurify.

  The policy removes scripts, event handlers (`onclick`, `onerror`), `javascript:` and `data:` links, forms, `<style>`, `<object>`, `<embed>`, SVG animation, `<foreignObject>`, and iframes except video players from `v.qq.com`, `player.bilibili.com`, YouTube and Vimeo. Kept iframes get a sandbox. CSS is checked one declaration at a time: `position: fixed` and `sticky`, `expression()`, `behavior` and non-HTTPS `url()` are dropped. Ordinary inline styles stay: colors, fonts, spacing, borders, backgrounds, flex and grid layouts, transforms, alignment and widths.
- **Isolation:** the article renders inside its own shadow root, so the site's CSS can't restyle it and its CSS can't leak into the site. Base styles match WeChat's article view, because Xiumi designs its layouts for WeChat: a 677px column, `* { max-width: 100%; box-sizing: border-box }`, `img { height: auto }`, zero paragraph margins, and scrollable wide tables. The editor uses the same styles in a sandboxed frame, so what you edit is what visitors see.
- **Images:** uploads use the existing media library (JPEG, PNG, WebP, AVIF and GIF; GIFs over 1.5 MB become still images). Uploaded images become public when the post is published or scheduled. External images keep working only while the original host serves them. WeChat (`mmbiz.qpic.cn`) blocks many requests from other websites, and Xiumi links can expire, so import them before publishing. The editor asks before publishing a post that still has external images.

## Dependencies and setup

- **DOMPurify 3.5.2** is bundled at `public/vendor/purify.es.mjs` (Apache-2.0 or MPL-2.0). There is still no `package.json`. To update it, download `dist/purify.es.mjs` from the npm package and replace the file.
- **HTMLRewriter** is built into Cloudflare Workers.
- **No new bindings or secrets.** The feature uses the existing `DB`, `CMS` and media storage. `wrangler.jsonc` routes `/posts` and `/posts/*` through the Worker.
- Deploy as usual. Optionally create the table ahead of time with `npx wrangler@4 d1 execute ufcsa-production --remote --file docs/posts-schema.sql`.
- Test locally with `TEST_MANAGER_PASSWORD=… node tests/posts.mjs` against `npx wrangler@4 dev --local`. The fixtures in `tests/fixtures/` imitate Xiumi markup and common attacks.

## Xiumi features that can't be kept safely

| Feature | What happens | What to do instead |
|---|---|---|
| JavaScript effects, such as tap-to-reveal, slide-to-unlock, voting and forms | Scripts and event handlers are removed. The content stays, without interaction. | Put the interactive version on an H5 page (below). |
| SVG animations (`<animate>`, `<set>`, `animateTransform`) and SVG "interactive" templates | Animation tags are removed, so the SVG shows its first frame. | Use a GIF, or an H5 page. |
| Complex SVG with `<foreignObject>`, external `<use>`, masks or filters | Those parts are removed. Simple shapes, gradients and text are kept. | Export the graphic as PNG and upload it. |
| CSS keyframe animations and transitions | They need `<style>` blocks, which are removed. | Use a GIF. |
| `position: fixed` and `sticky` (floating buttons, sticky headers) | Dropped, so the element stays in the normal flow. | None needed for normal articles. |
| WeChat-only widgets: voice (`mpvoice`), mini programs, profile cards, QQ Music, Channels videos | Removed. | Link to them, or embed a Tencent Video player. |
| Embedded third-party pages or arbitrary iframes | Removed, except the video hosts listed above. | Link out. |
| H5 pages (秀米 H5) | Not part of the article body. | Paste the H5 link into **Xiumi H5 page**. The post page embeds it in a sandboxed frame above the article, with an **Open full screen** link. |
| `vw` and `vh` units, and media queries | Inline `vw`/`vh` are relative to the visitor's window, not the 677px column, and media queries need `<style>`. | Prefer percentages. Check **Mobile** preview. |
| Fonts the visitor doesn't have installed | The browser uses a fallback font, as WeChat does. | None needed. |

An H5 page is only shown in the frame if Xiumi allows its pages to be embedded on other sites. If the frame stays blank, visitors can still use the full-screen link.
