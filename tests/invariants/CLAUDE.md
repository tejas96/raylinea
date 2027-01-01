# @raylinea/invariants — the checks that prove the rules

- `src/run.ts` runs every check. Each check is one file in `src/`.
- A check that scans the repository reads files through `repo-files.ts` and refuses an empty scan, or it passes on nothing.
- A check that needs no database goes above the `DATABASE_URL` return in `run.ts`, so it never skips.
- A database check uses the container that exists. Never make a container or copy a database.
- `company-links.ts`: every link between two company tables names the company and can wait.
- Run all: `pnpm turbo test`. It rebuilds first; without that, a check reads the old `dist/` and passes falsely.
