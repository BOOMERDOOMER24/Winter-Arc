# Architecture

Static app on GitHub Pages: no build step, no backend. Shared data lives in one private GitHub Gist (format: `COORDINATION.md`).

## Files
```
index.html               markup only + the loader (APP_VERSION, APP_FILES)
css/app.css              all styles
js/core.js               storage (LS, sync stamps, SYNC_KEYS), $(), date helpers, esc()
js/app.js                tabs: show(), renderTab(), curTab()
js/goals.js              shared goal history + personal targets
js/people.js             people list + account ids: peopleList, checkName (typo check), setMe, renderPeople
js/library.js            shared libraries (recipes + workouts): libGet/libList/libPut/libDel, mergeLib
js/features/profile.js   personal profile (wa-profile) + header
js/features/today.js     Today tab
js/features/train.js     Train tab + split editor
js/features/eat.js       Recipes tab (ids p-eat/t-eat): recipe list + food notes
js/features/shop.js      Shop tab
js/features/stats.js     Stats tab: profile, bodyweight, lift tracker (edit any set), workouts list, backup/restore
js/features/workout.js   workout mode: live session on Today, sessions, liftSets()
js/fit.js                .FIT reader (parseFit → session summaries; no dependencies, no GPS)
js/features/activities.js .fit import + activity list in Stats
js/features/recover.js   restore my account from an earlier gist revision (Stats → Backup)
js/features/meals.js     Meals tab: day log, + Add meal picker, recipe editor, targets UI
js/features/challenge.js challenge window (**open-ended, see the note at the top**), scoreboard, calendars
js/sync.js               gist sync (board file + profiles file), account merge
js/boot.js               startup (runs last)
tests/                   jsdom suites; tests/load.js runs the app files like the browser does
```

## How loading works
- `index.html` has one inline script (`#app-head`) with **`APP_VERSION`** and **`APP_FILES`**, the only place both are listed. It writes the CSS link, and the loader at the end of `<body>` writes one `<script>` per file, **in `APP_FILES` order**, each with `?v=APP_VERSION`.
- The files are **classic scripts sharing one global scope** (each starts with `"use strict"`). That keeps the code exactly as it was inside the old single IIFE.
- **Load order matters for code that runs at load time** (top-level statements, `var x = f()`). Calls inside functions and event handlers run later, so they can use anything. If a top-level statement needs something from a later file, move that code into `boot.js` instead of reordering files.
- The footer shows `vAPP_VERSION`, so you can see whether a phone runs the latest deploy.

## Rules for changes
1. **Bump `APP_VERSION`** in `index.html` in every PR that changes `css/` or `js/` (format `YYYY-MM-DD.n`). Otherwise iOS home-screen apps can keep old files.
2. **New file:** add it to `APP_FILES` at the right position, and to the list above.
3. **New feature / tab:** one file in `js/features/`, with `render…()` functions; hook it into `renderTab()` in `js/app.js`.
4. **New localStorage key or gist field:** add it to the registry below in the same PR. Gist changes are additive only (see `COORDINATION.md`).
5. Run all of `tests/` (`npm i --no-save jsdom`, then `node tests/<name>.test.js`). For a pure move, `SNAP=before.html node tests/smoke-tabs.test.js` before and after must produce identical files.
6. One line in `CHANGELOG.md` per merged PR.

## Data registry: localStorage (one phone)
| Key | Owner | Shape | Synced |
|---|---|---|---|
| `wa-profile` | profile | `{goalKg, note, split:[{t, ex:[{nm,rx,note}]}], eatNotes, shop:[{id,nm,pr}]}` | profiles (section) |
| `wa-mymeals` | meals | **recipes** `[{id, nm, kc, ds, p?}]` | profiles (section) |
| `wa-meals` | meals | `{date: {_x:[{nm, kc, p?, rid?}], mealId: kc, _p:{mealId:g}}}`: new logs only go to `_x` (`rid` = recipe id, kcal/protein copied at log time); `mealId: kc` / `_p` are old ticks, still counted | profiles (per day) + board totals |
| `wa-mygoal` | goals | `[{from, kcal, ts}]` (kcal 0 = shared target) | profiles (section) |
| `wa-myprotein` | goals | grams (0 = none) | profiles (section) |
| `wa-weights` | stats | `[{d, w}]` | profiles (section) |
| `wa-lifts` | stats | **manual** sets `{key: [{d, w, r}]}` (`key` = legacy id or `x:<name>`); the tracker reads these + `wa-sessions` via `liftSets(key)` | profiles (section) |
| `wa-sessions` | workout | `{id: {id, d, t, ex:[{key, nm, sets:[{w, r}]}]}}`, delete = `{id, del:true}` | profiles (**per session**, `profile.sessions`) |
| `wa-acts` | activities | `{id: {id, start, d, sport, km, moving_s, elapsed_s, kcal, hr_avg, hr_max, ascent_m}}`, id = `"a"+start`, delete = `{id, del:true}` | profiles (**per activity**, `profile.acts`) |
| `wa-live` | workout | running session `{id, d, t, day, ex:[{key, nm, sets:[{w, r, done}]}]}` | **local only** (never synced) |
| `wa-liftnames` | stats | `{key: name}` | profiles (section) |
| `wa-shop` | shop | `{itemId: checked}` | profiles (section) |
| `wa-recent` | meals | `[{nm, kc, p?}]` (max 8); the picker reads the whole `wa-meals` history instead | profiles (section) |
| `wa-rot` | today | next split day index | profiles (section) |
| `wa-goalhist` | goals | shared goal history (mirror of gist `goalHistory`) | board file |
| `wa-goal`, `wa-goal-ts` | goals | current shared goal + newest ts (legacy mirror) | board file |
| `wa-board` | sync | last read board `{name: {date: kcal\|true}}` | cache |
| `wa-library` | library | local copy of the library file `{meals:{id:…}, workouts:{id:…}}` | **library file** (merged per entry) |
| `wa-pview` | sync | others' today log + split `{name:{d, day, split}}` for the read-only view | cache (from profiles) |
| `wa-pgoals` | goals | others' personal goal histories `{name: hist}` | cache (from profiles) |
| `wa-sects-ts`, `wa-meals-ts`, `wa-sessions-ts`, `wa-acts-ts` | core | change stamps per section / per item | local only |
| `wa-sync` | sync | `{token, gist}` (**secret, never in the repo**) | local only |
| `wa-myname` | sync | my display name = my board key | local only |
| `wa-myid` | people | my account id (key in `profiles`) | local only |
| `wa-people` | people | copy of the people file `{id:{name, ts, del?}}` | **people file** (merged per id) |
| `wa-tab`, `wa-liftsel` | app/stats | UI state | local only |

`SYNC_KEYS` in `js/core.js` is the list of synced sections (newest whole section wins). `ITEM_MAPS` is the list of keys whose **items** merge one by one (meal days, sessions); use it when two devices may add items independently. Add a key there **and** here.

## Data registry: gist
See `COORDINATION.md` → *Gist format* (`winter-arc-challenge.json`, `winter-arc-profiles.json`, `winter-arc-library.json`, `winter-arc-people.json`).
