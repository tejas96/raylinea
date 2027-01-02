---
name: heliogrid-simple-synced-workflow
description: "Owner 2026-12-16: one folder, one fix-and-look loop, no parallel writers, few hand-offs; the overnight Structure run wasted time, quality and cost by making it complicated"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 42ffa683-c776-49df-bf9b-ef258783bfe1
  modified: 2026-12-16T11:59:44.817Z
---

Keep a build or fix run simple and in step: one folder, one writer at a time, and each change seen on the running app before the next starts. Agents run in parallel only when they read and do not write, such as reviewers and scorers.

**Why:** the overnight Structure run (PRs #526–#529) ran many writers at once. That forced extra machinery: a second clone, patches moved between folders, fixers working with no app, several QA rounds to catch bugs the fixes made, and repeated full checks. The owner said this cost time, quality and money, and was not needed.

**How to apply:**
- One loop: fix → look in the pane or the phone app → next fix. At the end: one `pnpm check`, then commit and push in the same folder.
- Do not ask the owner about workflow choices. Pick the simple, in-step way yourself.
- Before adding a helper, patch, copy or extra round, ask: does this add a hand-off? If yes, find the simpler way.
- Related: [[heliogrid-one-check-at-end]], [[heliogrid-heavy-work-to-subagents]], [[heliogrid-target-fixes-no-repeat-rounds]].
