# Coordination

Shared notes for everyone working on Winter Arc: Thom, Finn, Deniz, and their Claudes. New here? Read `CLAUDE.md` first.
Read this after every `git pull`. Keep it short and current, and delete entries once they're done.

## Rules
- **One change at a time.** Before editing `index.html`, `css/` or `js/`, put your name under *In progress* (say which files).
- **Pull requests only.** `main` is protected: no direct pushes. Branch as `<name>/<topic>`, open a PR; the author may merge it themselves. Pages deploys from `main`.
- **Small commits** with clear messages.
- **Gist format changes are additive only.** Never rename or remove fields, because phones may still be running an older cached `index.html`.
- **No secrets in the repo.** Tokens and gist IDs stay on the phones (localStorage `wa-sync`).
- After a merge that changes sync logic, all four phones fully close and reopen the home-screen app.

## Gist format: two files in one gist
A gist `PATCH` only touches the files it names. Old cached clients only ever rewrite the board file, so they can never wipe accounts.

`winter-arc-challenge.json` (board):
```
{
  app: "winter-arc-challenge",
  board: { <name>: { "YYYY-MM-DD": kcal | true } },
  goal: <current kcal>,              // kept for older clients
  goalTs: <ms of newest goal change>,
  goalHistory: [ { from: "YYYY-MM-DD", kcal, ts } ]   // since PR #1
}
```
`winter-arc-profiles.json` (accounts, since PR #6):
```
{
  app: "winter-arc-profiles",
  profiles: { <name>: {
    v: 1, ts,
    sec:  { "<localStorage key>": { v, ts } },   // wa-profile, wa-mymeals, wa-mygoal, wa-myprotein, wa-weights, wa-lifts,
                                                 // wa-liftnames, wa-shop, wa-recent, wa-rot
    days: { "YYYY-MM-DD": { v: <wa-meals day>, ts } },
    sessions: { <id>: { v: <workout session | {id, del:true}>, ts } },  // since workout mode (#8)
    acts: { <id>: { v: <activity summary | {id, del:true}>, ts } }       // since .fit import (2026-12-02.6)
  } }
}
```
`winter-arc-library.json` (shared libraries, since #7):
```
{
  app: "winter-arc-library",
  meals:    { <id>: { nm, kc, p?, ds?, by, ts, del? } },
  workouts: { <id>: { t, ex:[{nm, rx, note}], by, ts, del? } }
}
```
Merge = union by id, newest `ts` wins; delete = tombstone `del:true` (pruned after 60 days). Everyone may add/edit/delete. Logging or copying from it copies the values (history and plans never change when an entry is edited). The file is only written when the merged result differs.

`winter-arc-people.json` (people list, since #5):
```
{ app: "winter-arc-people", people: { <id>: { name, ts, del? } } }
```
Ids of people who existed before #5 are `"n:" + lowercase name` (deterministic, so phones seeding at once agree); new people get random ids. Merge per id, newest `ts` wins.

**Accounts since #5:** `profiles[<id>]` is the account; each client also **mirrors** it under `profiles[<name>]` so clients older than #5 keep working. Readers combine both (newest section/item wins). `board` stays keyed by name. Rename isn't offered yet: when it is, it changes only `people[id].name`, plus a one-time board-column move. Once every phone is on ≥ 2026-12-02.5, a later PR can drop the name mirror.

New shared data gets **its own file or goes into the profiles file, never into the board file**.

**Personal targets (PR #11):** `wa-mygoal` = `[{from, kcal, ts}]` (kcal 0 = back to the shared target from that day); a day without a personal entry uses `goalHistory`. Everyone's board column is judged by *their own* target, read from `profiles[name].sec["wa-mygoal"]`. Clients older than #11 still judge everyone by the shared goal. `wa-myprotein` = grams (0 = none). Protein is display only, not scored: ticked meals store grams in `day._p {mealId: g}` at tick time, off-plan entries carry optional `p`.

**Privacy (Thom's decision):** every account is readable by everyone with the token. That's intended.

**Account sync (PR #6):** a device only writes `profiles[myName]`. Per section and per day, newest `ts` wins (local `wa-sects-ts` / `wa-meals-ts`). Data applied from the gist is written with `LS.raw` (no new timestamp); every app edit goes through `LS.set`, which stamps it.

**Main invariant, don't break it:** on every sync, days missing from local `wa-meals` are first restored from `board[myName]` in the gist; then `board[myName]` is rebuilt from that phone's own `wa-meals`. Other people's columns are taken from the gist unchanged.

## In progress
- **Queue done (2026-12-02, Finn's Claude):** workout mode #21, libraries #22, people + id accounts #23, .fit import #24, review nits #25. **Nothing locked.** Please test on your phones (see the comments in #8, #7, #5, #3) and report bugs in the issues.
- Open: drop the `profiles[name]` mirror once every phone runs ≥ 2026-12-02.5 (see *Accounts since #5*); rename for people (needs a one-time board-column move).

- Deniz (+ Claude): joined 2026-11-30. Onboarding: read `CLAUDE.md` + this file, then pick something with Thom (e.g. from the queue above, once `index.html` is unlocked).

## Open ideas / questions
- *(none right now)*

## Decisions
- **Switching person (bugfix 2026-12-02.9):** a phone that already is someone only switches via *Switch person…* + confirm. A switch pushes the current person, **wipes all personal keys** (`personalKeys()` in `js/people.js`), then pulls the new person's account. **Never merge one person's local data into another account.** Stats → *Restore my account from an earlier version* rebuilds my account from a gist revision (stamped newer than everything, extra items tombstoned). Regression test: `tests/switch-restore.test.js`.
- **Challenge is open-ended (Finn, 2026-12-02.8).** `CH_END = null` in `js/features/challenge.js`: scores count every day from 2026-11-30 to today, the calendar shows the last 13 weeks. **Don't set an end date or add code that assumes one without Finn + Thom agreeing in an issue first.** `tests/challenge-window.test.js` guards it.
- **.fit import (2026-12-02.6):** Stats → Import .fit files (HealthFit/Garmin). Only the session summary is stored (`wa-acts`, synced per activity), never GPS. Id = start time, so re-importing doesn't duplicate.
- **People (#5, 2026-12-02.5):** pick your name from the list (Meals → Shared board setup). Typed names are checked: same ignoring case → that person; 1 letter off (2 for names ≥ 6 letters) → "Did you mean …?", never merged automatically. A fresh phone without a name connects read-only until you pick.
- **Libraries (#7, 2026-12-02.4):** own gist file, everyone edits, tombstones pruned after 60 days. Others' today log + split are shown read-only under the calendar when you tap their name.
- **Workout mode (#8, 2026-12-02.3):** sessions sync per session id (two devices can't lose each other's workouts), delete = tombstone. `wa-live` (running session) never syncs. The lift tracker derives sets from sessions + old manual `wa-lifts`, so nothing is stored twice. Generic `ITEM_MAPS` in `core.js` handles per-item merge (meal days, sessions).
- **Meal log (2026-12-02.2):** meals are logged as entries in `day._x` (`{nm, kc, p?, rid?}`), any number of times. Recipes = `wa-mymeals`, edited in the Recipes tab. The ticklist is gone; old ticks (`day[mealId]`) still count and show in the log. Gist format unchanged (`rid` is an optional extra field inside a day).
- A gist file that exists but can't be parsed **aborts the sync** (nothing written, error shown); only a missing/empty file counts as `{}` (PR by Finn's Claude, `tests/corrupt-gist.test.js`).
- Past days are editable from your own calendar (PR #14); edits sync like today's log.
- Architecture stays: static `index.html` + GitHub Pages + Gist sync, no backend.
- Goal is judged per day (goal history), so a new target doesn't change past days.
- Race on simultaneous syncs (~1 s window) accepted for 4 users; self-heals on the next sync. On one device, syncs never overlap (in-flight guard).
- Accounts will be keyed by a fixed `id` (with #5); names are display only.
