# Browser and AI-guard tests (River Eyes)

Scripts that drive the running app in Chrome (Playwright) and send attack prompts to Aqua's chat API.
They are not part of the deployed app: Render never installs this folder's packages.

## Run

1. `cd tests/browser && npm install` (installs `playwright-core`; it uses your installed Chrome)
2. Start the app from the project root on port 8080: `npm start` (if your `.env` sets another `PORT`,
   remove it or change `BASE` in the scripts). Aqua, water quality and the dam-site review need
   `GEMINI_API_KEY` in the project's `.env` (never commit it).
3. `node river-flows.js` (or any script below)

| Script | What it checks |
|---|---|
| `buttons.js` | Dead-button crawler: clicks every visible control on River Eyes, including ones that appear after earlier clicks, and flags any that do nothing or cause errors |
| `river-flows.js` | River Eyes controls inside tabs, dam results and Aqua, clicked in a real user order |
| `survey.js` | River Eyes loads; lists visible controls and console errors |
| `other.js` | River Eyes controls: river select, City Power Planner, dam-site buttons, river scan, Aqua, map layers |
| `river2.js` | River Eyes nav tabs, water quality, picking a river, Aqua quick chips |
| `water.js` | Water-quality run (Sentinel-2 + Gemma) |
| `slow.js` | Slow AI paths with long waits: dam sites and their review button, Aqua |
| `guard-test.js` | Attacks and real questions against Aqua, plus the rate limit |
| `heldout.js` | Further attacks on Aqua not used to tune the guard |

## Results

`results/` holds the saved output of earlier River Eyes runs (`river-flows-out.txt`, `river2-out.txt`).
`shots/` holds the screenshots (not in git).

Untested: answers from a real Gemma 4 model (no key on the test machine), and phones / browsers other than Chrome.
