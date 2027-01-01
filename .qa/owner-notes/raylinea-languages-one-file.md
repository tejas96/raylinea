---
name: raylinea-languages-one-file
description: "Owner 2027-01-01 - a new language must be one file plus one enum value, no other change; plan for 100 more languages"
metadata:
  node_type: memory
  type: project
  originSessionId: c3d82699-e66b-433d-81d3-6ae2c91623c4
  modified: 2027-01-01T12:12:57.360Z
---

The owner wants to add 100 languages later. A new language must need only **one translation file and one enum value**, and no change anywhere else.

**Why:** Raylinea is a global product. Checked on 2027-01-01 in a copy with 103 languages: build speed is no problem. What breaks is the hand-written loader list, the English text as the message id (a changed English word deletes every translation), no "draft" state (one new word blocks all languages), fonts (23 of 27 scripts missing), and dates in Japanese, Chinese and Persian.

**How to apply:** do not add a language list, a per-language CSS rule or a database enum of languages anywhere; group by script, not by language. The owner said yes to the design on 2027-01-01; it is built and merged the same day (PR #629, `packages/i18n`, its `CLAUDE.md` has the steps); the design and its weak points are in `.qa/languages/hld.md` in the redesign folder. Still open: the website's own language gaps (menu with no scroll, CSS by language name, right-to-left slider, silent old translations), only when the owner asks. To test a new part for right-to-left, add a trial Arabic file, look, and take it out again. Drop this note when the website is done too. See [[raylinea-base-only]] and [[raylinea-papers-english-only]].
