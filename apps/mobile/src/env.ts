import { API_PORT_DEFAULT, WEB_PORT_DEFAULT } from '@raylinea/env';
import { loadNativeEnv } from '@raylinea/env/native';
import { Platform } from 'react-native';

/**
 * apps/mobile's view of the environment. A ROOT file beside `i18n.ts`, deliberately not
 * `src/config/env.ts`: apps/mobile/CLAUDE.md fixes `src/` as a closed set of folder
 * categories plus root files, and a new category is a plan-time call. (The literal list is
 * NOT restated here — it drifted once already.)
 *
 * This is the ONLY place the app decides where raw configuration comes from — bare RN has no
 * runtime `process.env`, so `@raylinea/env/native` takes the source as a parameter and does
 * the validating. Swapping in a native config module later changes this object and nothing
 * else.
 *
 * The two HOSTS are not a default that could live in the schema: the Android emulator reaches
 * the host machine at 10.0.2.2 while the iOS simulator uses localhost, so that half is
 * platform-determined rather than deployment-determined. The PORT is not — it is the api's own,
 * read from `@raylinea/env` so a moved port moves here too.
 */
const ENV = loadNativeEnv({
  API_URL: Platform.select({
    android: `http://10.0.2.2:${API_PORT_DEFAULT}`,
    default: `http://localhost:${API_PORT_DEFAULT}`,
  }),
  WEB_URL: Platform.select({
    android: `http://10.0.2.2:${WEB_PORT_DEFAULT}`,
    default: `http://localhost:${WEB_PORT_DEFAULT}`,
  }),
  // The development Google project's clients (`.ops/google-cloud.md`). Public ids, not secrets; the
  // production ones arrive with the native config module that a deployed build needs anyway.
  GOOGLE_WEB_CLIENT_ID: '11787597767-rubqhgskplerebpt0jug75c0akjlanpv.apps.googleusercontent.com',
  GOOGLE_IOS_CLIENT_ID: '11787597767-tt3oeals9qc1b07heabrrd03bv9igsvk.apps.googleusercontent.com',
});

/** Validated origin of apps/api. Never a bare localhost fallback at a call site. */
export const API_URL = ENV.API_URL;
/** The site map page a web view shows under the pin (`SCR-M05-01`), and the one origin that view may load. */
export const WEB_URL = ENV.WEB_URL;
export const SITE_MAP_URL = `${ENV.WEB_URL}/embed/site-map`;
/** Google sign-in's clients (`M01-02`): the id token's audience, and the iOS sheet's client. */
export const GOOGLE_WEB_CLIENT_ID = ENV.GOOGLE_WEB_CLIENT_ID;
export const GOOGLE_IOS_CLIENT_ID = ENV.GOOGLE_IOS_CLIENT_ID;
