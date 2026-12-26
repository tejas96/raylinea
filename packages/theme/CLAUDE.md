# @raylinea/theme — every visual value, typed once

- **`src/tokens/` is the one source.** Colours (`colors.ts`: light, dark, and field mode as a light
  variant), type, spacing, radius, elevation and motion are typed TypeScript. A colour name is
  declared once in `COLOR_TOKENS`, and each palette is a `Record` over it, so a palette missing one
  does not compile.
- **A new colour pair is declared in `src/contrast.ts`** with its floor, in light, dark and field
  mode.
- Consumers read `dist/`: after editing `src/`, run `pnpm --filter @raylinea/theme build`.
- The build's outputs are the `package.json` exports.

## Traps

- A web font file in `assets/fonts` that is not named in `BUNDLED_FACES` is never shipped, and a
  family whose file reads another name fails the build.
- A dark well (`canvas-sunken`: a track, a skeleton, a disabled box) darker than the page cannot be seen on it, and no contrast pair catches it, since a track has no floor → in dark a well is a step LIGHTER than `canvas` and darker than `fill-hover`.
