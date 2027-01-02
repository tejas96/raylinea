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
  portSchema,
  temporalAddressSchema,
  temporalNamespaceSchema,
  WEB_PORT_DEFAULT,
} from './fragments';

/**
 * Everything apps/api reads from the environment, in one place. Adding a var here and to
 * `.env.example` is the whole job — there is no second place to update.
 *
 * NOTE the deliberate absences: no secret carries `.default()`, and no URL is optional-with-
 * empty-string. A missing DATABASE_URL fails at boot, loudly, with the key named, never at
 * the first query.
 */
const apiEnvObject = z.object({
  NODE_ENV: nodeEnvSchema,
  API_PORT: portSchema.default(API_PORT_DEFAULT),

  DATABASE_URL: databaseUrlSchema,
  DATABASE_ADMIN_URL: adminDatabaseUrlSchema,

  WEB_ORIGIN: originSchema.default(`http://localhost:${WEB_PORT_DEFAULT}`),

  /*
   * Temporal — the API STARTS and SIGNALS workflows; the worker executes them.
   * Same variables, a DIFFERENT certificate and a different token: two identities, so a
   * compromise of one is not a compromise of both. (They currently hold the same Temporal
   * ROLE: the built-in authorizer cannot separate start-workflow from poll-task-queue.)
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
   * none: absent in development binds a store that holds nothing — declares succeed, and no client can
   * reach the link to upload — and production refuses to boot without one (`objectStoreFor` owns that refusal, since `PROVIDER` is domain's vocabulary).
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
   * The mail service, as one address with its name and password (`smtps://name:password@host:465`), and
   * the address a mail comes from (`Raylinea <hello@example.com>`). Both or none: without them nothing is
   * sent, and the screens show each link to copy instead.
   */
  MAIL_SMTP_URL: z
    .string()
    .regex(/^smtps?:\/\/\S+$/, 'must start with smtp:// or smtps://')
    .optional(),
  MAIL_FROM: z.string().min(3).optional(),

  /**
   * The service that finds an address while somebody types it, one that speaks as Photon does. The public
   * one is for a little use; `off` asks none, and an address is typed.
   */
  GEOCODER_URL: z.union([z.literal('off'), z.string().url()]).default('https://photon.komoot.io'),

  /**
   * Where an only owner writes who cannot sign in: nobody in their company can help them. Without it the
   * page names no address.
   */
  SUPPORT_EMAIL: z.string().email().optional(),

  /**
   * The headers in which the edge in front of the api names the country (`IN`) and the region (`MH`) of an
   * address; each CDN has its own names. Without them the list of devices shows the address alone.
   */
  EDGE_COUNTRY_HEADER: z.string().min(1).toLowerCase().optional(),
  EDGE_REGION_HEADER: z.string().min(1).toLowerCase().optional(),

  /**
   * How many proxies stand in front of the api — a load balancer, a CDN. A request's
   * address (`req.ip`) comes from the forwarded header those hops add, and only from them: 0 (the
   * default) trusts none, so a forged header from a direct caller is ignored. Behind a proxy left at 0, every caller shares the proxy's one address.
   */
  TRUSTED_PROXY_HOPS: z.coerce.number().int().nonnegative().default(0),

  /* The release's version, set by the deploy; the health endpoint reports it. */
  APP_VERSION: z.string().default('0.0.1'),
});

export const apiEnvSchema = apiEnvObject.superRefine((env, ctx) => {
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
  if ((env.MAIL_SMTP_URL === undefined) !== (env.MAIL_FROM === undefined)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['MAIL_SMTP_URL'],
      message: 'MAIL_SMTP_URL and MAIL_FROM are set together, or not at all.',
    });
  }
});

export type ApiEnv = z.infer<typeof apiEnvSchema>;
