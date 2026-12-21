# Auth and infra plan — decisions, fact-checks, order of work

**Status:** written 2026-12-19 on branch `infra-setup`. Step 1 (docs) is done and step 2 (cloud
projects) is mostly done (§6). No code or database has changed yet. Every step below waits for
the owner's yes.

## 1. Owner's decisions

1. Keep only **email/password** and **Google** sign-in. Both are free on the Firebase Spark plan.
2. Remove **phone OTP** sign-in completely from the codebase.
3. Remove **MSG91 and every SMS path** completely: no SMS rail, no config, no docs.
4. **Team invites are links.** The inviter copies the invite link and sends it themselves, on
   WhatsApp, email or a call. The platform sends no invite message.

## 2. Fact-check results

### Decision 1: email/password and Google, free on Spark — CONFIRMED, with notes

Source: Firebase Auth docs, the Firebase pricing page and the Identity Platform pricing page
(checked 2026-12-19).

| Sign-in method | Spark (no billing) | Blaze (billing linked) |
|---|---|---|
| Email/password | Free, no user limit | Free, no user limit |
| Google | Free, no user limit | Free, no user limit |
| Phone (SMS code) | Not available | Paid per SMS: first 10 a day free, then India $0.07 each |

| Firebase email limits | Spark | Blaze |
|---|---|---|
| Verify-address emails | 1,000 a day | 100,000 a day |
| Password-reset emails | 150 a day | 10,000 a day |

- **Do not upgrade to "Firebase Authentication with Identity Platform".** After that upgrade,
  email and Google stop being unlimited. Spark gets 3,000 daily active users. Blaze gets 50,000
  monthly active users free, then $0.0055 per user.
- **The project will be on Blaze anyway.** Google Maps (place search, sky picture, map tiles,
  Solar heights, road view) needs a billing account, and linking billing moves Firebase to Blaze.
  Email and Google sign-in stay free there. Set a budget alert.
- **Firebase sends the account emails** (verify, reset). With invites as copied links, the
  platform needs **no email or SMS provider of its own** for now.

### Decision 2: remove phone OTP — AGREE; it is an identity change, not a small delete

The phone number is the account's main key today. These must change before OTP can go:

- `user_account.phone_e164` is `NOT NULL UNIQUE`. It is the only way an account is found
  (`packages/db/src/schema/identity.ts`).
- The current Google door also needs an SMS code to link a phone (`auth.service.ts`,
  `signInWithProvider` → `LOGIN_NOT_LINKED`).
- **Invites are keyed by phone, from start to end:**
  - Creating an invite needs `phoneE164` in the request body. The api checks that a market
    reaches it (`invitation.service.ts:60`, `deliverablePack(body.phoneE164)`).
  - The `invitation` table has `invitee_phone_e164` as `NOT NULL`, with the index
    `invitation_tenant_phone_idx` (`packages/db/src/schema/invitation.ts:35`, `:56`).
  - "Already on the team" and "already invited" are checked by phone
    (`invitation.repository.ts:102`–`103`).
  - Accepting checks `session.actor.phoneE164 === invite phone` (`invitation.service.ts:150`).
  - The invite landing page has its own phone-code step: `packages/domain/src/auth/invite-landing.ts`
    (step `otp`) and `packages/data/src/session/invite-join.ts`.
- **A new company's market (country) comes from the owner's phone** (`tenant.service.ts:68`,
  `marketOfPhone`). A new account's language and units come from it too (`auth.service.ts`,
  `deliverablePack(phoneE164)`).
- Join requests and the team roster show the person's phone.
- The session actor carries `phoneE164` across the api.
- **51 api test files use the test helper that holds the OTP sign-in** (`apps/api/tests/support/http.ts`,
  using `DEV_OTP_PHONES` / `DEV_OTP_CODE`). Not all of them sign in, but any that do go through
  OTP. CI sets those two variables (`.github/workflows/ci.yml:66`).
- Sign-in codes are a billing meter: `OtpUsageService` writes `otp_delivery` usage (`M12-33`).
  The Postgres enum `usage_meter` holds `otp_delivery`.
- Database: table `otp_challenge` and enum `otp_channel` (`sms`, `voice`).
- Domain and client code: `packages/domain/src/auth/otp*.ts`, `login-state.ts`,
  `login-reducer.ts`, the invite landing's code step (`invite-landing.ts`, `invite-join.ts`),
  `packages/data/src/auth/repository.ts`, the session store, `packages/contracts/src/auth.ts`
  and the OpenAPI file.
- The web has **no sign-in page today** (`/login` has no page). So there is no web OTP screen
  to remove.

Customer and lead phone numbers (CRM, proposals, customer link, payments) are separate. They stay.

**Recommendation.** Remove OTP only *after* the Firebase door works and the tests sign in
through it. Deleting OTP first would break every api test that signs in, and leave no way to
sign in at all.
Keep `phone_e164` as an **optional, unverified contact field**, nullable rather than deleted.

### Decision 3: remove MSG91 and every SMS path — CONFIRMED

There is no MSG91 code, no npm package and no env key in `.env.example` or `.env.local`. The
`Msg91OtpAdapter` named in `msg91-setup.md` was never built.

The full list of SMS paths to delete:

| What | Where |
|---|---|
| MSG91 setup doc | `infra/ops/msg91-setup.md` (whole file) |
| DLT and MSG91 rows | `infra/ops/company-registration-blockers.md` |
| Market pack adapter | `packages/domain/src/rails/pack.ts:233` `otp_delivery: ['MSG91']`, the test `packages/domain/tests/rails/pack.test.ts:40`, the capability in `RAIL_CAPABILITIES` and `rails/pack-schema.ts` |
| SMS port | `packages/contracts/src/ports/message-delivery.ts` (`MESSAGE_DELIVERY`) |
| Development SMS adapter | `apps/api/src/modules/auth/internal/message-delivery.development.ts` and its test |
| Production SMS boot guard | `apps/api/src/modules/auth/auth.module.ts`, the `MESSAGE_DELIVERY` factory |
| Sign-in code sends | `apps/api/src/modules/auth/internal/otp.service.ts` |
| Invite text | `InvitationMessageService`, the worker's `inviteMessage` workflow (`apps/worker/src/modules/team`), its contract in `@raylinea/contracts/workflows`, and `tests/invitations/message-handoff.test.ts` |
| Billing notice SMS | the `text()` step in `BillingNoticeService` and `RecordedCarrier` in `tests/billing/notice-bench.ts` |
| Message wording | `platformMessage` `team_invite` and `billingNoticeMessage` in the market calling rules, if nothing else uses them |
| README line | `README.md:95` (the dev code in the api log) |

**What this changes for the product. This is not a disagreement, just facts to know:**

- **Billing notices:** after removal, they reach EPC Owners **in the app and by push only**.
  Push needs `FCM_SERVICE_ACCOUNT_JSON_BASE64` in production. Without it, push only writes to
  the log, so owners would see notices only inside the app.
- **Invites:** the invite screen must show the link with Copy and Share buttons. The link is
  made from `INVITE_LINK_SECRET` and the invite id (`inviteLinkSecret(id)`). So the api can
  rebuild it **at any time** while the invite is pending: at creation, and again later from the
  team screen. Only its hash is stored. The secret stays.
- **Upside:** no SMS means **DLT registration is not needed**. One company-registration blocker
  is gone. If phone sign-in is ever wanted again, Firebase phone auth (on Blaze) sends the SMS
  itself, with no MSG91 and no DLT templates of our own.

### Recommendation for copied invite links

With a copied link, **the link itself is the invite**. Anyone who holds it can join. So:

- A **single use** link: the first account to accept spends it.
- A **short expiry**. 7 days is my suggestion. Invites already expire today; keep that.
- **Revoke** the link from the team screen. Revoking already exists for pending invites.
- **Roles come from the invite**, never from the link's text.
- Optional: the inviter types the invitee's **email**. Then accepting checks the verified email,
  and a forwarded link cannot be used by someone else. My pick: keep the email optional for now.

### Google Cloud and domain findings (verified in CLI & consoles, 2026-12-19)

Checked with `gcloud`, the `firebase` tool, Firebase Console, and Google Cloud Console (read-only).

- **Two Raylinea projects now exist and both have Firebase added:**
  - `raylinea-dev` (project number `11787597767`) — Auth is **basic** (not Identity Platform), only Email/Password and Google enabled, Phone off, one account per email enabled, email enumeration protection enabled. Authorized domains: `localhost`, `raylinea-dev.firebaseapp.com`, `raylinea-dev.web.app`. Registered apps: 1 Android (`com.raylinea.app`, 2 SHA-1/256), 1 iOS (`com.raylinea.app`), 1 Web. Service accounts include `firebase-adminsdk-fbsvc` and `push-sender`.
  - `raylinea-prod` (project number `279336350555`) — Auth is **basic** (not Identity Platform), only Email/Password and Google enabled, Phone off, one account per email enabled, email enumeration protection enabled. Authorized domains: `raylinea-prod.firebaseapp.com`, `raylinea-prod.web.app` (`localhost` excluded). Registered apps: 1 Android (`com.raylinea.app`), 1 iOS (`com.raylinea.app`), 1 Web. Service accounts include `firebase-adminsdk-fbsvc` and `push-sender`.
- **Billing & budget alert are set up:** New open billing account `Raylinea` (`011B26-211F0C-157090`) is linked to both `raylinea-dev` and `raylinea-prod` (both show Blaze). Shared monthly budget `Raylinea monthly` is set to **INR 1,000/month** (alerts at 50%, 90%, 100%, emailed to billing admins; alerts only, no hard cap). Older accounts "My Billing Account" and "ocr" remain closed.
- **Both CLIs use the same account:** `gcloud` and `firebase` are both signed in as `tejas96patil@gmail.com`.
- **Maps APIs & keys are created on both projects:**
  - Browser key (`Raylinea Maps browser key`): restricted to `Maps JavaScript API`, `Maps Static API`, `Map Tiles API`.
  - Server key (`Raylinea Maps server key`): restricted to `Places API (New)`, `Geocoding API`, `Maps Static API`, `Map Tiles API`, `Solar API` (no IP restriction yet).
- **Local `.env.local` & `apps/web/.env.local` status (checked 2026-12-19, values not printed):**
  - Already pointing to `raylinea-dev`: `GOOGLE_MAPS_API_KEY`, `GOOGLE_MAPS_BROWSER_KEY`, `FCM_SERVICE_ACCOUNT_JSON_BASE64` (updated 2026-12-19 to `push-sender@raylinea-dev.iam.gserviceaccount.com`, key `b0baef204208c63298c0ab2496e26d7032c4c278`), `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_GOOGLE_MAPS_KEY`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID=raylinea-dev`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=raylinea-dev.firebaseapp.com`.
  - **Still stale or missing in root `.env.local`:**
    - `GOOGLE_CLIENT_IDS` still points to old project number `349637662348` (goes away with the raw Google door in step 8).
    - `FIREBASE_PROJECT_ID` is not set yet (add alongside step 3).
  - *Cleanup note:* an earlier key (`8a2161063039d568ffdbb0f10ba653851c20e57b`, created 2026-12-19T05:32Z) still exists on `push-sender@raylinea-dev`; delete it in IAM if unused elsewhere.
- **Remaining console gaps to close:**
  - **`raylinea-prod` Android:** `Raylinea Android` (`com.raylinea.app`) has **0 SHA-1/SHA-256 fingerprints**, **no Android OAuth 2.0 Client ID**, and its auto-created `Android key (auto created by Firebase)` has **no application restrictions** (`None`). Add release / Play App Signing SHA fingerprints in Firebase and restrict that key to `com.raylinea.app`.
  - **`raylinea-dev` Maps browser key:** referrers only allow `localhost` / `10.0.2.2:3002`; add `https://raylinea-dev.web.app/*` and `https://raylinea-dev.firebaseapp.com/*` before deploying dev web to Firebase Hosting.
  - **Server Maps keys (both projects):** consider static egress IP restrictions once hosting is chosen.
  - **iOS Team ID / App Store ID & custom domain:** unset on both projects (expected pre-launch).
- **The old projects remain deleted.** `heliogrid-app` and `heliogrid-prod` were deleted on 2026-12-18, and "HelioGrid QA Agent" is deleted too. Google removes them for good about 30 days later, around **2027-01-17**. Their project ids can **never be reused**.
- **`.ops/` directory:** exists in the repo root (gitignored) but is empty; no `google-cloud.md` is present there.
- **Domains & business email (completed 2026-12-19 on Hostinger):**
  - **`raylinea.com`** registered and **Active** (expires `2027-12-19`, auto-renew ON at ₹1,499/yr excl. tax, WHOIS Privacy & Domain Lock ON, nameservers `cosmos.dns-parking.com` / `nova.dns-parking.com`).
  - **`hello@raylinea.com`** Active (`Starter Business Email`, 5 GB, 1/1 mailbox, 0/5 free aliases used, expires `2027-12-19`, auto-renew ON at ₹1,188/yr excl. tax). `support@raylinea.com` was replaced/deleted on 2026-12-19. MX, SPF, DKIM (3 CNAMEs), DMARC, and autoconfig/autodiscover are all live and verified.
  - Firebase & GCP domains updated (2026-12-19): `raylinea-prod` Authorized Domains (`raylinea.com`, `app.raylinea.com`) and both `raylinea-prod` browser keys (`raylinea.com`, `www.raylinea.com`, `app.raylinea.com`) are saved and verified; `raylinea-dev` Authorized Domains includes `dev.raylinea.com` (the 2 `raylinea-dev` browser keys are waiting on approval to drop pre-existing invalid referrer `http://localhost:*/*`).
  - Subdomain plan: `raylinea.com` / `www.raylinea.com` (public site), `app.raylinea.com` (prod web app + invite/customer links), `api.raylinea.com` (prod API), `dev.raylinea.com` (dev/QA web), `api-dev.raylinea.com` (dev/QA API). DNS `A`/`CNAME` records wait on hosting target selection.

## 3. Decided architecture

- **Sign-in:** Firebase Auth (basic, not Identity Platform), with Email/Password and Google only.
  Keep Firebase's default of one account per email address.
- **Web:** Firebase JS SDK. Google uses `signInWithPopup`. Firebase's docs say redirect sign-in
  breaks on Chrome, Safari and Firefox when the web is not on Firebase Hosting.
- **api:** a new route `POST /auth/sign-in/firebase`. It checks the Firebase ID token with `jose`,
  like today's Google checker:
  - algorithm RS256, Google's published keys
  - `aud` = Firebase project id, `iss` = `https://securetoken.google.com/<project id>`
  - not expired; `email_verified` must be true
  - one new env value: `FIREBASE_PROJECT_ID`, which is not a secret
- **Mapping:** `auth_identity(provider='firebase', subject=<Firebase uid>)` points to a
  `user_account`. If none exists, the api creates the account with its email. Then the api opens
  **our own session cookie and 10-minute token, as today**. Companies, memberships, roles and RLS
  do not change. Firebase is only the front door.
- **Account:** `user_account` gets `email` (unique). `phone_e164` becomes nullable.
- **Market:** comes from the company's country, picked at company setup, not from a phone.
- **Invites:** a copied link (§2). No platform message.
- **Notices:** in the app and by push (FCM). No SMS and no platform email.
- **Removed later:** the raw Google door and `GOOGLE_CLIENT_IDS`. Firebase tokens replace them.
  The api needs no OAuth client ids.
- **Firestore:** not used. **Files:** the existing S3-compatible store, not Firebase Storage.

## 4. Env cleanup

**Add to `.env.example`:**

| Key | Read by | Notes |
|---|---|---|
| `FIREBASE_PROJECT_ID` | api | The token's audience. Not a secret |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | web | From the Firebase web app config. Public; restrict it to our sites in Google Cloud |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | web | `<project id>.firebaseapp.com` at first |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | web | Same value as `FIREBASE_PROJECT_ID` |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | web | From the Firebase web app config |

The web values go in `apps/web/.env.local`, because Next reads env files from `apps/web` only.
Each new key also needs its schema: `packages/env/src/schema/api.ts` and `apps/web/lib/env.ts`.

**Remove from `.env.example`** (and from the env schemas and CI):

| Key or block | Why |
|---|---|
| `DEV_OTP_PHONES`, `DEV_OTP_CODE` and their comment | OTP is removed. Also drop them from `.github/workflows/ci.yml` |
| The "message rail" comment (sign-in code and invite link in the api log) | No SMS rail any more |
| `GOOGLE_CLIENT_IDS` and its comment | Firebase tokens replace the raw Google door |
| `NEXT_PUBLIC_GOOGLE_WEB_CLIENT_ID` and its comment | The web signs in through Firebase |

**Keep:** `INVITE_LINK_SECRET` (it still makes the invite link), `AUTH_TOKEN_SECRET`, the Maps
keys (with new values) and `FCM_SERVICE_ACCOUNT_JSON_BASE64` (push).

Each removal lands in the same PR as the code that stops reading it, so the app never reads a
key that is gone.

## 5. Risks

| # | Risk | What to do |
|---|---|---|
| 1 | Deleting OTP first breaks every api test that signs in, and every sign-in | Build the Firebase door and move the tests first; delete OTP last |
| 2 | A copied invite link can be forwarded | Single use, short expiry, revoke; optional email match (§2) |
| 3 | Without FCM set up in production, billing notices show only inside the app | Set `FCM_SERVICE_ACCOUNT_JSON_BASE64` before launch |
| 4 | Firebase "one account per email": Google sign-in can take over an unverified email/password account with the same Gmail | Require `email_verified` before an account or session is created |
| 5 | Existing dev accounts in `raylinea_dev` have a phone and no email, so they cannot sign in after OTP is gone | Owner decides: reset dev data, or link each account to an email once. Any migration on `raylinea_dev` waits for the owner's yes |
| 6 | Postgres cannot simply drop an enum value (`usage_meter.otp_delivery`) | Leave the value unused, or recreate the type in a migration. Nothing is deployed, so either is safe |
| 7 | `infra/ops/firebase-setup.md` says project `raylinea-app` exists. It does not (checked with `gcloud`) | Rewrite that doc when the new project exists |

## 6. Recommended order of work

Each step is its own small PR. Every commit waits for the owner's yes.

1. **Docs.** **Done 2026-12-19:** updated this plan with verified GCP/Firebase state, deleted
   `msg91-setup.md`, dropped the DLT and MSG91 rows from `company-registration-blockers.md`, and
   marked `firebase-setup.md` as outdated.
2. **Google Cloud and Firebase projects** — **mostly done 2026-12-19** (`raylinea-dev` and `raylinea-prod` created under `tejas96patil@gmail.com`, billing account `Raylinea` linked, INR 1,000/month budget alert set, basic Firebase Auth with Email/Password + Google enabled, Maps APIs and dev/prod keys created, dev Maps and Firebase web keys placed in `.env.local` / `apps/web/.env.local`). Remaining:
   - Add release / Play App Signing SHA-1 & SHA-256 fingerprints to `raylinea-prod` Android and restrict its auto-created Android API key to `com.raylinea.app`.
   - ~~Replace stale `FCM_SERVICE_ACCOUNT_JSON_BASE64`~~ — **done 2026-12-19** for `raylinea-dev` (`push-sender@raylinea-dev.iam.gserviceaccount.com`, role `roles/firebasecloudmessaging.admin`).
   - Add dev Hosting referrers (`raylinea-dev.web.app`, `raylinea-dev.firebaseapp.com`) to `raylinea-dev`'s Maps browser key if deployed there.
3. **api: the Firebase door.** Add the `jose` checker, `FIREBASE_PROJECT_ID`, a test double and
   the route. Migration: `user_account.email`, nullable phone, `firebase` provider value. Add the
   new env keys (§4).
4. **Tests move.** `tests/support/http.ts` signs in through the Firebase test double. CI drops
   `DEV_OTP_*`.
5. **Identity rekey.**
   - **Invite schema migration:** make `invitation.invitee_phone_e164` nullable, or drop it.
     Drop or replace the index `invitation_tenant_phone_idx`. Add an optional `invitee_email`.
   - **Create invite:** the request body no longer needs `phoneE164`, and the market check on it
     goes. "Already on the team" and "already invited" move off the phone (to the email when it
     is given).
   - **Show the link:** the api returns the link at creation, and can rebuild it later for a
     pending invite.
   - **Accept:** the phone check goes. The optional email match is added.
   - **Market** comes from the company's country. **Roster and join requests** show email.
6. **Remove every SMS path** (the table in §2): the port, the adapter, the boot guard, the
   invite-text workflow, the billing-notice SMS step, the market pack adapter and capability,
   and the docs.
7. **Remove OTP.** Delete routes, contracts, services, repositories, the domain OTP policy, the
   client phone-login state, the invite landing's code step (`invite-landing.ts`,
   `invite-join.ts`), `OtpUsageService` metering, `DEV_OTP_*` and the tests.
   Migration: drop `otp_challenge` and `otp_channel`; handle `usage_meter`.
8. **Remove the raw Google door**, `GOOGLE_CLIENT_IDS` and `NEXT_PUBLIC_GOOGLE_WEB_CLIENT_ID`.
9. **Web sign-in pages:** sign in, sign up, verify email, reset password, Google popup, plus the
   invite Copy and Share buttons. This can run alongside steps 5–8 once step 3 lands.

## 7. Open decisions for the owner

- ~~The owner Google account~~ — settled as `tejas96patil@gmail.com` (both CLIs + both projects).
- ~~Billing~~ — new open billing account `Raylinea` (`011B26-211F0C-157090`) linked to both projects with INR 1,000/month alert.
- `raylinea-prod` Android release / Play App Signing SHA-1 & SHA-256 fingerprints — **deferred (2026-12-19):** Android development has not started yet, so no release key exists. Add fingerprints and restrict the prod `Android key (auto created by Firebase)` once Android builds begin.
- ~~Dev `FCM_SERVICE_ACCOUNT_JSON_BASE64`~~ — updated 2026-12-19 to `push-sender@raylinea-dev.iam.gserviceaccount.com` (new key `b0baef204208c63298c0ab2496e26d7032c4c278`). Confirm whether the earlier key `8a2161063039d568ffdbb0f10ba653851c20e57b` can be deleted.
- ~~The domain~~ — **`raylinea.com`** purchased & active (`2027-12-19`) with **`hello@raylinea.com`** on Hostinger. Next infra choice: DNS manager (Hostinger vs Cloudflare) and hosting targets for `raylinea.com`, `app.`, `api.`, `dev.`, `api-dev.`.
- The invite link: email match optional (my pick) or required.
- The old invite phone column: make it nullable, or drop it.
- Dev data in `raylinea_dev`: reset it, or link the existing accounts to emails.
- The infra choices listed in the earlier setup review: domain, storage vendor, Oracle region and account type, Postgres hosting.
