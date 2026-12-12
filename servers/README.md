# The demo servers

The family demos of the Spline site use two small servers (ADR-0003). Each demo has a fallback
in the page, so the site works with no server:

| Server                 | Demo                             | Host   | Fallback in the page            |
| ---------------------- | -------------------------------- | ------ | ------------------------------- |
| `sync/` (sync server)  | Two users, one flow (Dovetail)   | Fly.io | Two panes on the in-page server |
| `model-proxy/` (proxy) | A flow from a prompt (Marquetry) | Vercel | A recorded stream               |

A demo waits 3 seconds for its server. Then it uses its fallback. A badge on each demo tells
which mode is live: "Live server" or "In-page server", and "Live model" or "Recorded stream".

The two folders are not in the pnpm workspace. Each folder has its own `package.json`, and its
host installs it. The root `pnpm install` does not install them, and `pnpm gate` does not run
their tests (see "Tests").

Each server reads its config with [Till](https://ember-workbench.dev/till/). `till.yml` in each folder
names the keys, and `till gen` writes the manifest from it (`sync/src/till.gen.ts`,
`model-proxy/src/till.gen.js`). At start, `load()` of
`@till-ts/node` reads the env vars of the tables below, which the host sets. It stops the start
if a necessary key is missing or a value has the wrong type. After a change to `till.yml`, run
`npx @till-ts/cli gen` in the folder and commit the manifest.

## The sync server (`sync/`)

A Node server that runs `@dovetail-ts/server` with the WebSocket transport. Each flow has one
room, `flow:<id>`, with one Yjs document. The server keeps the documents in memory: when the
machine stops, it forgets them. The demo makes a new room for each visit.

| Route         |                                                        |
| ------------- | ------------------------------------------------------ |
| `GET /health` | `{ "ok": true }`. Fly.io checks it.                    |
| `GET /ws`     | The WebSocket of Dovetail. The origin must be allowed. |

| Environment variable     | Default | What it sets                                                  |
| ------------------------ | ------- | ------------------------------------------------------------- |
| `PORT`                   | 8080    | The port.                                                     |
| `SPLINE_ALLOWED_ORIGINS` | none    | The origins that can connect, separated by commas. Necessary. |
| `SPLINE_MAX_DOCS`        | 500     | The flow documents in memory. The oldest goes first.          |

Deploy it:

1. Install `flyctl` and log in: `fly auth login`.
2. Make the app from the config of this folder. Do not deploy yet:

   ```bash
   cd servers/sync
   fly launch --copy-config --no-deploy --name spline-sync
   ```

   If the name is taken, use another name, and write it in `app` of `fly.toml`.

3. Check the origins of the site in `[env]` of `fly.toml` (`SPLINE_ALLOWED_ORIGINS`), then
   deploy:

   ```bash
   fly deploy
   ```

4. Check it: `curl https://spline-sync.fly.dev/health` gives `{"ok":true}`.

The WebSocket URL is `wss://spline-sync.fly.dev/ws`. `fly.toml` has `auto_stop_machines`, and
one `shared-cpu-1x` machine with 256 MB. The machine stops when no client is connected, and
starts at the next connection. The first connection after a stop can take more than 3 seconds.
Then the demo uses the in-page server for that visit.

## The model proxy (`model-proxy/`)

One streaming Vercel function: `POST /api/flow` with `{ "prompt": "..." }`. It asks the model
for a flow spec: one JSON patch on each line. It checks each line, and it streams the good lines
back as `data-spec` parts of a UI message stream of the AI SDK (Server-Sent Events). It reports
each other line as a `data-skipped` part. The key of the model stays on the server.

The proxy refuses an origin that is not in `SPLINE_ALLOWED_ORIGINS` (403). It accepts 10
requests a minute from each address (429). A prompt has 1 to 500 characters (400). The rate
limit is in the memory of one function instance. For a hard limit, also set a spend limit on
the API key.

| Environment variable     | Default             | What it sets                                    |
| ------------------------ | ------------------- | ----------------------------------------------- |
| `ANTHROPIC_API_KEY`      | none                | The key of the Claude API. Necessary.           |
| `SPLINE_MODEL`           | `claude-sonnet-5-5` | The model.                                      |
| `SPLINE_ALLOWED_ORIGINS` | none                | The origins that can call, separated by commas. |
| `SPLINE_RATE_LIMIT`      | 10                  | The requests a minute from one address.         |

The function asks for `fallbacks: "default"` (the beta `server-side-fallback-2026-07-01`): when
the model refuses a prompt, the API runs it again on the fallback model of that kind of refusal.

Deploy it:

1. Install the Vercel CLI and log in: `npm i -g vercel`, then `vercel login`.
2. Link the folder to a new project, and set the variables:

   ```bash
   cd servers/model-proxy
   vercel link --project spline-model
   vercel env add ANTHROPIC_API_KEY production
   vercel env add SPLINE_ALLOWED_ORIGINS production   # https://joegaudet.com
   vercel env add SPLINE_MODEL production             # optional
   ```

3. Deploy: `vercel deploy --prod`.
4. Check it (the key is not used for a refused origin):

   ```bash
   curl -i -X POST https://spline-model.vercel.app/api/flow \
     -H 'origin: https://example.com' -d '{"prompt":"x"}'   # 403
   ```

The URL of the proxy is `https://spline-model.vercel.app/api/flow`.

## Connect the demo page to the servers

`pnpm demo:build` reads the URLs at build time. Vite gives only the variables with the `VITE_`
prefix to the page, so the names in the build are:

| Build variable          | Value                                      |
| ----------------------- | ------------------------------------------ |
| `VITE_SPLINE_SYNC_URL`  | `wss://spline-sync.fly.dev/ws`             |
| `VITE_SPLINE_MODEL_URL` | `https://spline-model.vercel.app/api/flow` |

Set them as repository variables (Settings, Secrets and variables, Actions, Variables:
`SPLINE_SYNC_URL` and `SPLINE_MODEL_URL`). Then add these lines to the `env` of the step of
`.github/workflows/pages.yml` that runs `pnpm site:build`:

```yaml
env:
  VITE_SPLINE_SYNC_URL: ${{ vars.SPLINE_SYNC_URL }}
  VITE_SPLINE_MODEL_URL: ${{ vars.SPLINE_MODEL_URL }}
```

An empty variable is the same as no server: the demo uses its fallback. To try a server on your
computer: `VITE_SPLINE_SYNC_URL=ws://localhost:8080/ws pnpm demo:build`, with
`SPLINE_ALLOWED_ORIGINS=http://localhost:5173` on the server (the origin of the page).

## Tests

The tests run in Node with no network beyond `localhost`. The test of the proxy uses a fake
model client, so it needs no install:

```bash
node --test 'servers/model-proxy/test/*.test.js'
```

The test of the config of the proxy (`test/till/`) needs the packages of the folder:

```bash
cd servers/model-proxy && npm install && npm test
```

The test of the sync server starts the server on a free port, and syncs a change between two
Dovetail clients. It needs the packages of the folder:

```bash
cd servers/sync && npm install && npm test
```

`npm run typecheck` in each folder checks the types (`tsc` reads the JSDoc types of the
JavaScript files).
