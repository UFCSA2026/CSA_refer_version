# UFCSA Website

University of Florida Chinese Student Association 官方网站开发项目。

Website: https://ufcsa.org/

GitHub Repository:  
https://github.com/UFCSA2026/CSA_refer_version

本项目主要使用：

- `HTML`
- `CSS`
- `Vanilla JavaScript`
- `Git / GitHub`
- `Cloudflare Workers`

网站通过 GitHub repository 管理代码，并通过 `Cloudflare Workers` 自动部署（Deploy）。

---

# 1. Project Structure 项目结构

- `public/` contains the HTML shell, styles, JavaScript, seed content and images served by Cloudflare Workers.
- `worker.js` handles sign-in and publishing. Only the site document is public.
- `wrangler.jsonc` binds the SQLite-backed SiteEditor Durable Object.

# 2. How the Website Works 网站如何运行

Use **Login** at the right edge of the header to sign in without leaving the current page. Select the avatar to open `/account`. Regular signup requires a verified @ufl.edu address. User accounts default to Students. Only explicit admin records can sign in at /admin. President is the protected primary administrator. Sessions are saved in sessionStorage for up to eight hours. Members with portal access use their existing user email and password for both sign-ins. Previous separate admin passwords no longer work. User login never grants editing privileges. Sign in separately at `/admin` to open `/admin/dashboard` in a new tab. Signing out or signing in again affects only that portal. A reset link opens the portal where it was requested. Changing or resetting a password updates the shared credential and signs out both sessions.

The private profile supports a name, optional Chinese name, affiliation, graduation year, major, gender, short bio, profile picture and banner. The browser crops photos to JPEG before upload. Profile images stay separate from public site media. Students can update their own details and password. Email accounts can request single-use password reset links.

At `/admin`, the President and any Web Manager with delegated admin permissions can grant and revoke admin access. Web Managers can manage users. Web Managers and Web Editors can work on drafts, with separate per-account permissions to upload website images and publish. Neither permission is required to save a local draft. Viewers see the live site without access to account lists or site editing. Personal profile photos are independent of website uploads.

The verified `fengh@ufl.edu` account receives Web Manager access with the President's permissions the first time it successfully signs in at `/admin` with its own password. The grant is recorded once so removing the access later takes effect.

Under **Manage → Accounts → User account**, President and Web Managers can choose **Membership** to assign Students, UFCSA Board or UFCSA Member. Membership edits only change membership and the organization title. They require an authorized session without another password prompt. **Reset password** requests a reset link to the user’s own email. **More** opens moderation actions with separate confirmation. Under **Manage → Role**, **UFCSA Board** lists board members. **UFCSA Member** includes both board members and other members. Membership and titles never grant portal access. For users without admin access, these managers can also mute profile editing, suspend sign-in or delete the account.

In **Role → UFCSA Member** or **UFCSA Board**, select **Manage**. President and Web Managers can edit the organization title and switch **Board** on or off. Turning it off keeps the person in UFCSA Member.

To switch **Admin** on, sign in with permission to manage admin accounts. Confirm with your own password and select **Save changes** to give the member Viewer access immediately. Under **Admin account → Portal access**, choose a different role or permissions. Previously pending requests still require **Confirm admin access** or **Cancel setup**. Turning off Admin preserves membership and user sign-in. Unavailable dashboard tabs are disabled. The Worker checks permissions on each request.

In **User account**, the President and Web Managers can select **Non-UF signup link** to copy or open `https://ufcsa.org/account/request`. This reusable link lets anyone with a non-UF address apply. Applicants must verify their email. An admin with permission to manage admins reviews **Pending requests**, selects **Approve** or **Reject**, and confirms with their own password. This list refreshes every minute while visible or on **Refresh**. The activity log records each decision. The portal does not send a decision email.

Pending applications are kept separately in the CMS. Approval creates a regular user, syncs the profile to D1 and enables sign-in with the chosen password. Rejection removes the application and allows a new request. Neither action grants administrative privileges.

To grant portal access, an admin with permission to manage admins can select **Add existing user** under **User account** for a verified, active account with its existing password. For a new admin email use **Admin account → Add admin**. Choose the access role and permissions, then confirm with your own password. Older records without an explicit admin role require manual enrollment. Admins who also have a user login appear under User account with membership controls only. **Change password** is a separate button beside **Portal access**. Use **Remove admin access** to preserve the user profile and membership. **Delete account** removes the entire account. Granting or editing portal permissions requires a fresh sign-in. Removing portal access ends the admin session.

会长和网站主管可在“管理 → 账号 → 用户账号”设置会员身份，在“角色”下查看理事会和会员名单。在“UFCSA 会员 → 管理”打开“理事会”后，成员同时出现在两个名单中。只有会长可以开启“管理员”。输入会长密码确认保存后，会员即可使用原邮箱和密码登录管理后台，默认权限为只读。会长可在“管理员账号”中调整角色与权限。关闭管理员权限会保留用户账号和会员身份。会长和网站主管可在“用户账号”点击“非佛大邮箱注册链接”复制申请链接。申请人验证邮箱后，只有会长可在“待审核申请”中通过或拒绝申请。审核通过后，申请人可使用原密码登录普通用户账号。授予后台权限需由会长在“用户账号”点击“添加已有用户”，或在“管理员账号”添加新管理员。

Enable [Cloudflare Email Sending](https://developers.cloudflare.com/email-service/get-started/send-emails/) for `ufcsa.org` so `accounts@ufcsa.org` can send signup codes and password reset links. Public signup with arbitrary recipients requires Workers Paid. On Workers Free, each recipient must also be a verified Email Service destination. For local testing, set `EDITOR_ORIGIN` in `.dev.vars` to the local Wrangler URL. Local email is simulated.

President can change the password at `/admin/profile`. For recovery only, run `node tools/manager.mjs issue president` in a private terminal, keep the generated password in a password manager and deploy the new verifier. Change the temporary password after signing in. The old manager username is retired.

学生在 `/account` 使用佛大邮箱注册并验证。管理员在 `/admin` 管理账号、分配权限及社团职务。点击“编辑网站”，填写中英文内容，预览后发布。活动列表中的前两项也会出现在首页轮播中。可粘贴公开的 HTTPS 图片和报名链接。草稿仅保留在当前页面，刷新或离开前请先保存。若遇到版本冲突，请先复制修改内容再刷新。

Run `node tests/accounts.mjs` with Node 24 against local Wrangler only. Set TEST_MANAGER_PASSWORD to a local recovery credential, TEST_MANAGER to its username (defaults to President), and TEST_PORT if using a port other than 8787. The test reads simulated email from Wrangler’s local directory.

# 3. Content 内容

Sign in at `/admin` and choose **Edit website** to open the visual site editor. Choose a page or section on the left, edit English and Chinese content on the right, and check the desktop or mobile preview before publishing. Use **Add event** for Signature Events or **Add section** for text and images, event cards, a gallery, or resource links. The logo links to the homepage. Navigation is fixed to About, Events, Resources, Sponsor, Contact and Forum under both `/en` and `/zh`. Each page has its own title and extra sections. Its built-in content is shared with the homepage. Previous custom pages are excluded from navigation and the next editor draft. Archived data is unchanged.

Select **Home** or another page in the editor to change its bilingual **Page name**, **Search title**, and **Search description**. The page name supplies the browser tab and navigation label. The home page also lets you set the preferred site name for search. Switch the preview language to see each localized search result and select **Publish site** to update the public metadata. The sitemap lists the canonical English and Chinese pages at `/sitemap.xml`.

Under **Resources → Directory entries**, each entry has a **Resource group**. The public Resources page shows New to UF, Find a mentor, Career and internships, and Sports and activities. Existing entries use their default groups until an editor changes them.

### Event calendar

In **Events → Event calendar**, add the date in Gainesville, both titles, time and location, and an optional HTTPS link. Use **Add photo** for each image, then fill in the image description and caption in both languages. Today's events stay in Upcoming through midnight Eastern time. Use the arrows to order events on the same day. Signature Events still supplies the homepage cards. The public views skip cards with the default title pair `New event / 新活动`.

Older publications start with four listings from [UFCSA on GatorConnect](https://gatorconnect.ufl.edu/organization/csa/events), including the [orientation poster](https://gatorconnect.ufl.edu/event/12659789). Once saved, the editor's calendar takes precedence, even when empty or hidden. Run `node tests/events.mjs` to check dates, saved content, photos and server rendering.

### Community forum

The forum at `/en/forum` and `/zh/forum` shares four boards across languages. Trending is a topic board. Visitors can read posts and replies. Writing requires an active, unmuted user session. Admin sessions alone do not authorize posting. Users can choose **Web name** (default) or **Real name** at `/account#forum-settings`. A blank web name uses a random Gator nickname. Real names follow the site language, falling back to the English name when no Chinese name is available. Both modes show the saved two-digit class year and degree. N/A years are omitted. The preview covers both languages. Changes affect all old and new posts and replies, including Confessions. Email addresses are excluded from public author data. People can still share private information in their own messages. Authors can delete their replies or their own thread including its replies. Deleting an account leaves its posts under the generated nickname and removes the class label.

The first forum request creates the indexed `ufcsa_forum` table in the Worker's existing D1 binding. Live messages are separate from site version history and are omitted from editor previews. Published site restores do not roll back discussions. Run `tests/accounts.mjs` on a local Wrangler instance to exercise forum permissions, privacy and deletion.

Use **Upload photo** to add JPEG, PNG, WebP, or AVIF images from your computer. The editor resizes them before upload. Wait for **Draft saved to cloud** before changing devices. Each editor has one private cloud draft. Incomplete forms stay local until valid. Draft photos appear publicly only after publishing. **Publish site** updates the working website through the editor without a GitHub push or Worker redeployment.

## Media library · 媒体库

Open **Manage → Media Library** on the dashboard. **Edit website** is at the top right. You can upload files here without signing in to Cloudflare.

- **Images** (`/admin/media`) accepts JPEG, PNG, WebP and AVIF files up to 25 MB. The portal optimizes images for the web. Keep original-resolution photos separately.
- **Videos** (`/admin/media/videos`) accepts MP4 and WebM files up to 90 MB. The portal serves the original video with byte-range support for seeking. Use browser-compatible codecs, as the portal does not transcode video.
- Both tabs share **Events**, **Board**, **Sponsors** and any folders created with **Add folder**. Existing files start in **Unfiled**. Choose a folder before uploading or use **Move** on a file. Counts reflect the current media type. Moving a file preserves its URL and visibility.
- Set a unique URL name such as `spring-festival`. **Copy URL** gives a link such as `https://ufcsa.org/media/spring-festival`. **Edit URL** assigns a new name. Previous names remain reserved and continue serving the same published file.
- Use **Choose from media library** or paste an image link into **Image URL**. The editor stores the stable image ID. Use a public video link in a link field.
- Website editors can browse public files and shared library uploads. Upload permission is required to create folders, move files, upload and edit URL names. Renaming live URLs also requires publishing permission. Publishers can use **Publish URL** or publish a page containing a photo to make it public. Public files can be cached and remain accessible after removal from a page. Direct uploads in an individual editor draft remain private to that editor until published. Profile pictures and banners are excluded.
- R2 buckets stay private. Shared drafts go to ufcsa-private and published files to ufcsa-media and ufcsa-backups. The Worker mirrors folders and placements to D1 and backs them up under `library/` in ufcsa-backups. Public URL aliases are backed up under `urls/`. Run `node tests/media.mjs` with the local test settings for permission, folder, URL and playback range tests.

在管理后台选择“管理 → 媒体库”，进入“图片”或“视频”。两个分类共用文件夹。点击“添加文件夹”创建分类，上传时选择文件夹，或用“移动”整理已上传的文件。移动文件不改变网址或公开状态。点击“公开网址”后，访客即可通过链接查看文件。更改网址后原链接依然可用。点击右上角的“编辑网站”即可返回编辑器。

## Backups and activity · 备份与日志

- **Version history** in the President dashboard combines retained activity and publications. Filter or search loaded records by admin, date, section, or checkpoint. **Load older records** fetches the next page. A starting snapshot may have no known author. Non-publication events are log entries only.
- Select a published version to preview the saved pages in English or Chinese. Confirm **Revert to this version** to publish it as a new version, preserving history and drafts. Refresh if the live version changed. Restores affect site content only. Accounts, roles, and media library settings are unaffected.
- **Backups** in the editor retains comparison, checkpoint naming, import, export, and draft recovery. Loading a backup as a draft replaces the editor draft and requires separate publication.
- Use **Download live site** after important changes and save the JSON file in an organization-controlled location outside Cloudflare. **Open backup file** loads it as a draft and reuploads missing media. This covers bilingual public content and referenced photos. Back up video files and library folders separately. Built-in assets remain in Git and external images remain links. Exports exclude accounts, private drafts, audit logs and credentials.
- Keep the existing Worker, SiteEditor binding, migration and object names stable. The primary SQLite object `ufcsa` stores published content, uploaded photos, media metadata and drafts. Video bytes live in R2. On the first site read and each publish, a durable work item schedules a copy of the document and referenced photos to a separate SQLite object `ufcsa-published-backups-v1` in the same Cloudflare account. An alarm retries failed copies. Check for persistent pending backups and Worker errors. This protects against overwrites but both databases share account and namespace risks.
- Local regression tests use a disposable local President and local Wrangler. Run `node tests/backups.mjs` with TEST_MANAGER_PASSWORD and TEST_PORT set. This publishes local test data, then republishes the original content.

会长可在“版本历史”查看操作日志与发布者，点击已发布的版本进行预览。确认“恢复到此版本”后会发布新版本，并保留原有历史和草稿。请定期下载网站备份并保存在 Cloudflare 之外。操作日志仅限会长查看。

Before first publication the site uses `public/content.json`. Keep the client and server schema in sync when migrating stored documents. The generated images illustrate campus life. Verify program details, contacts and dates with officers before launch.

# 4. Setup Local Development

开发之前需要安装：

## Git

确认：

```bash
git --version
```

## VS Code

推荐使用 Visual Studio Code。

---

# 5. Option A — Clone Repository

如果你已经是 `UFCSA2026` GitHub Repository 的 Collaborator，可以直接 Clone。

```bash
git clone https://github.com/UFCSA2026/CSA_refer_version.git
```

进入项目：

```bash
cd CSA_refer_version
```

确认 Repository：

```bash
git remote -v
```

应该看到：

```text
origin  https://github.com/UFCSA2026/CSA_refer_version.git
```

---

# 6. Run Website Locally

Use Node.js 22+ and `npx wrangler@4 dev --local` from the repository root. Local Durable Object storage is separate from production. Use a disposable President credential in an isolated local checkout for testing. Never commit the test verifier.

# 7. IMPORTANT — 不要直接修改 main

所有 Teammate：

**不要直接在 `main` branch 上开发。**

正确流程：

```text
main
 │
 ├── feature/past-events
 │
 ├── feature/sponsors
 │
 ├── feature/header-logo
 │
 ├── style/visual-redesign
 │
 └── content/photo-archive
```

每个人负责自己的 Branch。

---

# 8. Start a New Task

每次开始新的 GitHub Issue：

先切回：

```bash
git checkout main
```

更新最新代码：

```bash
git pull origin main
```

然后创建 Branch：

```bash
git checkout -b feature/your-feature-name
```

例如：

```bash
git checkout -b feature/past-events
```

或者：

```bash
git checkout -b feature/sponsors
```

确认：

```bash
git branch
```

应该看到：

```text
* feature/past-events
  main
```

---

# 9. Branch Naming Convention

请使用清楚的 Branch Name。

## Feature

```text
feature/past-events
feature/upcoming-events
feature/sponsors
feature/header-logo
feature/gallery
```

## Design

```text
style/visual-redesign
style/mobile-layout
```

## Content

```text
content/photo-archive
content/2026-events
content/sponsors
```

## Bug Fix

```text
fix/mobile-menu
fix/gallery-lightbox
fix/broken-link
```

## Refactor

```text
refactor/event-data
refactor/navigation
```

不要使用：

```text
peter-branch
new
test
final
final2
stuff
```

---

# 10. Make Changes

修改代码后先检查：

```bash
git status
```

查看具体修改：

```bash
git diff
```

然后：

```bash
git add .
```

Commit：

```bash
git commit -m "feat: add past events timeline"
```

---

# 11. Commit Message Convention

使用：

```text
feat:
fix:
style:
content:
refactor:
docs:
chore:
```

Example：

```bash
git commit -m "feat: add event gallery"

git commit -m "feat: add sponsor section"

git commit -m "style: improve mobile navigation"

git commit -m "content: add culture night photos"

git commit -m "fix: fix broken Instagram link"

git commit -m "refactor: separate event data"

git commit -m "docs: update contribution guide"
```

不要写：

```bash
git commit -m "update"

git commit -m "stuff"

git commit -m "work"

git commit -m "final"

git commit -m "final final"

git commit -m "asdf"
```

Commit Message 应该说明：

**What changed?**

---

# 12. Push Your Branch

第一次 Push：

```bash
git push -u origin feature/past-events
```

以后：

```bash
git push
```

不要：

```bash
git push origin main
```

除非你是负责 Production 的 Team Leader，而且明确知道自己在做什么。

---

# 13. Create Pull Request

Push 完以后去 GitHub：

```text
UFCSA2026/CSA_refer_version
```

选择：

```text
Compare & Pull Request
```

Target：

```text
feature/your-branch
        ↓
       main
```

---

## Pull Request Title

例如：

```text
[Past Events] Add event timeline and gallery
```

或者：

```text
[Sponsors] Add official sponsor section
```

---

## Pull Request Description

推荐：

```markdown
## What Changed

- Added Past Events timeline
- Added event cards
- Added photo gallery
- Added mobile responsive layout

## Issue

Closes #12

## Testing

- [x] Tested on Chrome
- [x] Tested mobile layout
- [x] No console errors
- [x] Images load correctly
- [x] Links work

## Screenshots

Before:

Add screenshot here

After:

Add screenshot here
```

---

# 14. Team Workflow

推荐流程：

```text
GitHub Issue
     ↓
Create Branch
     ↓
Develop Locally
     ↓
Commit
     ↓
Push Branch
     ↓
Pull Request
     ↓
Code Review
     ↓
Team Leader Approves
     ↓
Merge into main
     ↓
Cloudflare Deploy
     ↓
ufcsa.org
```

不要直接绕过 Pull Request。

---

# 15. Update Your Branch Before PR

如果其他人已经修改了 `main`：

```bash
git fetch origin
```

然后：

```bash
git checkout feature/your-feature
```

Merge 最新 main：

```bash
git merge origin/main
```

如果没有 Conflict：

```bash
git push
```

---

# 16. Merge Conflict

如果看到：

- `<<<<<<< HEAD` 标记当前分支内容的开始。
- `=======` 分隔当前分支和传入分支的内容。
- `>>>>>>> main` 标记传入分支内容的结束。

说明发生 `Merge Conflict`。

不要直接把整个文件删掉。

需要判断：

- 哪部分是你的代码
- 哪部分是其他 teammate 的代码
- 是否两部分都需要保留

解决后：

```bash
git add .
```

然后：

```bash
git commit -m "chore: resolve merge conflict"
```

再：

```bash
git push
```

如果不确定怎么解决 Conflict，请找 Team Leader Review。

---

# 17. Option B — Fork Repository

如果你没有 Repository Write Permission，可以使用 `Fork`。

GitHub 页面：

```text
UFCSA2026/CSA_refer_version
```

点击：

```text
Fork
```

会创建：

```text
YOUR_USERNAME/CSA_refer_version
```

然后 Clone 自己的 Fork：

```bash
git clone https://github.com/YOUR_USERNAME/CSA_refer_version.git
```

进入：

```bash
cd CSA_refer_version
```

---

# 18. Add Upstream

Fork 之后建议增加原 Repository：

```bash
git remote add upstream https://github.com/UFCSA2026/CSA_refer_version.git
```

检查：

```bash
git remote -v
```

应该类似：

```text
origin    https://github.com/YOUR_USERNAME/CSA_refer_version.git
upstream  https://github.com/UFCSA2026/CSA_refer_version.git
```

其中：

```text
origin
```

是你自己的 Fork。

```text
upstream
```

是 UFCSA 官方 Repository。

---

# 19. Update Fork

获取 UFCSA 最新代码：

```bash
git fetch upstream
```

切换 main：

```bash
git checkout main
```

更新：

```bash
git merge upstream/main
```

然后同步自己的 GitHub Fork：

```bash
git push origin main
```

再建立自己的 Feature Branch：

```bash
git checkout -b feature/your-feature
```

完成以后：

```bash
git add .
git commit -m "feat: add new feature"
git push -u origin feature/your-feature
```

然后从 Fork 创建 Pull Request 到：

```text
UFCSA2026/CSA_refer_version:main
```

---

# 20. Image Guidelines

UFCSA 网站会有很多 Event Photos。

不要直接上传大量：

```text
8 MB JPG
12 MB PNG
```

推荐：

```text
Format: WebP
Max width: 1920px
Quality: 75–85%
```

普通网页图片最好：

```text
< 400 KB
```

Thumbnail：

```text
< 150 KB
```

---

## File Naming

使用：

```text
001.webp
002.webp
003.webp
cover.webp
```

不要：

```text
IMG_8374628374.JPG
Screenshot 2026-09-20.png
final-final-photo.png
```

---

# 21. HTML Image Standard

普通图片：

```html
<img
  src="assets/events/2026/culture-night/001.webp"
  alt="UFCSA Culture Night 2026"
  loading="lazy"
  decoding="async"
>
```

`Hero Image` 不建议 Lazy Load。

---

# 22. Cloudflare Workers deployment

Use Workers Builds for the existing web2026version2 service with the repository root as working directory and `npx wrangler@4 deploy` as the deployment command. Preserve the existing ufcsa.org custom domain and DNS. Deploy the Worker and public assets together. The first deployment provisions the CMS storage through the migration in wrangler.jsonc. No D1 binding or shared admin token is needed.

Verify /admin, /en, /zh and /api/site on the deployed domain. Rate limit POST /api/login at the edge. Do not use production passwords on preview builds.

<details>
<summary>Historical Cloudflare Pages instructions (superseded by Workers)</summary>

# 22. Cloudflare Pages Deployment

Production 网站通过：

```text
GitHub
   ↓
Cloudflare Pages
   ↓
ufcsa.org
```

正常情况下 Teammate **不需要手动 Deploy**。

只需要：

```text
Branch
→ Pull Request
→ Merge into main
```

Merge 到：

```text
main
```

以后 Cloudflare 会负责 Production Deployment。

---

# 23. Connect GitHub to Cloudflare Pages

这一部分一般只需要：

```text
Team Leader
Webmaster
Cloudflare Admin
```

操作一次。

普通 Contributor 不需要设置。

---

## Step 1 — Open Cloudflare

进入 Cloudflare Dashboard。

选择：

```text
Workers & Pages
```

然后：

```text
Create application
```

选择：

```text
Pages
```

然后：

```text
Connect to Git
```

---

# 24. Connect GitHub

选择：

```text
GitHub
```

授权：

```text
Cloudflare Workers & Pages
```

推荐 Repository Permission 只授权：

```text
UFCSA2026/CSA_refer_version
```

而不是整个 Organization 的所有 Repository。

如果是 GitHub Organization Repository，需要有足够权限的人完成 GitHub App Authorization。

---

# 25. Select Repository

选择：

```text
UFCSA2026/CSA_refer_version
```

Production Branch：

```text
main
```

---

# 26. Cloudflare Build Settings

Keep the existing Pages project and Git integration. Set root to the repository root, framework to None, build command empty and **build output directory to public**. Keep functions/ at the root. Do not publish the repository root.

1. Create a D1 database in Cloudflare and run the SQL from `migrations/0001_content.sql` in its console.
2. In the Pages project settings bind that database as `DB`. Add an encrypted secret named `ADMIN_TOKEN` with a unique randomly generated 32-byte key. Use separate preview and production databases and secrets.
3. Redeploy after setting bindings. Check `/api/site`, both language routes and the editor on a preview branch first. Limit requests to POST /api/login and PUT /api/site using Cloudflare rate limiting.
4. Without D1 the public site falls back to the bundled document. Without the secret publishing is disabled.

# 27. Production Deployment

Cloudflare 应设置：

```text
Production Branch: main
```

所以：

```text
feature branch
```

不应该直接成为 Production。

Production Deployment：

```text
Pull Request
     ↓
Merge
     ↓
main
     ↓
Cloudflare
     ↓
Production
```

---

# 28. Preview Deployment

开发 Branch 可以使用 Cloudflare 的：

```text
Preview Deployment
```

例如：

```text
feature/past-events
```

可以产生一个 Temporary Preview URL。

这样 Team Leader 可以在 Merge 前查看真实网页。

推荐：

```text
Developer Push
        ↓
Cloudflare Preview
        ↓
Team Review
        ↓
Pull Request Approved
        ↓
Merge main
        ↓
Production Deploy
```

注意：

从外部 `Fork` 创建的 Pull Request 可能不会自动生成相同的 Cloudflare Preview URL。

---

# 29. Connect ufcsa.org Custom Domain

这一部分：

**只允许 Cloudflare Admin / Team Leader 操作。**

不要让普通 Contributor 修改 Production DNS。

进入：

```text
Cloudflare
→ Workers & Pages
→ UFCSA Pages Project
→ Custom domains
```

选择：

```text
Set up a domain
```

输入：

```text
ufcsa.org
```

如果需要：

```text
www.ufcsa.org
```

也单独设置。

---

# 30. DNS Warning

`ufcsa.org` 属于 Production Infrastructure。

除非你负责网站部署，否则：

**不要修改：**

```text
DNS Records
Nameservers
SSL/TLS
Cloudflare Zone
Custom Domain
Redirect Rules
```

错误修改 DNS 可能导致：

```text
ufcsa.org
```

整个网站暂时无法访问。

---

# 31. Cloudflare Deployment Workflow

最终架构：

```text
Developer Computer
       │
       │ git push
       ▼
GitHub Feature Branch
       │
       │ Pull Request
       ▼
GitHub main
       │
       │ Automatic Deployment
       ▼
Cloudflare Pages
       │
       ├── CDN
       ├── HTTPS
       └── Custom Domain
       │
       ▼
https://ufcsa.org/
```

---

</details>

# 32. Before Creating a Pull Request

请确认：

```text
[ ] 网站 Local 可以运行
[ ] 没有 Console Error
[ ] 没有 Broken Image
[ ] 没有 Broken Link
[ ] Mobile Layout 正常
[ ] 没有修改不属于自己 Issue 的大量代码
[ ] 图片已经压缩
[ ] Branch 是最新的 main
[ ] Commit Message 清楚
```

Chrome：

```text
F12
→ Console
```

确保没有：

```text
Uncaught Error
404
Failed to load resource
```

---

# 33. Before Merging to main

Team Leader Review：

```text
[ ] Code Review
[ ] Visual Review
[ ] Mobile Review
[ ] Cloudflare Preview Review
[ ] Event Information Correct
[ ] Sponsor Information Correct
[ ] Social Media Links Correct
[ ] No Placeholder Content
```

确认以后再：

```text
Merge Pull Request
```

---

# 34. Do Not

不要：

```text
直接 push main
```

不要：

```text
一次 PR 修改整个网站所有内容
```

不要：

```text
Commit 10MB+ 原图
```

不要上传：

```text
API Keys
Passwords
Cloudflare Tokens
Personal Credentials
.env secrets
```

不要在 JavaScript 中写：

```javascript
const cloudflareToken = "SECRET...";
```

任何 Secret 都不能上传到 GitHub。

---

# 35. Recommended Team Development Style

每个 GitHub Issue 尽量对应：

```text
1 Issue
   ↓
1 Branch
   ↓
Several Commits
   ↓
1 Pull Request
```

例如：

```text
Issue #12
Past Events Gallery

        ↓

feature/past-events-gallery

        ↓

feat: add timeline
feat: add gallery lightbox
style: improve mobile gallery

        ↓

Pull Request

        ↓

Review

        ↓

main
```

这样可以减少：

```text
Merge Conflict
Unexpected Changes
Broken Production
```

---

# 36. Useful Git Commands

查看状态：

```bash
git status
```

查看 Branch：

```bash
git branch
```

切换 Branch：

```bash
git checkout branch-name
```

创建 Branch：

```bash
git checkout -b branch-name
```

获取最新代码：

```bash
git pull origin main
```

查看修改：

```bash
git diff
```

查看历史：

```bash
git log --oneline
```

查看 Remote：

```bash
git remote -v
```

Push：

```bash
git push
```

---

# 37. Quick Start

如果你已经是 Repository Collaborator：

```bash
git clone https://github.com/UFCSA2026/CSA_refer_version.git

cd CSA_refer_version

git checkout main

git pull origin main

git checkout -b feature/your-feature
```

开发完成：

```bash
git status

git add .

git commit -m "feat: describe your change"

git push -u origin feature/your-feature
```

然后：

```text
GitHub
→ Open Pull Request
→ Request Review
→ Team Leader Review
→ Merge
→ Cloudflare Deploy
```

---

# Contributing

感谢参与 UFCSA Website Development。

我们的目标不是只完成一个 Website，而是建立一个以后每一届 UFCSA 都可以继续维护的：

- Event Archive
- Photo Gallery
- Sponsor Platform
- Organization Website
- Digital History

## D1 and R2 synchronization

The production Worker uses native bindings in `wrangler.jsonc`. No browser API keys are needed. Keep all buckets private, disable public development URLs, and restrict dashboard permissions. Local Wrangler emulates the bindings by default. Never run integration tests with remote production bindings. Keep the development database and its files on an isolated Worker with its own CMS namespace.

| Destination | Contents |
| --- | --- |
| DB / ufcsa-production | ufcsa_publications, ufcsa_media, ufcsa_media_urls, ufcsa_library, ufcsa_profiles, ufcsa_drafts |
| MEDIA / ufcsa-media | Published uploads under media/ |
| PRIVATE_STORAGE / ufcsa-private | Unpublished media/ and profiles/ with hashed user identifiers |
| BACKUPS / ufcsa-backups | Published site/ documents, media/ files, urls/ aliases and library/ folders and placements |

The CMS remains the source of truth. On first sync the Worker creates missing tables and copies the current live version, existing uploads, saved profiles and drafts. Older site versions remain in the original archive. New publications append snapshots. File uploads, profile and membership changes, draft edits and deletions queue mirror writes in the same CMS transaction. Failed sync jobs retry after a minute. Published media and snapshots are retained after removal from the live page. Authentication records, sessions, reset codes and the audit log stay in the CMS. D1 edits do not flow back to the CMS.

President can open **Storage sync** on the dashboard to see the last completed sync and row counts. If the status stays pending or retrying, review Worker logs and verify the bindings and quotas. Never delete the CMS to restart synchronization. Keep downloading independent backups. The R2 JSON documents refer to separate media objects, so if rebuilding from R2, restore the matching media files too. The portal's portable JSON export embeds referenced photos only.

Run `tests/backups.mjs` and `tests/accounts.mjs` sequentially on local Wrangler with the test credential. Verify D1 via `SELECT version, backup_key FROM ufcsa_publications ORDER BY captured_at DESC LIMIT 5;` and match the keys against the R2 backup bucket.
