---
name: heliogrid-heavy-work-to-subagents
description: "Owner 2026-12-14 — a long build must not run whole in one session (it was compacted many times); give reviews, fix rounds, QA walks and proof pictures to subagents, the session only briefs, checks and commits"
metadata:
  type: feedback
---

Owner, 2026-12-14, late in the Panels step: "why all task performing in single session ? it manytime compacted please use subagents accordingly".

**Why:** browser pictures and long code reads fill the context; each compaction loses detail and time.

**How to apply:** on a build longer than one block of work, keep the session for the plan, the commits and the checks. Hand each separable piece (one chunk's screens, one list of fixes, one QA walk, the proof pictures) to one subagent at a time per set of files. Write one short guide file in `.qa/` first (paths, build loop, traps, never-do list) so a brief stays small; `.qa/review/helper-guide.md` was the first. Check the diff and the running app before the commit. This narrows [[heliogrid-small-fixes-inline]]: a fix of a few lines still stays in the session.
