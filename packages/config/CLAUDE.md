# @raylinea/config — shared build config: tsconfig presets and Biome plugins

- A preset is strict JSON (Biome refuses a comment), so a preset's reasons go in this file.
- A package with no matching preset extends `tsconfig.base.json` directly (there is no browser or
  react preset).

## Traps

- An `extends` that climbs out of this package resolves against the CONSUMER's `node_modules` for any tool that does not realpath: `tsc` realpaths and hides it, Vite does not, so a green typecheck does not prove these paths resolve → every `extends` here is package-relative (`./base.json`).
