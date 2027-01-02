# @raylinea/config — shared tsconfig presets and Biome plugins

- A preset is strict JSON with no comments. Its reason goes in this file.
- A package with no matching preset extends `tsconfig.base.json`.
- Every `extends` in here is package-relative (`./base.json`). One that leaves the package breaks Vite, and `tsc` does not show it.
- `esm.json`: the same package once more as ES modules, for a web app's bundler, which then leaves out of a page what the page does not use. It cannot do that with CommonJS. A package offers it in `exports` as `module`; Node and the types take the first build, so it checks nothing and writes no types.
