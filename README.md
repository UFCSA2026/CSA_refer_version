# UFCSA Website

The University of Florida Chinese Student Association website · 佛罗里达大学中国学生会官网

[Live site](https://ufcsa.org/) · [GitHub](https://github.com/UFCSA2026/CSA_refer_version) · [Admin portal](https://ufcsa.org/admin)

The bilingual site uses HTML, CSS, and vanilla JavaScript in `public/`. `worker.js` handles routing, accounts, and publishing. `wrangler.jsonc` configures the Cloudflare Worker and storage bindings. `public/content.json` supplies the content before the first publish.

## Run locally · 本地开发

Install Git and Node.js 22 or later. Use Node.js 24 for the local account tests.

```bash
git clone https://github.com/UFCSA2026/CSA_refer_version.git
cd CSA_refer_version
npx wrangler@4 dev --local
```

Open [localhost:8787](http://localhost:8787). Wrangler emulates storage and email locally. For account tests, set `EDITOR_ORIGIN` in `.dev.vars` to the local URL and use a disposable local President credential. Keep credentials and test verifiers out of Git.

## Commit and open a PR · 提交代码

Using an AI assistant? The team's rules for it are in `AGENTS.md`, and `CLAUDE.md` points to them. If your tool doesn't read either file by itself, start with: “Read AGENTS.md and follow it.”

Start each task from the latest `main`. Use a branch such as `feature/event-gallery`, `fix/mobile-nav`, or `content/sponsor-update`. The example stages a README edit. Use the paths you actually changed.

```bash
git switch main
git pull --ff-only origin main
git switch -c docs/shorten-readme
git status
git add README.md
git commit -m "docs: shorten the contribution guide"
git push -u origin docs/shorten-readme
```

Open a pull request into `main`. Say what changed, link the issue if there is one, list what you tested, and add screenshots for visual changes. Request review and check the Cloudflare build before merging. Common commit prefixes are `feat`, `fix`, `style`, `content`, `refactor`, `docs`, and `chore`.

To update your feature branch, run `git fetch origin` and `git merge origin/main` while on that branch. If Git reports conflicts, edit the affected files, stage them with `git add`, commit the resolution, and push again. If you work from a fork, run `git remote add upstream https://github.com/UFCSA2026/CSA_refer_version.git` once. Then `git fetch upstream` and `git merge upstream/main` to sync your branch. Open the PR against UFCSA's `main`.

## Deploy · 部署

**Pushes to every branch in the connected UFCSA repository can trigger a Cloudflare deployment.** Merging to `main` automatically deploys the production Worker, `web2026version2`, to `ufcsa.org`. Other branches run the non-production command configured under **Workers & Pages → web2026version2 → Settings → Build**. If that command runs `wrangler deploy` against the production Worker, a branch push can update the live site too. Use the build's preview URL if one is available. [Cloudflare Workers Builds configuration](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)

For an intentional manual production deploy, run the same command as the production build from the repository root on an up-to-date `main`.

```bash
npx wrangler@4 deploy
```

Keep the existing Worker, custom domain, DNS, and storage bindings. After deploying, check `/en`, `/zh`, `/admin`, `/api/site`, and `/sitemap.xml`.

While branch pushes update the live site, **the latest push wins**: the site shows only what is on that branch. A push to `main` hides features that are still in an open pull request, and a push to that branch hides whatever is new on `main`. Nothing is lost. Use **Rollback** below to bring a version back, then merge the two branches so that both sets of changes stay online.

### Roll back a bad deployment

1. For automatic deployments from `main` only, open **Workers & Pages → web2026version2 → Settings → Build → Branch control**. Set **Production branch** to `main`, turn off **Enable Preview Builds** (called **Builds for non-production branches** in older dashboards), and save. [Branch settings](https://developers.cloudflare.com/workers/ci-cd/builds/build-branches/)
2. If the bad version is already live, open **web2026version2 → Deployments**. Find the last known-good version from `main`, open its **⋯** menu, and select **Rollback**. Check `ufcsa.org` after the rollback. [Rollback guide](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/)

## Edit and publish content · 编辑和发布

- Sign in at `/admin` and select **Edit website**. Choose a page and edit its English and Chinese content. Use **Add section** for text and images, event cards, galleries, or links. Preview desktop, mobile, and both languages. Wait for **Draft saved to cloud** before switching devices. **Publish site** updates the live site without a GitHub push. If something blocks publishing, the status names the exact item and field, such as *Partners → “Gator Print” (#7 of 19): Chinese name is empty*, and a partner with a problem is outlined in red with a **Fix** button that opens it.
- Choose a page under **Pages** to open [Page settings](docs/page-settings.webp). Select **English** or **中文**. **Page name** sets the navigation label and browser tab, such as **UFCSA | Events**. On Home, **Site name** sets the tab prefix across public pages. Page URLs stay stable when names change.
- **Boxes, buttons and labels:** click a box in the preview to open its text in both languages, icon and link. This covers the home banner's buttons, **Get involved**, the social media accounts and their QR code pop-ups, the ways to partner, the Resources banner, campus links and resource groups, the Student Hub's place names, and the **First Week at UF** checklist, which has its own row under **Pages**. **+ Add**, **↑ ↓** and **Remove** change the list where its number isn't fixed, and **Restore original** brings back the wording it came with. Headings, small buttons and messages are under **Buttons & labels** in each section; an empty box uses the original wording. **Link** offers every page, the Student Hub places, resource entries, the QR codes, check-in and the partner form, or a web address (https), email or phone number. The defaults are in `public/site-content.js`; changes are saved with the site under `cards` and `texts`.
- **Top background** under each page's settings is the photo behind the page title, shared by both languages. Pick a page in the website editor (or click its title in the preview), then upload, crop or choose a photo. **Remove photo** brings back the original look. On the Student Hub it replaces the sky and distant hills. Home, About and Partners use the same photo as their banner section.
- **Search appearance** previews the search title and description. Leave fields blank for automatic suggestions. **Link preview image** uses the home banner by default. Upload a photo or pick one from the media library to customize it. **Allow indexing** controls both languages and the sitemap at `/sitemap.xml`. Disabling it keeps the page public. Search engines decide the final wording and may take time to revisit a published page.
- In **Events → Event calendar**, enter the Gainesville date, titles in both languages, time, location, and an optional HTTPS link. Add photos with bilingual descriptions and captions. The first photo is the poster. **Home → Upcoming events & gallery** and **Events → Event calendar** edit the same list. The panel has two parts. **Upcoming events** lists every upcoming event with a **Show on website** switch. **Gallery** holds up to 10 chosen events: drag events from **All events** into **In the gallery** (or use **+ Add**), and drag or use ↑ ↓ to set the order, with the first one shown first. **Edit picture** on a gallery event sets the picture shown on the wheel (upload, the media library or a URL) and its circle crop. Leave the picture empty to use the poster. The crop is shared with the **Gallery circle crop** in the event's details. Gallery events can be past or upcoming, and hidden events can still be in the gallery. Until the gallery list is edited, the gallery shows up to 10 of the newest past events. The wheel always has 10 segments, repeating events when there are fewer. Each part has **Headings & messages**, and **Display & timing** sets compact mode, autoplay and the interval (2–60 seconds, default 5). **Show this event** controls each listing. Use **Publish site** to update both pages and languages. Open Home and Events tabs check for changes every minute and when returning to the tab. Each listing moves to Gallery at its Gainesville start time. Older entries without a start time move at midnight after the event date. Use the arrows to order events with identical start times. **Signature Events** supplies the home banner slides and the separate highlights on Events. Saved calendars replace the [GatorConnect defaults](https://gatorconnect.ufl.edu/organization/csa/events), even when empty or hidden. Placeholder cards are skipped.
- On **Home**, the statistics and the **Partner with us** button come before **Get involved**. **Join our community** lists the social media accounts, shared with the footer (WeChat and RedNote open their QR codes) and always comes right after that button. **Get involved** links to the first-week guide, mentoring, volunteering and the forum until its boxes are changed. Sites saved with the earlier order change once; after that, use ↑ ↓ in the website editor to reorder or hide them. The Contact page still shows the Join our community description and email button. **Become a sponsor** is only on the Partners page.
- **Partner with us** on Home and **Become a sponsor** on the Partners page open the same message form (name, organization, email, partner type and message) with the UFCSA WeChat code beside it. Messages are emailed from `accounts@ufcsa.org` to the partnership email under **Home → Sponsors & partners**, or the site email, and replies go to the sender. They are not stored on the website. Each visitor can send 5 an hour and the site 30. Run `node tests/partner-message.mjs` after changes.
- **Admin dashboard → Partners** (also **Home → Sponsors & partners** in the website editor) manages one list of partners. **+ Add partner** asks for an optional logo (upload, media library or URL; **Remove photo** takes it out, and a partner without one shows its name in the box), a bilingual name and description, an optional website and an optional social media link (Instagram, RedNote, WeChat, LinkedIn and others are named automatically). Tick any of **Sponsors**, **Organizations** and **Local Partners** to sort partners by type; the dashboard has a filter for each, and the home page is unchanged by them. Choose a **white or black box** behind the logo, and optionally add a **contact** (email and phone become links) and an **address** (opens in Google Maps). Start a new line for each paragraph of the description. Tick **Annual Partners** for the fixed row of cards with names, **More Partners** for the logos that scroll from right to left (visitors can also drag them with the mouse, swipe on a phone or scroll sideways on a trackpad; the row pauses on hover), both, or neither to keep a partner without showing it. **Edit** changes any of this later; ↑ ↓ set the order; **Delete** removes a partner. Clicking a partner on the website opens a pop-up: the logo, Visit website, the social link, contact and address on the left, and the name and description on the right. A long description scrolls on its own; on phones the pop-up stacks and scrolls as one. The headings, the contact button and email, and the Partners page text are edited only in the website editor, under **Home → Sponsors & partners**. The contact button uses the site email unless you specify another address. Removing a photo in the **Media Library** also takes it out of any partner logo, on the live site and in saved drafts; the partner stays and shows its name. A photo that is still used anywhere else (events, galleries, posts) can't be removed until it's taken out there. Sites saved with the earlier Platinum Sponsors and More Partners lists keep showing as before and move to the new list on the next edit. Choose **Publish site** to make changes public. The Gallery photo slider uses the event calendar autoplay and interval settings.
- In **Resources → Directory entries**, assign each entry to **New to UF**, **Find a mentor**, **Career and internships**, or **Sports and activities**. On the **About** page, **Our story**, **Board**, **Departments**, **Clubs** and **A year with UFCSA** each have their own entry under **Page sections**, with every text in both languages and every photo. Clicking a card in the preview opens its fields. Clicking an annual event opens its photo, **Time and place**, **Details** and link, all set there. The first two milestones also appear on the hidden faces of the logo cube, which visitors can drag or turn with the arrow keys and which spins by itself every few seconds. Motion is reduced for visitors who ask their device for less. Board members show "To be announced" until a name is entered. A person, club or event without a photo shows a placeholder. The menu and footer list About, Events, **Student Hub** (the forum, still at `/forum`), Resources and **Partners** (formerly Sponsor, still at `/sponsor`). The Contact page is no longer in the menu but still opens from links on the site. Each page supports extra sections.

- **Partners → Sponsors** shares the partner list and contact settings with Home. To change where a partner shows, tick or untick **Annual Partners** and **More Partners** on it; its logo stays. The Home visibility switch only affects Home. The Partners page also lets you edit its cover, statistics and three bilingual partnership descriptions. Sites with saved lists keep those lists, including intentionally empty ones.

## Accounts and permissions · 账号与权限

- Students sign up at `/account` with an `@ufl.edu` email and a password of at least 12 characters with a letter and a number. After the emailed code creates the account, they fill in their first and last name, optional Chinese name, degree, class year, major and gender. Name, gender, class year and degree can’t be changed once saved (a blank Chinese name can still be added). Anyone who can manage users can fix a mistake under **People → Manage → Correct details**; the activity log records which details changed. The rules are in `public/member-fields.js` and the server checks them too. Anyone with a non-UF address can verify and apply at [/account/request](https://ufcsa.org/account/request). Under **People → Signup requests**, admins with permission to manage admins can approve or reject applications. Approval creates a regular account. Membership, board status, and organization titles are managed separately from portal access.
- The President or a delegated admin can grant access under **Website access → Admin accounts**. Choose **Add existing user** or **Add admin**, pick a role and permissions, then confirm with your own password. Existing users keep their email and password and sign in separately at `/admin`. **Remove admin access** keeps the member account and profile.
- Web Managers manage users. Web Managers and Web Editors edit drafts, with separate permissions for uploads and publishing. Viewers have read-only access. The verified `fengh@ufl.edu` account receives a one-time Web Manager grant with the President's permissions on its first successful admin sign-in.
- Member profiles support bilingual names, class year, affiliation, major, gender, bio, avatar, and banner. Site and admin sessions last up to eight hours. Changing or resetting a password ends both sessions. The protected President account can change its password at `/admin/profile`. For recovery only, use `node tools/manager.mjs issue president`, store the temporary password privately, deploy the generated verifier, then change the password after signing in.
- Cloudflare Email Sending uses `accounts@ufcsa.org` for verification codes and single-use password reset links. Sending to arbitrary recipients requires Workers Paid. Workers Free can send to verified destinations. [Cloudflare Email Sending setup](https://developers.cloudflare.com/email-service/get-started/send-emails/)

### Board and portal roles · 理事会与后台权限

- **People** has one directory with **All users**, **UFCSA Member**, and **UFCSA Board** views. Open **Manage → Membership** to assign a department, such as Technology (技术部) or The Boss (老大). Use the **Departments** tab to manage names in both languages. Reassign members before removing a department. Department assignments and board appointments grant no admin permissions.
- **People → UFCSA Board** (理事会) shows the eight positions on the About page: President, Vice President, Treasurer, Secretary, and the Tech, Media, Event and PR Department Leads. **Assign** picks a member (or someone without an account), the name to show and a photo. Saving publishes it to the About page at once, as a new site version, and needs permission to publish. Drafts keep their other changes, but an editor open at that moment must be reloaded. One person holds each position. **Board position** under **Manage → Membership** sets the same positions, and a department lead joins that department. Only the name, photo and position become public.
- **Website access → Admin accounts** groups accounts by portal role and shows each person's effective access. **Role permissions** sets the maximum access for each role. Confirm changes with your current admin password. The server applies changes on the next request. Refresh an already open dashboard to see updated controls.
- The President can change Web Manager and Web Editor limits. Web Managers can adjust Web Editor limits within their own permissions. Disabling drafts and media also disables uploading and publishing. Individual restrictions remain in place. The President retains full access and Viewers stay read-only.
- Department and role changes appear in Version history. Cloudflare stores the settings in the CMS and mirrors revisions to D1 (`ufcsa_management`) and the backup bucket (`management/`). Reverting a website version leaves access and department settings unchanged.
- The header shows the signed-in user's photo and first name. Use the menu for profile, forum identity, password changes or sign-out. The ENG and 中 control switches languages. Back and Forward restore public pages without waiting for the forward animation.

## Ask UFCSA mascot · 吉祥物

- The 3D gator in the bottom right corner is made in code, following the UFCSA mascot design sheet. `public/gator-model.js` holds its shape, `public/gator.js` its colors and animations, and `public/ask-ufcsa.js` decides when it waves, plays a random animation or shows a chat bubble (the bilingual lines are at the top of that file).
- `public/ask-gator.webp` is a picture of the same gator. Visitors see it until the 3D version is ready, or instead of it when their browser has no WebGL.

## Student Hub · 学生中心

- The hub is the page at `/en/forum` and `/zh/forum`. The front page is one painting: the UF campus as a modern Chinese landscape scroll, with the gator on a bridge over Lake Alice. Every feature is a landmark: news (Century Tower), games (a live oak), buddies (Lake Alice), Gator Eats (Archer Road), carpool (Museum Road), vote (The Swamp), raffles (the Bat House), forum (Plaza of the Americas), market (Turlington Plaza) and surveys (Smathers Library). A landmark opens its feature as a page with a link of its own, such as `/en/forum?stall=carpool`. Older forum links still work.
- The picture is lit for day or night by the time in Gainesville, and visitors can switch it. The landmarks are drawn in `public/hub-art.js`, the campus and everything that moves in `public/hub-campus.js`, where each landmark stands is in `public/hub-page.js`, and the colors of day and night are at the top of `public/hub.css`.
- **Dressing room:** it stays closed until a visitor presses **Dress up** on the stage. Visitors change the gator's scales, face paint, headwear, glasses, outfit, neck, back, hand, friend and backdrop. The gator starts in the classic look. A chosen look stays in the visitor’s browser and the gator wears it on every page. **Share** makes a link and **Photo** saves a picture. The shapes, colors and ready-made outfits are in `public/gator-wardrobe.js`, the fabrics in `public/gator-paint.js` and the backdrops in `public/hub-scenes.js`. After changing the wardrobe, redraw its small pictures with `node scripts/gator-pictures.mjs` (needs Playwright and the site running locally).
- **Manage → Student Hub** runs announcements, raffles, competition votes, surveys and event stamps. Editors save drafts; publishing, closing, drawing, pinning and deleting need publish permission. Opening and closing times use UF time. **Member posts** removes anything unsuitable, and muting someone in **People** also stops them posting here.
- **At an event:** open **Big screen** on the projector. It shows a QR code and live results or raffle entries, and reads only public data, so nobody needs to be signed in on that computer. For a raffle, use **Close entries**, then **Draw one**: the name rolls on the big screen. Each person can win once per raffle, and the winner sees a claim code to show you. **Return** draws again if a winner has left.
- **Privacy:** members appear under their forum name. The contact in a buddy, carpool or market post is only shown to people who join it, and theirs only to the person who posted. Posts are deleted a week after their date, or 30 days after posting plus a week. Survey answers reach the board without names. Fortune sticks, the wheel and the team splitter keep nothing on the server.
- The whole hub, forum included, needs a student account with a finished profile. Visitors get a pop-up to sign in or sign up, and the server refuses to send hub and forum content without one. Only the big screen (`?show=`) runs without an account. Votes can be changed until voting closes, and everyone has three restaurant hearts a month. The server side is `hub.js` (tables in D1) and `hub-riddles.js`, limits and choices shared with the page are in `public/hub-fields.js`, and `node tests/hub.mjs` checks them.

## Forum and media · 论坛与媒体

- The English and Chinese forums share four boards. Members can read. An active, unmuted member account can post and delete its own threads or replies. At `/account#forum-settings`, members choose a web name or localized real name. An empty web name gets a Gator nickname. Changes apply to past posts. Email stays private, and deleted accounts leave posts under a nickname. The forum lives in D1 independently of site version history.
- **Manage → Media Library** accepts JPEG, PNG, WebP, AVIF, and GIF images up to 25 MB and MP4 or WebM videos up to 90 MB. Images are optimized. Videos are served as uploaded, so use a browser-compatible codec. Choose a shared folder or create one. Moving a file preserves its URL, and a published file keeps its old URL after renaming. The **×** on a file removes it from the website: its URL stops working and it leaves any event gallery. If the file is a partner logo, removing it also takes it out of that partner on the live site and in saved drafts, and the partner shows its name instead. Any other use blocks removal: it is refused while the published site, the current draft, a post or a Student Hub vote still uses the file, and the message says where. Remove it there (and publish) first. Removing a public file needs publish permission. The backup copy is kept, so an administrator can still recover it. The × is not shown in the photo picker.
- Choose an image from the library or paste an HTTPS URL. Draft uploads are private until a publisher uses **Publish URL** or publishes a page referencing them. Public files can remain accessible after a page stops using them. Use descriptive file names and localized alt text, and keep the originals.

## Chinese font · 中文字体

Chinese text uses 汇文正楷 (Huiwen ZhengKai), split into small chunks so pages download only the characters they show. See [docs/fonts.md](docs/fonts.md).

## Posts · 文章

- **Admin dashboard → Posts** creates articles for the home page's Posts row, which sits below Upcoming Events with the newest post on the left. Each card shows the cover, title and subtitle and opens `/en/posts/<slug>`.
- Paste articles straight from Xiumi (秀米) or WeChat. The editor keeps their inline layout, lets you import external images to the media library, previews desktop and mobile, and saves drafts, publishes, or schedules for a later time. Animated Xiumi H5 pages are embedded from a link instead of the article body.
- Posts are stored in D1 (`ufcsa_posts`) and are not part of website version history. See [docs/posts.md](docs/posts.md) for the schema, sanitizing rules, setup and the Xiumi features that cannot be kept.

## First week and event links · 新生指南与活动入口

- Open the checklist from Resources or after check-in. Edit it under **Pages → First Week at UF** in the website editor. Both languages share the checks saved in this browser. The Worker adds the published checklist to `/first-week`; without it the page shows the original one.
- In **Event calendar → Registration and links**, use the organizer’s HTTPS URL and enter link text in both languages. Use “RSVP” only when that page accepts registrations. Include the time zone when entering a deadline. Leave unconfirmed fields empty.
- Put the building and room in **Location**. A Reitz Union map opens the building address. The card and calendar copy keep the room. Enter Gainesville times. An event without an end time offers a start-only `.ics` file. Older date-only events offer an all-day reminder. A saved event won’t update automatically or register anyone.
- Run `node tests/event-actions.mjs` for calendar exports and `node tests/first-week.mjs` against local Wrangler. Check the actual guide and Resources links in both languages after a release. The app can return HTTP 200 even when a page is missing.

## Backups and checks · 备份与检查

- **Advanced → Version history** shows published versions and activity. Preview an old version and use **Revert to this version** to publish it as a new version. In the editor, **Backups** provides checkpoints, comparisons, and draft recovery. Download a copy of the live site after important updates and store it outside Cloudflare. The portable JSON contains public content and referenced photos. Back up videos and library folders separately.
- The SQLite Durable Object `ufcsa` is the source of truth. A second object, `ufcsa-published-backups-v1`, holds copies of published content. The Worker mirrors site, media, profile, and draft metadata into D1 (`ufcsa-production`) and uses private R2 buckets for uploads (`ufcsa-media` and `ufcsa-private`) and backups (`ufcsa-backups`). Check **Storage sync** and Worker logs if mirror jobs stay pending. Keep the CMS namespace and migration stable. To restore from R2, keep each backup document with its matching media files.
- To run regressions against local Wrangler, use `node tests/search.mjs`, `node tests/events.mjs`, `node tests/forum-identity.mjs`, `node tests/media.mjs`, `node tests/accounts.mjs`, `node tests/management.mjs`, `node tests/board.mjs`, `node tests/backups.mjs`, `node tests/posts.mjs`, or `node tests/hub.mjs` as relevant. `node tests/site-content.mjs` and `node tests/about.mjs` need no server. Set `TEST_MANAGER_PASSWORD` to the local credential where required. `TEST_MANAGER` defaults to President and `TEST_PORT` defaults to 8787. Run account and backup tests sequentially and use isolated local storage.

## Ask UFCSA

The chat launcher appears on public pages. Common questions use published website content directly. If no Gemini model or key is configured, other questions direct visitors to Contact.

For local Gemini testing, set `GEMINI_MODEL` to the team's Gemini API model ID and `GEMINI_API_KEY` in the ignored `.dev.vars` file. On a deployed Worker, configure the model as an environment variable and the API key as a Worker secret.

`node --test tests/ask-ufcsa.mjs` verifies the endpoint with a simulated Gemini response. Use a real local or preview request to verify the chosen model and credentials.
