import { z } from 'zod';

/**
 * Shared env FRAGMENTS — so a variable two services share is described ONCE while each
 * service still declares exactly what it needs.
 *
 * This file never reads an environment source; it only describes shapes. Composition lives
 * in the sibling per-target schemas, validation in ../parse.ts, and the single actual read
 * in ../server.ts. Here and not in packages/contracts: contracts is the WIRE
 * format, and deployment configuration is not part of the API surface.
 */

/** Runtime role: member of app_user, subject to RLS. Required by anything touching Postgres. */
export const databaseUrlSchema = z.string().url().startsWith('postgres');

/** DDL/owner role. Optional at runtime — falls back to DATABASE_URL where an app allows it. */
export const adminDatabaseUrlSchema = databaseUrlSchema.optional();

/**
 * The TCP/RESP endpoint, never the Upstash REST URL.
 *
 * Redis is NOT the orchestrator any more — that moved to Temporal, which has its own
 * PostgreSQL and never touches this. Redis stays for rate limiting and SSE fan-out,
 * and for the superseded BullMQ scaffold until Track 7 cuts over.
 * Removing BullMQ therefore does not remove this variable.
 *
 * Temporal's own connection variables (address, namespace, mTLS paths, token source) land in
 * Track 7 WITH their first consumer — a validated variable nothing reads is a required
 * setting nobody can explain.
 */
export const redisUrlSchema = z.string().url().startsWith('redis');

/**
 * Secrets get a length floor and NEVER a default — a dev fallback silently ships a
 * predictable signing key to production. Absent value ⇒ the app refuses to boot.
 */
export const secretSchema = z.string().min(32);

/**
 * A Google service account, base64 of the JSON the console downloads. Validated HERE rather than
 * at the first send: a truncated paste is a boot failure with the key named, not a push that
 * silently never leaves. Absent is legitimate — the development adapter binds instead and writes
 * what it would have sent to the log, exactly as the message rail does.
 */
export const serviceAccountJsonBase64Schema = z.string().superRefine((value, ctx) => {
  let account: unknown;
  try {
    account = JSON.parse(Buffer.from(value, 'base64').toString('utf8'));
  } catch {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'not base64 of a JSON document' });
    return;
  }
  const { type, project_id, client_email, private_key } = (account ?? {}) as Record<
    string,
    unknown
  >;
  if (type !== 'service_account' || !project_id || !client_email || !private_key) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message:
        'decodes, but is not a service account with project_id, client_email and private_key',
    });
  }
});

/** Browser origin allowed by CORS and by the auth layer's trusted-origin list. */
export const originSchema = z.string().url();

/**
 * How many connections ONE process may hold. Times the machine count, this is the production
 * ceiling against Postgres's own `max_connections` — a number an operator must be able to move
 * without a deploy, which is the whole reason it is here and not in the provider that opens the
 * pool. The defaults are what that provider held.
 */
export const poolMaxSchema = z.coerce.number().int().min(1).max(100).default(10);
export const adminPoolMaxSchema = z.coerce.number().int().min(1).max(100).default(5);

/** Non-secret convenience values may default IN THE SCHEMA — never via `??` at a call site. */
export const portSchema = z.coerce.number().int().min(1).max(65535).default(8080);

/**
 * The port apps/api binds when nothing says otherwise. A FRAGMENT rather than a literal in each
 * schema: the api's own default, the web's dev origin and the phone's two platform fallbacks are
 * one fact, and four copies are four places a moved port is half-moved. `CLAUDE.md` §5 fixes the
 * number itself — ports are dedicated and never reassigned.
 */
export const API_PORT_DEFAULT = 8084;

/** The separate studio's server, as its own server and its pages both read it. */
export const STUDIO_API_PORT_DEFAULT = 8085;

/**
 * The port apps/web serves on when nothing says otherwise: the api's default web origin and the
 * phone's two platform fallbacks for the pages it shows in a web view are one fact.
 */
export const WEB_PORT_DEFAULT = 3002;

/** Node's conventional lifecycle switch. */
export const nodeEnvSchema = z.enum(['development', 'test', 'production']).default('development');

/**
 * Temporal. Shared by apps/api (which STARTS workflows) and the worker apps (which
 * EXECUTE them) — one description for all, which is what this file is for.
 *
 * The certificate paths are FILES, not inline PEM. A private key in an environment variable
 * is readable by every child process, appears in a remote shell's output and in any crash
 * dump that snapshots the environment; a file has permissions.
 */
export const temporalAddressSchema = z.string().min(3);
export const temporalNamespaceSchema = z.string().min(1);
/** The namespace of Raylinea itself. */
const PRODUCT_NAMESPACE = 'raylinea';
/**
 * The studio's own namespace. The names of its queues are the product's too, so in the product's
 * namespace its worker would take the product's jobs, and say nothing.
 */
export const studioTemporalNamespaceSchema = temporalNamespaceSchema.refine(
  (namespace) => namespace !== PRODUCT_NAMESPACE,
  `is the product's own ('${PRODUCT_NAMESPACE}'): the studio needs another`,
);
/** A path that must exist at boot; the caller asserts readability, the schema asserts shape. */
export const filePathSchema = z.string().min(1);

/** E.164, as the front door stores it: a plus, then seven to fifteen digits, no leading zero. */
export const developmentPhoneSchema = z.string().regex(/^\+[1-9]\d{6,14}$/);
/** A comma list of those numbers, each trimmed; an empty item fails the E.164 pattern. */
export const developmentPhonesSchema = z
  .string()
  .transform((list) => list.split(',').map((phone) => phone.trim()))
  .pipe(z.array(developmentPhoneSchema));
/** One Google OAuth client id. Public: it ships in every app bundle that signs in with it. */
export const googleClientIdSchema = z.string().regex(/^[\w-]+\.apps\.googleusercontent\.com$/);
/** A comma list of Google OAuth client ids, each trimmed; the ids a Google ID token may be issued for. */
export const googleClientIdsSchema = z
  .string()
  .transform((list) => list.split(',').map((id) => id.trim()))
  .pipe(z.array(googleClientIdSchema).min(1));
/** The six digits of a sign-in code, leading zeros included. */
export const developmentCodeSchema = z.string().regex(/^\d{6}$/);
