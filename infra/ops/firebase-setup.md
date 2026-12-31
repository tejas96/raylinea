# Firebase — project state & remaining wiring

| Item | Value |
|---|---|
| Projects | `raylinea-dev` (local and QA) · `raylinea-prod` |
| Android app | `com.raylinea.app` |
| iOS app | `com.raylinea.app` |
| App files | the phone app was removed and will be built again; its `raylinea-dev` files are in git history, the production files in the owner's private `.ops/firebase/prod/` |

`com.raylinea.app` is the store identity on both platforms — never change it after publishing.
The sign-in that will use Firebase is planned in
[auth-and-infra-plan.md](./auth-and-infra-plan.md).

## Remaining (external clocks — none block development)

1. **iOS remote push**: upload the **APNs Auth Key** (.p8) to Firebase → Cloud Messaging
   → Apple app config. Requires the **Apple Developer account** (paperwork). Until then:
   Notifee local notifications work everywhere; FCM delivery works on **Android** today.
2. **Server-side sends in production**: the service-account key goes into
   `FCM_SERVICE_ACCOUNT_JSON_BASE64` in the host's secret store.
3. **Crashlytics SDK** (`@react-native-firebase/crashlytics`) — add with the first real
   release build.

## Google sign-in clients

The OAuth clients live in the Google Auth Platform of each Google Cloud project. Where each id is set:

| Client | Used by | Set in |
|---|---|---|
| Web | the web door (Google's sign-in page, redirect `/login/google`) and the Android app's token audience | the web app's `.env.local` `NEXT_PUBLIC_GOOGLE_WEB_CLIENT_ID` |
| iOS | the iOS app's sheet and token audience | the next phone app |
| Android debug | Google's check of the Android package and debug signing key; never in a token | the Google Cloud console only |

The api accepts a token only when its audience is in `GOOGLE_CLIENT_IDS` — the web and iOS ids
of that environment.

## Committed vs local

`google-services.json` and `GoogleService-Info.plist` of `raylinea-dev` may be **committed**
(standard practice — they are client identifiers, not secrets; API restrictions live on
the Google Cloud side). The service-account JSON (server key) is a SECRET — env only.
