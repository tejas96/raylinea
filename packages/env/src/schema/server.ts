import { z } from 'zod';
import {
  API_PORT_DEFAULT,
  adminDatabaseUrlSchema,
  adminPoolMaxSchema,
  databaseUrlSchema,
  filePathSchema,
  nodeEnvSchema,
  originSchema,
  poolMaxSchema,
  secretSchema,
  temporalAddressSchema,
  temporalNamespaceSchema,
  WEB_PORT_DEFAULT,
} from './fragments';

/**
 * What the code that every server runs reads from the environment (`packages/server`,
 * `packages/studio-server`). What one app alone reads is in that app's own schema, which extends this.
 *
 * NOTE the deliberate absences: no secret carries `.default()`, and no URL is optional-with-
 * empty-string. A missing DATABASE_URL used to coerce to `''` and fail at the first query;
 * now it fails at boot, loudly, with the key named.
 */
export const serverEnvObject = z.object({
  NODE_ENV: nodeEnvSchema,

  DATABASE_URL: databaseUrlSchema,
  DATABASE_ADMIN_URL: adminDatabaseUrlSchema,

  WEB_ORIGIN: originSchema.default(`http://localhost:${WEB_PORT_DEFAULT}`),

  /**
   * Where a browser reaches this api — the same address the web's `NEXT_PUBLIC_API_URL` names. The
   * proposal PDF's renderer may load from the web and from here alone, so the api must
   * be able to say where "here" is. Not a secret, so it defaults for a machine running both locally.
   */
  API_PUBLIC_ORIGIN: originSchema.default(`http://localhost:${API_PORT_DEFAULT}`),

  /**
   * Signs the ten-minute API token. A secret: no default, and an absent value stops
   * the boot. Rotating it signs every live token out within one token life, which is the
   * revocation bound by design. The SMS provider's own variables arrive with its adapter.
   */
  AUTH_TOKEN_SECRET: secretSchema,

  /*
   * Temporal — the API STARTS and SIGNALS workflows; the worker executes them.
   * Same variables, a DIFFERENT certificate and a different token: two identities, so a
   * compromise of one is not a compromise of both. (They currently hold the same Temporal
   * ROLE — the built-in authorizer cannot separate start-workflow from poll-task-queue;
   * `infra/temporal/README.md` §3 records why and what closing it would take.)
   */
  /* The runtime and admin pools. See the fragment for why an operator must be able to move these. */
  DB_POOL_MAX: poolMaxSchema,
  DB_ADMIN_POOL_MAX: adminPoolMaxSchema,

  TEMPORAL_ADDRESS: temporalAddressSchema,
  TEMPORAL_NAMESPACE: temporalNamespaceSchema,
  TEMPORAL_TLS_CA_FILE: filePathSchema,
  TEMPORAL_TLS_CERT_FILE: filePathSchema,
  TEMPORAL_TLS_KEY_FILE: filePathSchema,
  TEMPORAL_AUTH_TOKEN_FILE: filePathSchema,
  TEMPORAL_TLS_SERVER_NAME: z.string().min(1).default('temporal'),

  /**
   * The object store every file's bytes live in, reached through the S3 API that
   * every vendor the suite uses speaks — so a vendor move is these values, never code. All or
   * none: absent in development binds the in-memory store — declares succeed, and no client can
   * reach the link to upload — and production refuses to boot without one (the file module owns that refusal, since `PROVIDER` is domain's vocabulary).
   * The endpoint is the address a CLIENT uploads to, so it must be reachable from a browser.
   */
  OBJECT_STORE_PROVIDER: z.string().min(1).optional(),
  OBJECT_STORE_ENDPOINT: z.string().url().optional(),
  OBJECT_STORE_REGION: z.string().min(1).optional(),
  OBJECT_STORE_BUCKET: z.string().min(1).optional(),
  OBJECT_STORE_ACCESS_KEY_ID: z.string().min(1).optional(),
  OBJECT_STORE_SECRET_ACCESS_KEY: z.string().min(1).optional(),
  /** Bucket in the path (`host/bucket/key`) rather than the host name; RustFS and Oracle need it. */
  OBJECT_STORE_FORCE_PATH_STYLE: z
    .enum(['true', 'false'])
    .default('true')
    .transform((value) => value === 'true'),
  /**
   * The server key for the map service a site's place is found with: address suggestions, a
   * suggested place and the address at a typed point. Held by the api alone — no app carries it.
   * Optional: unset, the place search answers that it is not available, and a person sets the
   * place with typed coordinates. The studio's ground comes from the same key: it makes the Map
   * Tiles session, and the fallback sky picture is fetched on it (Maps Static API); unset, the
   * studio says there is no sky picture.
   */
  GOOGLE_MAPS_API_KEY: z.string().min(1).optional(),
  /**
   * The project's URL signing secret: set, every Static picture address is signed — the server's
   * fallback asks and the browser's wide pictures — which Google's higher daily quota needs and
   * which stops a copied browser key making pictures without our signature. Optional: unset,
   * addresses go unsigned and nothing else changes.
   */
  GOOGLE_MAPS_SIGNING_SECRET: z.string().min(1).optional(),
  /**
   * The BROWSER key's own value — the web's `NEXT_PUBLIC_GOOGLE_MAPS_KEY`, public by construction
   * and locked to this site's addresses in Google's console. The api writes it into the studio's
   * ground addresses (a wide Static picture, signed with the secret above where it is set, and Map
   * Tiles), which the browser loads from Google itself; the server key never leaves the api.
   * Optional: unset, the studio falls back to the sky picture the api fetches on the server key.
   */
  GOOGLE_MAPS_BROWSER_KEY: z.string().min(1).optional(),
  /**
   * The Overpass server OpenStreetMap's building outlines are asked of where Google has no height
   * map. The public server is not for commercial use: production names a paid
   * host, and unset it has none; development unset asks the public one.
   */
  OVERPASS_URL: z.string().url().optional(),
  /**
   * How many proxies stand in front of the api — a load balancer, a CDN. The public link routes'
   * per-address ceiling reads the client's address from the forwarded header those hops add, and
   * only from them: 0 (the default) trusts none, so a forged header from a direct caller is
   * ignored. Behind a proxy left at 0, every customer shares the proxy's one address. The hosting
   * task sets it.
   */
  TRUSTED_PROXY_HOPS: z.coerce.number().int().nonnegative().default(0),

  /* The release's version, set by the deploy; the health endpoint reports it. */
  APP_VERSION: z.string().default('0.0.1'),
});

/** The store's settings are whole or absent: a half-set store fails at boot, not at the first upload. */
export function refuseHalfStore(env: z.infer<typeof serverEnvObject>, ctx: z.RefinementCtx): void {
  const store = [
    env.OBJECT_STORE_PROVIDER,
    env.OBJECT_STORE_ENDPOINT,
    env.OBJECT_STORE_REGION,
    env.OBJECT_STORE_BUCKET,
    env.OBJECT_STORE_ACCESS_KEY_ID,
    env.OBJECT_STORE_SECRET_ACCESS_KEY,
  ].filter((v) => v !== undefined).length;
  if (store > 0 && store < 6) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['OBJECT_STORE_PROVIDER'],
      message:
        'The OBJECT_STORE_ provider, endpoint, region, bucket and both keys are set together, or not at all.',
    });
  }
}

export const serverEnvSchema = serverEnvObject.superRefine(refuseHalfStore);
export type ServerEnv = z.infer<typeof serverEnvSchema>;
