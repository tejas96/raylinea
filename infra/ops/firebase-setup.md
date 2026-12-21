# Firebase — project state & remaining wiring

| Item | Value |
|---|---|
| Projects | `raylinea-dev` (local and QA) · `raylinea-prod` |
| Android app | `com.raylinea.app` — `google-services.json` in `apps/mobile/android/app/`, google-services plugin 4.5.0 applied |
| iOS app | `com.raylinea.app` — `GoogleService-Info.plist` in `apps/mobile/ios/`, added to the Xcode Resources phase |
| In the repo | the `raylinea-dev` files; the production files are in the owner's private `.ops/firebase/prod/` |

`com.raylinea.app` is the store identity on both platforms — never change it after publishing.
RNFB (`@react-native-firebase/app` + `messaging` 25.1.0) auto-initialises from these files — no code
required for init. The sign-in that will use Firebase is planned in
[auth-and-infra-plan.md](./auth-and-infra-plan.md).

## Remaining (external clocks — none block development)

1. **iOS remote push**: upload the **APNs Auth Key** (.p8) to Firebase → Cloud Messaging
   → Apple app config. Requires the **Apple Developer account** (paperwork). Until then:
   Notifee local notifications work everywhere; FCM delivery works on **Android** today.
2. **Server-side sends in production**: the service-account key goes into
   `FCM_SERVICE_ACCOUNT_JSON_BASE64` in the host's secret store.
3. **Crashlytics SDK** (`@react-native-firebase/crashlytics`) — add with the first real
   release build (docs/engineering/03 §18).

## Google sign-in clients (`M01-02`)

The OAuth clients live in the Google Auth Platform of each Google Cloud project. Where each id is set:

| Client | Used by | Set in |
|---|---|---|
| Web | the web door (Google's sign-in page, redirect `/login/google`) and the Android app's token audience | `apps/web/.env.local` `NEXT_PUBLIC_GOOGLE_WEB_CLIENT_ID`; `apps/mobile/src/env.ts` `GOOGLE_WEB_CLIENT_ID` |
| iOS | the iOS app's sheet and token audience | `apps/mobile/src/env.ts` `GOOGLE_IOS_CLIENT_ID`; its reversed id as a URL scheme in `apps/mobile/ios/RaylineaMobile/Info.plist` |
| Android debug | Google's check of the Android package and debug signing key; never in a token | the Google Cloud console only |

The api accepts a token only when its audience is in `GOOGLE_CLIENT_IDS` — the web and iOS ids
of that environment.

## Committed vs local

`google-services.json` and `GoogleService-Info.plist` of `raylinea-dev` are **committed**
(standard practice — they are client identifiers, not secrets; API restrictions live on
the Google Cloud side). The service-account JSON (server key) is a SECRET — env only.
