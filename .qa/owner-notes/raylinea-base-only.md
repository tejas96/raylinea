---
name: raylinea-base-only
description: Owner 2027-01-01 - the redesign back end keeps only tenant isolation, market facts and the technology (Temporal, outbox); front end keeps the design system and the website; sign-in, companies, invites, files, notices are deleted; where the old code is
metadata:
  type: project
---

Owner, 2027-01-01 (by voice): keep only the code that keeps one company's reads and writes apart, market data and technology (Temporal and the rest); delete the rest of the back end, the old design parts and the QA part. Repository structure, project tools and the Claude files stay. This replaces the earlier "keep sign-in, companies, files, notices" of the same day.

- Last commit with sign-in, companies, files and notices: `1b2c0dc2c`. Last commit with everything: `f6cf94f09`. Read the old maths there before a module is built new.
- `0003_only_isolation.sql` refuses a database that holds an account or a company: the new app needs a new, empty database.
- Roles are gone too; new rights are designed with the team module.
- There is no plan file and no feature list: the owner had `.ops/redesign.md` removed on 2027-01-01 ("let Claude decide how to clone"). Do not write a new one. Old README files and set-up notes: `.ops/notes/`. Notes on the reference product, PitchSun: `/Volumes/works-space/heliogrid/.qa/pitchsun-test.md`.
- `CLAUDE.md` has no numbered laws or sections and names no old code (owner, same day): keep it so.

**Why:** the owner wants a clean start, so that old and new code do not clash while the product is built.

**How to apply:** never bring an old module back; build it new. Sign-in is part of module 1, not a step before it: sign-up and login like the reference product, normal email and mobile number, no OTP by phone or email; Google sign-in only if the reference has it; no plan before the clone. Country choice and company switch come with it. The clone starts only when the owner says "start". In a clean-up, delete first and let the type checker find the loose ends: the owner does not want a long reading phase. See [[raylinea-build-without-owner]] and [[raylinea-studio-left-redesign]]. This note ends when module 1 is merged.
