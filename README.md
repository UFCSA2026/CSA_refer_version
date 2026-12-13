# UFCSA 官网开发指南

- 官网：https://ufcsa.org/
- 技术栈：HTML、CSS、JavaScript
- 网站部署：Cloudflare Pages
- 账户信息： https://docs.google.com/document/d/16EgvsrBMMK-Pa9ctuJfgCSyIzGT3P9wvcO9yeYKodHU/edit?usp=sharing
## 1. 开发准备

- 将自己的 GitHub 用户名发给 Peter，获取开发权限。
- 安装 Git、VS Code，推荐使用 Claude Code 或 Codex 辅助开发。
- 选择自己感兴趣的功能，并在群内确认任务。

## 2. 下载项目

首次开发时，在终端运行：

```bash
git clone https://github.com/UFCSA2026/CSA_refer_version.git
cd CSA_refer_version
```

每次开始开发前，获取最新代码：

```bash
git pull origin main
```

## 3. 开发与测试

- 使用 VS Code 或 AI 编程工具打开项目文件夹。
- 通过 AI 指令设计页面、添加功能。
- 使用 Live Server 在本地预览和测试网站。

## 4. 提交代码

完成开发并测试后：

```bash
git add .
git commit -m "描述本次修改的内容"
git pull origin main
git push origin main
```

提交成功后，Cloudflare 将自动部署并更新官网，无需手动操作。

## 5. 注意事项

- 每次开发前先同步最新代码。
- 可以直接提交至 `main` 主分支，也可以创建独立分支进行开发。
- 只修改自己负责的功能，避免覆盖其他成员的代码。
- 提交前确保网站正常运行。
- 遇到代码冲突及时联系 Peter。
- 禁止上传账号密码、API 密钥等敏感信息。

## 6. 开发流程

领取任务 → 同步代码 → AI 辅助开发 → 本地测试 → 提交代码 → 自动上线

**无需编程基础，欢迎大家发挥创意，将自己的想法变成实际功能！**
