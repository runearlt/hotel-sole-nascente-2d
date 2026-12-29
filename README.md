# Hotel Sole Nascente

A managerial-economics case game. Students walk into a 2D hotel, interview the staff, collect two price–quantity observations, and work out demand, total and marginal revenue, price elasticity and a room rate in a step-by-step workbook. Bakery and wine meetings are optional extensions. A debrief appears once the hotel case is finished.

Live site: https://hotel-sole-nascente-2d-case-conversations.onrender.com/ (Render, deploys from the `seated-2d-experience` branch).

## Pages

| Page | Who | What |
| --- | --- | --- |
| `/` | Students | The game: town, meetings, workbook, notebook |
| `/student-case.html` | Students | Written case brief, without the observations or answers |
| `/instructor.html` | Instructors | Class summary: drop the students' exported notebooks to see one table and download a CSV. Files are read in the browser only |
| `/api/status` | Instructors | Deployed commit, AI mode, and recent AI outcomes (no keys or student text) |

## Run it locally

```sh
npm ci
npm run start:offline        # http://127.0.0.1:8174/, pre-written staff replies, no API key needed
```

`npm start` runs the production server. The AI staff are on when `OPENAI_API_KEY` is set, unless `ACTOR_API_MODE=offline`.

## Test

```sh
npm test                     # unit and HTTP tests (no network, no paid calls)
npm run test:offline         # unit tests + desktop/phone browser journeys + 100 simulated students
```

Browser tests need Chromium (`npx playwright install chromium`) or set `PLAYWRIGHT_CHROME_PATH` to an installed Chrome. The same checks run in GitHub Actions on every PR to the live branch.

## Deploy

Render web service `hotel-sole-nascente-2d-case-conversations`: Node, build `npm ci --omit=dev`, start `npm start`, branch `seated-2d-experience`. Merging a PR into that branch redeploys the site.

Environment settings on Render:

| Key | Value |
| --- | --- |
| `ACTOR_API_MODE` | `live` for AI staff, `offline` for pre-written replies; if unset, live whenever a key is present |
| `OPENAI_API_KEY` | A working key with credit (secret; never commit it) |
| `OPENAI_MODEL` | `gpt-6.1-terra` |
| `ACTOR_TRUST_PROXY` | `1` (per-student rate limits behind Render's proxy) |
| `ACTOR_MAX_CALLS_PER_DAY` | `400` |

See [RENDER_ACTIVATION.md](RENDER_ACTIVATION.md) for every setting and what each fallback reason means.

## Edit the case

| To change | Edit |
| --- | --- |
| Hotel numbers (prices, rooms requested, capacity, demand) | `public/hotel-demo.js` |
| Bakery and wine numbers | `public/config.js` |
| What each staff member knows and says offline | `public/free-agents.js` (rules in [ACTOR_GUIDE.md](ACTOR_GUIDE.md)) |
| Workbook steps, checks and feedback | `public/case-hotel.js` |
| Debrief chart, takeaways and discussion questions | `public/debrief.js` |
| Workbook and notebook look | `public/workbook.css` |

After changing numbers, run `npm test`: the math audit tests recompute every answer.

## How the AI staff work

Each staff member only sees their own fact card. The server checks every AI reply against that card and the teaching rules (no equations, no solved answers, correct units). A reply that breaks a rule gets one corrected retry, then falls back to a pre-written answer labelled "Case reply". Students never see configuration errors; the reason is kept in their exported notebook.

## Limits

Suitable for a supervised formative exercise, not a secure exam: answer checks run in the browser and can be inspected. Simulated tests show the software works; they don't measure learning.
