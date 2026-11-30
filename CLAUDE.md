# Winter Arc: read me first (for every Claude working here)

Winter Arc is a static calorie and training challenge app for four friends. It's a single `index.html` on GitHub Pages, synced through a GitHub Gist, with no backend.
Owner: Thom (`boomerdoomer24`). Contributors: Finn, Deniz, and their Claudes.

## Before you do anything
1. `git pull`, then read **`COORDINATION.md`**. It holds the rules, the gist data format, what's in progress, and the decisions so far.
2. Check **In progress** there. If `index.html` is locked by someone else, don't edit it. Ask your human what to do instead, or work on something else.
3. Tell your human what you plan to change before you start.

## How changes get in
- `main` is protected and deploys straight to the live app. **Never push to `main`.**
- Work on a branch named `<yourname>/<topic>` (e.g. `deniz/rest-timer`), open a **pull request**, and wait for review. Someone else approves it, then it gets merged.
- One change at a time. Add yourself under *In progress* in `COORDINATION.md` in your PR (or in a tiny first PR), and remove the entry when you're done.
- Small, clear commits. Keep PRs focused.

## Don't break
- The **gist format** is additive only. Never rename or remove fields, because old cached phones still read them.
- The **sync invariant** in `COORDINATION.md` (restore missing days from the board, then rebuild your own column).
- **No secrets** in the repo (tokens and gist IDs stay in each phone's localStorage).
- Run what's in `tests/` before opening a PR if you touched logic.

## When unsure
Ask in the PR or ask your human. Don't guess on data format or sync changes.
