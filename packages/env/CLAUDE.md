# @raylinea/env — the only package that reads the environment

- `schema/` describes, `parse.ts` validates, `server.ts` reads. `temporal.ts` reads the Temporal credential files.
- `web.ts` reads nothing: a web app passes the values in, because a browser has none.
- A new variable is a schema edit here and a line in `.env.example`.
- A secret never has a `.default()`: without it the app does not start.
- A default that is not secret lives in the schema, never behind `??` in an app.
- Real values: the host's secrets in production, `.env.local` on this machine. A real environment variable wins over the file.
- No real secret stands in the schema or in `.env.example`.
- `parseEnv` throws and never exits. The app decides what a failure means.
- A fixed port is written once: `API_PORT_DEFAULT` and `WEB_PORT_DEFAULT` (`CLAUDE.md` §5).
- The files that may read `process.env` are named in `biome.json` (`noProcessEnv`). Do not "fix" one of them.
- Never move this into `packages/config`: `domain` may import that package, and must never read the environment.
