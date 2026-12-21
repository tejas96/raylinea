# Firebase — project state & remaining wiring

> **OUTDATED (2026-12-19):** The `raylinea-app` project named below does **not** exist, and the
> `.ops/google-cloud.md` record referenced below is absent (`.ops/` is empty). Two new projects —
> **`raylinea-dev`** (`11787597767`) and **`raylinea-prod`** (`279336350555`) — now exist on Blaze
> under billing account `Raylinea` (`011B26-211F0C-157090`) with basic Firebase Auth (Email/Password
> and Google only). See [auth-and-infra-plan.md](./auth-and-infra-plan.md) for the verified state
> and remaining work. This file will be rewritten once `raylinea-prod` Android fingerprints,
> custom domains, and the new Firebase sign-in door are in place.

---

**Created 2026-07-26** (visible-browser session, owner's Google account).

| Item | Value |
|---|---|
| Project | **Raylinea** · id `raylinea-app` · Spark (no-cost) plan |
| Analytics | Enabled (Default Account for Firebase) — Crashlytics breadcrumbs ready |
| Android app | `com.raylinea.app` (nickname "Raylinea Android") — `google-services.json` in the phone app (not in this repo), google-services plugin 4.5.0 applied |
| iOS app | `com.raylinea.app` (nickname "Raylinea iOS") — `GoogleService-Info.plist` in the phone app (not in this repo), added to the Xcode Resources phase |
| Bundle/application id | Both platforms moved OFF the RN template default to **`com.raylinea.app`** (store identity — never change post-publish) |

RNFB (`@react-native-firebase/app` + `messaging` 25.1.0) auto-initialises from these
files — no code required for init.

## Remaining (external clocks — none block development)

1. **iOS remote push**: upload the **APNs Auth Key** (.p8) to Firebase → Cloud Messaging
   → Apple app config. Requires the **Apple Developer account** (paperwork). Until then:
   Notifee local notifications work everywhere; FCM delivery works on **Android** today.
2. **Server-side sends (PushPort)**: create a service account key (Project settings →
   Service accounts → Generate private key) → `FCM_SERVICE_ACCOUNT_JSON_BASE64` in env.
   Do this when Track A wires PushPort; key generation is one click.
3. **Crashlytics SDK** (`@react-native-firebase/crashlytics`) — add with the first real
   release build; Analytics is already collecting.
4. Production hardening later: separate `raylinea-app-stg` project if/when a staging
   environment exists (config files are per-project — the RN build flavors decide).

## Google sign-in clients (`M01-02`)

The OAuth clients live in the Google Auth Platform of each Google Cloud project; their ids and
the full record are in the owner's private `.ops/google-cloud.md`. Where each id is set:

| Client | Used by | Set in |
|---|---|---|
| Raylinea Web | the Android app's token audience; the web has no Google sign-in until the new sign-in draws one | the api's `GOOGLE_CLIENT_IDS` only, since the phone app and the web's old sign-in were removed |
| Raylinea iOS | the iOS app's sheet and token audience | nowhere in the repo since the phone app was removed; the api still accepts its id (`GOOGLE_CLIENT_IDS`) |
| Raylinea Android debug | Google's check of the Android package and debug signing key; never in a token | the Google Cloud console only |

The api accepts a token only when its audience is in `GOOGLE_CLIENT_IDS` — the web and iOS ids
of that environment.

## Committed vs local

`google-services.json` and `GoogleService-Info.plist` for this project are **committed**
(standard practice — they are client identifiers, not secrets; API restrictions live on
the Google Cloud side). The service-account JSON (server key) is a SECRET — env only.
