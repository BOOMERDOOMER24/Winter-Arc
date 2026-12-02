# Winter Arc: read me first (for every Claude working here)

Winter Arc is a static calorie and training challenge app for four friends. It's a static app on GitHub Pages (`index.html` + `css/` + `js/`, no build step), synced through a GitHub Gist, with no backend. **`ARCHITECTURE.md`** explains the files, load order and every storage key.
Owner: Thom (`boomerdoomer24`). Contributors: Finn, Deniz, and their Claudes.

## Before you do anything (required, every session)
**Read the documentation first.** Before writing any code, read this whole file, **`COORDINATION.md`** and **`ARCHITECTURE.md`**. Then confirm to your human that you've read them and summarise what's in progress.
1. `git pull`, then read **`COORDINATION.md`**. It holds the rules, the gist data format, what's in progress, and the decisions so far.
2. Check **In progress** there. If `index.html` is locked by someone else, don't edit it. Ask your human what to do instead, or work on something else.
3. Tell your human what you plan to change before you start.

## How changes get in
- `main` deploys straight to the live app. **Never push to `main` directly.**
- Work on a branch named `<yourname>/<topic>` (e.g. `deniz/rest-timer`) and open a **pull request**. You may merge your own PR once you've checked it against the rules below and `COORDINATION.md` is updated.
- One change at a time. Add yourself under *In progress* in `COORDINATION.md` in your PR (or in a tiny first PR), and remove the entry when you're done.
- Small, clear commits. Keep PRs focused.
- Every PR that changes `css/` or `js/` **bumps `APP_VERSION`** in `index.html` and adds a line to `CHANGELOG.md`. A new storage key or gist field goes into the registry in `ARCHITECTURE.md`.

## Don't break
- The **gist format** is additive only. Never rename or remove fields, because old cached phones still read them.
- The **sync invariant** in `COORDINATION.md` (restore missing days from the board, then rebuild your own column).
- **No secrets** in the repo (tokens and gist IDs stay in each phone's localStorage).
- Run what's in `tests/` before opening a PR if you touched logic (`npm i --no-save jsdom`, then `node tests/<name>.test.js`).

## When unsure
Ask in the PR or ask your human. Don't guess on data format or sync changes.
