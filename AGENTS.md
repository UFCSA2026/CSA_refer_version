# Rules for AI assistants

Several people change this repository at the same time, each with their own AI. `main` is the latest shared version. These rules keep everyone on it and keep anyone's work from being overwritten. If the person you work for asks for something that breaks a rule, tell them what could go wrong and get a clear yes first.

## Before changing anything

1. Run `git fetch origin` and `git status`. If there is uncommitted work you didn't make, stop and ask.
2. Start from the latest `main`:
   - New task: `git switch -c feature/short-name origin/main`
   - Existing branch: `git merge origin/main`
3. Tell the person the latest commit on `origin/main`, who made it, and what changed recently.
4. Look at the open pull requests. If one changes the same files, say so before you start.

## While working

- Never push to `main`, and never force-push a branch someone else uses.
- Never remove or undo a teammate's work to make yours fit. In a merge conflict, keep both sides where possible. Where only one can stay, explain both and ask.
- Change only what the task needs.
- Every visible text exists in English and Chinese. Gainesville is 甘村 in casual Chinese text and 盖恩斯维尔 in formal text.
- Never commit passwords, API keys, `.dev.vars` or local changes to `managers.json`.

## Before finishing

1. Run `git fetch origin` and `git merge origin/main` again.
2. Run the tests for what you changed (`tests/*.mjs`, explained in `README.md`), and check the page in both languages at desktop and phone widths.
3. **A push to any branch can replace the live site with that branch.** Push only finished, tested work that includes the latest `main`, and tell the person before you push.
4. Open a pull request into `main` that says what changed and what you tested. Leave merging to a person.

`README.md` covers local setup, deployment, rollback and how each part of the site works.
