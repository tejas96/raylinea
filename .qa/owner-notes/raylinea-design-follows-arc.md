---
name: raylinea-design-follows-arc
description: Owner 2027-01-01 - the new app's design system follows Arc UI (uiarc.dev) in fonts, colours, sizes, widths; replaces "sizes follow the reference product"
metadata:
  type: project
---

On 2027-01-01 the owner said the new app follows the design system of Arc UI (uiarc.dev): font, colour, size, width, dimension. They find it very attractive.

**Why:** they want an attractive, modern look. This replaces the older rules "sizes and shapes follow PitchSun" and "page and text colours same as PitchSun".

**How to apply:**
- The source is the free, MIT file `https://uiarc.dev/r/arc-foundation.json` (all tokens, light and dark). Their skill text `design.md` has older sizes: trust the file.
- Take the values and the look only. Our parts stay on shadcn/ui + Base UI, motion Animate UI, icons Lucide (Arc uses Radix and Hugeicons). See [[raylinea-base-only]].
- Arc Pro parts and screens are paid: look for ideas, never rebuild their source.
- Weak spots to fix: amber badge text in light 4.21:1, white on the dark button 4.03:1, and text fields show focus only by the border. Keep our own contrast check, focus ring and 44 px touch size.
- Main colour: graphite (black and white), owner 2027-01-01, by voice. It replaced Arc's blue, chosen the same day. Colours only where they have a job: status, errors, links, focus, charts.
- A choice of themes comes later: each user picks one (the owner named sunrise, ocean, emerald, indigo, teal as examples). So every main-colour value sits in one file, `packages/theme/src/tokens/main-colour.ts`. The chooser is not built.
- A hand-drawn widget with Arc's numbers was rejected on 2027-01-01 ("0% match"). Show Arc's look only with their real free parts: `.qa/arc-sample/` (build: `node build.mjs`, pages in `out/`), beside a picture of the real Arc screen. The browser pane loads only one-file pages: put script, style and fonts inside.
- Fonts (owner 2027-01-01: "match our fonts to Arc"): **titles in Geist** (owner 2027-01-01, said twice; Arc sets them in Inter, we do not); large figures in Geist too; Inter for every other word; weights 400 and 500 only. Copy Arc by measuring its live page (computed styles), never by eye: guessed values were rejected twice.
