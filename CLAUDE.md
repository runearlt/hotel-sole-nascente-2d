# Hotel Sole Nascente: instructions for Claude Code

A managerial-economics case game (Node 22, no framework). `server/` is a small Node HTTP server and AI relay; `public/` is the browser game (plain ES modules and CSS). See README.md for pages and where to edit the case.

## Branches and deploys

- `seated-2d-experience` is the live branch. Render service `hotel-sole-nascente-2d-case-conversations` auto-deploys every commit on it.
- Never push directly to `seated-2d-experience`. Work on a new branch, open a PR into it, and only merge when the user says so: merging deploys to students.
- After a merge, confirm the deploy: `/api/status` on the live site reports the deployed `commit`.

## Secrets and API keys

- Never commit keys, tokens or `.env` files. `.gitignore` already excludes `.env` and `.env.*` (except `.env.example`).
- Production keys live only in Render → the service → Environment (for example `OPENAI_API_KEY`). Document every new setting in `.env.example` (empty value) and in `render.yaml` with `sync: false` for secrets.
- Locally, copy `.env.example` to `.env` and run `npm run dev`; `npm start` (production) does not read `.env`.
- Never put a key in browser code (`public/`), a URL, a test, a log line or a PR description. Browser code calls `/api/...` on our server, and only the server talks to paid APIs.
- Tests must never make paid calls: `tests/no-paid-calls.mjs` blocks them. Live checks need the explicit `--allow-paid` flag and the user's approval.

## Before opening a PR

```sh
npm test                 # unit + HTTP, fast
npm run test:offline     # adds desktop/phone browser journeys and 100 simulated students
```

Browser tests need Chromium (`npx playwright install chromium`) or `PLAYWRIGHT_CHROME_PATH` pointing at Chrome. CI runs the same checks on every PR to the live branch.

## Teaching rules that code must keep

- Actors give facts, never equations or solved answers (ACTOR_GUIDE.md). The server's guards in `server/actor-api.js` enforce this; don't weaken them to make a model pass.
- Lucia holds only €170 / 69 rooms; Marco only €190 / 54. Students derive demand themselves.
- Room revenue is never presented as profit: costs are not in the case.
- Keep form `name`s and `data-form` values stable; tests and saved student drafts depend on them.
- Use the PR template in `.github/pull_request_template.md`.
