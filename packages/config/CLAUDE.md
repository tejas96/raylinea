# @raylinea/config — shared tsconfig presets and Biome plugins

- A preset is strict JSON with no comments. Its reason goes in this file.
- A package with no matching preset extends `tsconfig.base.json`.
- Every `extends` in here is package-relative (`./base.json`). One that leaves the package breaks Vite, and `tsc` does not show it.
