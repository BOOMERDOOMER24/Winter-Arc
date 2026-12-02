# Changelog

One line per merged PR, newest first. Bump `APP_VERSION` (index.html) with every change to `css/` or `js/`.

- **2026-12-02.9**: BUGFIX: tapping another person's name merged this phone's data into their account. Now: *Switch person…* + confirm; push → wipe personal data → pull. Connect with a different name is refused. New: Stats → *Restore my account from an earlier version* (gist history). `tests/switch-restore.test.js`.
- **2026-12-02.8**: Challenge open-ended: `CH_END = null`, scores count every day from the start, calendar bounded to the last 13 weeks, banner "→ open-ended". Guard comment + `tests/challenge-window.test.js`.
- **2026-12-02.7**: Review nits (#1/#4): backup includes goal history + personal targets; renaming an exercise carries its lift history (manual sets + sessions); goal refreshes on every render (app open past midnight); comment on the pre-start goal clamp. `tests/nits.test.js`.
- **2026-12-02.6**: .fit import: dependency-free FIT reader (`js/fit.js`), Stats → Import .fit files, list with pace/speed/HR, synced per activity (`wa-acts`), dedupe by start time, no GPS stored. `tests/fit.test.js` (synthetic FIT file).
- **2026-12-02.5**: People list + account ids (#5): `winter-arc-people.json`, "Who are you?" buttons, add person with typo check, accounts under `profiles[id]` (mirrored under the name for old clients), legacy name profiles merged in, fresh phone read-only until you pick. `tests/people.test.js`.
- **2026-12-02.4**: Shared libraries (#7): `winter-arc-library.json`; share recipes (Recipes tab) and split days (Train); shared recipes in + Add meal ("shared · by"), + mine / + my split copies, everyone can edit/delete; tap a name on the scoreboard → their today log + split (read-only). `tests/library.test.js`.
- **2026-12-02.3**: Workout mode (#8): Today → Start workout, sets pre-filled from plan + last time, −/+ / type / ✓, + set / + exercise, finish → `wa-sessions` (synced per session), resume after reload. Lift tracker reads sessions, any set editable/deletable; Workouts list in Stats. Shop items editable, split days/exercises reorderable. `ITEM_MAPS` generalises per-item sync. `tests/workout.test.js`.
- **2026-12-02.2**: Meal log (Finn): a day is a list of entries; **+ Add meal** picks from recipes + everything logged before (search), **+1** logs again, **×** removes; "Something new" with *Save as recipe* replaces the off-plan field. Eat tab → **Recipes** (editor lives there). Same day format (`_x`, optional `rid`); old ticks still count. `tests/meal-log.test.js`.
- **2026-12-02.1**: Refactor/split (#3): `index.html` → `css/app.css` + `js/` + `js/features/`, loader with `APP_VERSION`/`APP_FILES` (cache-busting), version in the footer, `ARCHITECTURE.md`, `tests/load.js`, `tests/smoke-tabs.test.js`. No behaviour change (identical DOM in every tab, all suites pass).
- #15: Abort sync when a gist file can't be parsed (prevents board wipe).
- #14: Edit calories on past days.
- #12: Onboard Deniz: `CLAUDE.md` + coordination update.
- #11: Personal kcal target + optional protein goal.
- #9: Polish: phone layout + personal meal plans.
- #6: Account sync: each person's section syncs to `winter-arc-profiles.json`.
- #4: Personal sections + view anyone's calorie calendar.
- #2: `COORDINATION.md`.
- #1: Goal history: each day judged by the goal valid on that day.
