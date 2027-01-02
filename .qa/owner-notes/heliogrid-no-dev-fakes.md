---
name: heliogrid-no-dev-fakes
description: "No development-only fake that looks real (stand-in pictures, fake sources); dev runs the real service or says plainly that it is absent"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 191f0611-7a35-4c48-ae16-5b2aeb7e73f0
  modified: 2026-11-20T12:40:41.697Z
---

Development runs the same path as production: the real service on the dev key, or the absent
source that says so in plain words. Never a dev-only stand-in that looks real. A memory source
stays for tests only (a suite never reaches a third party).

**Why:** 2026-11-20 the studio's stand-in sky picture (a fixed 54 m local photo, shown for any pin
within 1 km) stayed after the Map Tiles key worked; the owner moved the pin to another roof and
the roof step looked "broken completely" — the bug was the fake, not the studio. The owner asked
what causes such issues and said to remove it completely: "we need very clean strategic and proper
flow". It was removed the same day (source, env var, `stand_in` name, words, folder).

**How to apply:** before adding a dev shortcut for a missing key or service, use the absent path
instead; when a key starts working, delete any fallback the same day. Before each fix, write the
short list of what can change (pin, name, mount, another editor, phone) and try each in the app —
see [[heliogrid-studio-way]] and [[heliogrid-complete-fix-first-time]].

(Put back on 2026-12-13 from a copy of 2026-11-20. It may lack later edits: where its line in MEMORY.md says otherwise, the line wins.)
