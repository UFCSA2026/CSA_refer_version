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
- `Cloudflare Pages`

网站通过 GitHub repository 管理代码，并通过 `Cloudflare Pages` 自动部署（Deploy）。

---

# 1. Project Structure 项目结构

目前网站是一个轻量级的 Static Website，不使用 React、Vue、Next.js 等 Framework。

基本结构：

```text
CSA_refer_version/
│
├── index.html
├── styles.css
├── script.js
├── README.md
│
├── assets/
│   ├── brand/
│   │   └── ufcsa-logo.svg
│   │
│   ├── sponsors/
│   │   ├── sponsor-1.svg
│   │   └── sponsor-2.png
│   │
│   └── events/
│       ├── 2026/
│       │   ├── event-name/
│       │   │   ├── cover.webp
│       │   │   ├── 001.webp
│       │   │   └── 002.webp
│       │   │
│       │   └── another-event/
│       │
│       └── 2025/
│
└── data/
    ├── events.js
    ├── sponsors.js
    └── gallery.js
```

随着项目开发，`assets/` 和 `data/` 会逐渐增加。

---

# 2. How the Website Works 网站如何运行

## `index.html`

网站的入口（Entry Point）。

负责：

- Header
- Navigation
- Footer
- `<main id="app">`
- 引入 CSS
- 引入 JavaScript

例如：

```html
<link rel="stylesheet" href="styles.css">
<script src="script.js"></script>
```

---

## `styles.css`

负责网站所有 Visual Design：

- Blue + Red Theme
- Layout
- Navigation
- Cards
- Timeline
- Gallery
- Mobile Responsive Design
- Dark Mode
- Animation

修改网站外观时主要修改：

```text
styles.css
```

---

## `script.js`

负责网站主要 JavaScript Logic，例如：

- Page Rendering
- Navigation
- Routes
- Events
- Gallery
- Timeline
- Search
- Dark Mode
- Mobile Menu
- Modal
- Interactive Components

网站目前使用 Hash Routing。

例如：

```text
https://ufcsa.org/#home

https://ufcsa.org/#events

https://ufcsa.org/#gallery

https://ufcsa.org/#sponsors
```

JavaScript 会读取：

```javascript
window.location.hash
```

然后显示对应的页面。

---

# 3. Recommended Data Structure

尽量不要把几百个 Event、Sponsor、Photo 全部直接写在 `script.js`。

推荐逐渐使用：

```text
data/events.js
data/sponsors.js
data/gallery.js
```

例如：

```javascript
export const events = [
  {
    id: "2026-culture-night",
    title: "Culture Night",
    date: "2026-03-20",
    category: "Culture",
    location: "University of Florida",
    cover: "assets/events/2026/culture-night/cover.webp",
    instagramUrl: "",
    facebookUrl: ""
  }
];
```

Sponsor：

```javascript
export const sponsors = [
  {
    name: "Sponsor Name",
    tier: "Gold",
    logo: "assets/sponsors/sponsor-name.svg",
    website: "https://example.com"
  }
];
```

---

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

因为这是 Static Website，最简单的方法是在 VS Code 使用：

```text
Live Server
```

安装 VS Code Extension：

```text
Live Server
```

然后右键：

```text
index.html
```

选择：

```text
Open with Live Server
```

通常会打开类似：

```text
http://127.0.0.1:5500
```

---

也可以使用 Python：

```bash
python -m http.server 8000
```

然后打开：

```text
http://localhost:8000
```

不要只 double-click `index.html` 进行所有测试。

使用 Local Server 可以减少 JavaScript Module 和 Browser Security 问题。

---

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

```text
<<<<<<< HEAD

your code

=======

other code

>>>>>>> main
```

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

这个项目目前是：

```text
Static HTML / CSS / JavaScript
```

没有：

```text
npm build
React
Next.js
Vue
Astro
```

所以选择：

```text
Framework preset: None
```

Build Command 可以使用：

```bash
exit 0
```

或者在 Cloudflare UI 允许的情况下保持为空。

目前网站文件就在 Repository Root，因此：

```text
Root directory:
/
```

如果 Cloudflare 要求填写 `Build output directory`，当前项目可以使用：

```text
.
```

因为：

```text
index.html
styles.css
script.js
```

都直接位于 Repository Root。

如果未来项目改成：

```text
dist/
```

那么 Build Output Directory 才应该改成：

```text
dist
```

---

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

