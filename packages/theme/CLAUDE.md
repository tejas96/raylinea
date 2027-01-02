# @raylinea/theme — every visual value, typed once

- `src/tokens/` is the one source: colour, type, spacing, corners, widths, layers, window steps, shadow, motion.
- A colour name is declared once in `COLOR_TOKENS`. Light and dark must hold every name, or it does not compile.
- A new colour pair joins `src/contrast.ts` with its lowest contrast, for light and dark.
- Geist sets every title and every large figure (in a part: `font-heading`). Inter sets every other word. Two weights: 400 and 500.
- A web font in `assets/fonts` ships only when `BUNDLED_FACES` names it. Each is split by script (`PARTS`; English alone is the first part) and cut to what is drawn, so a first page brings 25 KB of letters and not 117: `fonttools varLib.instancer <file> wght=400:500`, then (not for Devanagari, whose letters need every rule they have) `pyftsubset <file> --unicodes='*' --layout-features=kern,ccmp,locl,mark,mkmk,liga,tnum --flavor=woff2`.
- The main colour is graphite, and a person may choose one of five others for their device (`data-colour` on the page). All of them are in `tokens/main-colour.ts`, each with its light and dark, and the build measures every pair in every one. A part uses those names, never a grey of its own. None is orange (a plant makes power) or red (late).
- Words on `action-primary` are `on-action`, which is dark in dark. Words on `action-danger` are `on-danger`, always white. No words go on `danger`.
- In dark, a well (`canvas-sunken`) is a step lighter than `canvas` and darker than `fill-hover`, or nobody sees it. No check catches this.
