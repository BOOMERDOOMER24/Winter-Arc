# Tests

Smoke tests that run the app in jsdom with a mocked gist API. No real network, no real data.

```
npm i --no-save jsdom
node tests/goal-history.test.js
node tests/profile-sync.test.js
node tests/corrupt-gist.test.js
node tests/past-days.test.js
node tests/targets.test.js
node tests/meal-log.test.js
node tests/workout.test.js
node tests/library.test.js
node tests/people.test.js
node tests/fit.test.js
node tests/nits.test.js
node tests/challenge-window.test.js   # guard: the challenge stays open-ended
node tests/switch-restore.test.js     # regression: switching person never mixes accounts
node tests/smoke-tabs.test.js     # every tab + editors, no script errors
```
Every PR that touches logic, sync or stored data runs all of them and says so in the PR description.

`tests/load.js` runs the app files (`APP_FILES` in `index.html`) inside jsdom as real classic scripts, in the browser's order. In new tests, build the window with `new JSDOM(prep(html), {runScripts:"dangerously", …})`, set up mocks, then call `load(w, html)`.

**Pure refactor check:** `SNAP=/tmp/a.html node tests/smoke-tabs.test.js` before and after the change; the two files must be identical.
