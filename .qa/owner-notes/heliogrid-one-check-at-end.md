---
name: heliogrid-one-check-at-end
description: "Owner 2026-12-16: run pnpm check once at the end of a fix run, never after each group of fixes"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 42ffa683-c776-49df-bf9b-ef258783bfe1
  modified: 2026-12-16T11:54:15.499Z
---

Run `pnpm check` ONCE, when all the fixes of a run are done (and once before the push, if the tree changed after it). A fixer or helper never runs it after each group or item.

**Why:** the owner saw fix rounds take about 3 hours. Several `pnpm check` runs per round (22-package typecheck, minutes each) wasted time and made them wait.

**How to apply:** in fixer and helper briefs write "one `pnpm check` at the end". Between fixes, build a shared package (domain → contracts → i18n → data) only when it changed and the next code imports that change. If the final check finds errors, fix them and run it again. Related: [[heliogrid-small-fixes-inline]], [[heliogrid-heavy-work-to-subagents]].
