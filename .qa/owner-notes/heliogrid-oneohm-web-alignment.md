---
name: heliogrid-oneohm-web-alignment
description: Owner rulings 2026-11-15 for aligning HelioGrid web+native to OneOhm WEB; before/after samples first
metadata:
  node_type: memory
  type: project
  originSessionId: 8c8e2e5a-d428-4f93-acfb-7ddd93cce814
  modified: 2026-11-15T15:15:06.577Z
---

Gap audit 2026-11-15 found tokens mostly match OneOhm web but components differ (selected = accent wash vs white thumb, glass cards, full pills, hand-drawn thin icons, slow sidebar fold, no page fade, phone title 40) plus 9 true duplicates (CardBody/BlockBody, 25 shimmer copies, 3 progress rings, 150 hand-built icon boxes, SettingsListRow, 3 share bars, SignupSteps, customer-link CSS).

Owner rulings:
- Fix every item. Replace hand-drawn icons with Lucide (OneOhm web uses lucide-react 1.60.0; lucide-react-native for native).
- Filter bar: keep the filter circle with its count badge and the counts; the rest goes OneOhm style.
- Cards: solid white (hairline, r24, no shadow, no hover lift) ONLY for data/list item cards; summary-type cards and the hero (LeadDeckCard/HeroPanel) keep glass as now.
- Phone page title 28px. Motion: OneOhm web timings + page fade-in; keep our glow/Lottie/sky graphics (Linear-style feel).
- Owner wants a before/after view of each component before the build.

**Why:** owner saw nothing matching OneOhm web. **How to apply:** build only after the before/after samples get a yes and block 8 (PR 407) merges; see [[heliogrid-oneohm-shell-and-table]], [[heliogrid-ask-before-a-change-removes-something]].

(Put back on 2026-12-13 from a copy of 2026-11-15. It may lack later edits: where its line in MEMORY.md says otherwise, the line wins.)
