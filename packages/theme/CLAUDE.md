# @raylinea/theme — every visual value, typed once

- `src/tokens/` is the one source: colour, type, spacing, corners, shadow, motion.
- A colour name is declared once in `COLOR_TOKENS`. Light and dark must hold every name, or it does not compile.
- A new colour pair joins `src/contrast.ts` with its lowest contrast, for light and dark.
- A web font in `assets/fonts` ships only when `BUNDLED_FACES` names it.
- In dark, a well (`canvas-sunken`) is a step lighter than `canvas` and darker than `fill-hover`, or nobody sees it. No check catches this.
