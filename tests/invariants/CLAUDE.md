# @raylinea/invariants — the checks that prove the rules

- `src/run.ts` runs every check. Each check is one file in `src/`.
- No fixture factory, no mock, no helper library.
- A check that scans the repository is a pure `find…(repo)` and a `run…(repo)` that throws. It reads files through `repo-files.ts` and refuses an empty scan.
- A check that needs no database goes above the `DATABASE_URL` return in `run.ts`, so it never skips.
- A database check uses the container that exists. Never make a container or copy a database.
- Run all: `pnpm turbo test`. It rebuilds first; without that, a check reads the old `dist/` and passes falsely.
