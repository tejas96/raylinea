# @raylinea/mobile — bare React Native (iOS + Android), NO Expo anywhere

Never EAS or a web-only dependency.

## Where files go

A module's screen lands in `src/screens/` and replaces its shell placeholder in
`src/navigation/routes/app.ts`.

```
src/screens/<name>/       same shape as web's feature, in RN's location
  <Name>Screen.tsx        composes what its pair's `packages/data` hook assembles
  components/<Part>.tsx   one file per component or coherent group
  hooks/use-<thing>.ts    the platform adapter only — focus, clipboard, navigation
  styles.ts               screen-level layout; component geometry stays with its component
  types.ts                when two files here share a type
src/screens/shared/       phone-only parts two screens share (the door's inset wrappers, the scaffold
                          layout, `use-go-inside.ts` after a join, toasts, Android's back); a part
                          the web also draws is `packages/ui`'s; a leave ask is
                          `packages/data`'s `useLeaveAsk`, fed by `usePreventRemove`
src/navigation/           React Navigation static config
src/auth/ · src/push/ · src/files/   native adapters, one per capability; push isolates
                          Firebase/Notifee, files the system's photo and document pickers, its
                          share sheet and the iPhone's Files sheet
src/react-query-host.tsx  the ONE host-lifecycle adapter (AppState → focus, NetInfo → online)
```

## Rules

- **Push can never crash the app.** Every call in `src/push/` answers "no" rather than throwing;
  `FirebaseApp.configure()` runs in `AppDelegate.swift`, never from JavaScript.
- `App.tsx` builds the runtime (one per mount: `packages/i18n/CLAUDE.md`). A screen takes
  language from `@raylinea/i18n/react` and never calls `i18n.activate`.
- Auth tokens go through `src/auth/keychain-storage.ts` and nowhere else.
- Focus and reconnect are wired once in `src/react-query-host.tsx`; there is no offline
  persistence and no mutation queue.
- **Navigation is React Navigation 7 static config.** Add a screen with ONE entry in
  `src/navigation/routes/app.ts` (signed in), `auth.ts` (signed out) or `open.ts` (a link either
  phase opens, past the boot); its param type (inferred), deep link and gate follow. Screens get
  `route` only and navigate with `useNavigation()`. Routing lives here; navigation chrome is
  `@raylinea/ui`'s, given items as props.
- A paginated list is a `FlatList` fed by its data hook (built on `packages/data`'s
  `usePaginatedList` or `usePagedList`), never inside a `ScrollView`.

## Done means

Android: CI's `android` lane proves it builds; check behaviour by hand on the emulator.

## Traps

- A `stickyHeaderIndices` child whose fill sits on an inner layer, not on the child's own style, is flattened by Fabric, and the list drawn after it covers the held head → keep the held head's fill on the sticky child's own style; to vary it, switch that style (`ShellFrame`'s `stickyHeadHeld`).
- A `ScrollView` sticky child loses its own style: `ScrollViewStickyHeader` moves the child's `style` onto its wrapper and gives the child `flex: 1`, so a `gap` on the held view spaces one child and its parts sit flush → spacing goes on an inner view, as `ShellFrame`'s `stickyHeadParts` does.
- `import()` cannot lazy-load: against the dev server it goes through `__loadBundleAsync` and throws `LoadBundleFromServerError`, while a release build inlines it → a `.native.ts` half with static imports, as `packages/i18n/src/catalog-loader.native.ts` does.
- The root navigator must never be empty: every group is `if`-gated, and per-guard timers can disagree for a frame → keep the ungrouped `Boot` route, and drive the guards from ONE phase value in `src/navigation/phase.tsx`.
- A navigation group keyed by ROLE declares a shared screen twice, because roles are stackable, and a duplicate route name throws → key groups by CAPABILITY.
- react-native-firebase needs `use_modular_headers!` in the Podfile → keep it.
- A library imported by BOTH this app and a workspace package loads twice under Metro (the package's CommonJS build beside the app's ES build), so React contexts and singletons split — `useQueryClient()` throws inside `QueryClientProvider`, and nothing fails a check → import the library only through the workspace package that owns it (`followHostLifecycle` in `@raylinea/data/react`); never add it to this app's dependencies, unless it is a native module autolinking needs here and this app never imports (`react-native-svg`, `react-native-keyboard-controller`), which pnpm resolves to the one copy.
- Android keeps a theme colour React Native resolved once (its colour cache is cleared in one native library's copy only), so after an in-app Light / Dark switch a redrawn view kept its old text colour → the activity restarts on a night-mode change (no `uiMode` in the manifest's `configChanges`), and the navigator keeps its state outside the component (`src/navigation/index.tsx`).
- iOS React Native resolves a view's background against the window's appearance but its border against the ambient trait collection — the phone's — so with the app set to Dark on a Light phone every hairline and card edge drew light, a bright white line → the window keeps the ambient collection on its own (`AppWindow` in `AppDelegate.swift`); check a border with the app's choice and the phone's set apart.
- The first `pod install` after a native dependency with codegen (Reanimated, worklets, the keyboard controller) generates its spec headers after it has mapped the pods' headers, so the build stops on `'rnworklets/rnworklets.h' file not found` → run `pod install` a second time, then build.
- Android's `Share.share` answers `sharedAction` even when the person backs out of the chooser, so a fact recorded on that answer ("Shared by") was recorded for a share that never happened → after a hand-off the screen asks, and records only the person's yes (`useProjectPayments`'s `handedOff`).
- A picture bundled in a workspace package is a 404 in a dev build only (the dev server folds `/assets/../../packages/…` away; a release bundle copies it) → keep `metro.config.js`'s `rewriteRequestUrl`, which asks for it through `unstable_path`; a dev-build 404 on a package picture is that rewrite, never the file.
- The system Ruby cannot build the Gemfile's native gems on this macOS, so `bundle exec pod install` stops on `Could not find json`, and `react-native run-ios` — which runs that same step itself after a dependency change — stops on "Something went wrong while installing CocoaPods" → install pods with Homebrew's `pod` as `LANG=en_US.UTF-8 pod install` (without the UTF-8 locale it fails on Unicode Normalization), then build with `xcodebuild -workspace RaylineaMobile.xcworkspace -scheme RaylineaMobile -configuration Debug -sdk iphonesimulator -destination id=<udid> build` and launch the built `.app`.
- The web view library types its props as `WebViewProps & P` with `P` defaulting to `undefined`, which leaves a `<WebView>` no props at all → write `WebView<object>` (`screens/site-details/components/SitePinTiles.tsx`).
