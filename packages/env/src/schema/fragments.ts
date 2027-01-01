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
 * Secrets get a length floor and NEVER a default — a dev fallback silently ships a
 * predictable signing key to production. Absent value ⇒ the app refuses to boot.
 */
export const secretSchema = z.string().min(32);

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
 * schema: the api's own default and the web's dev origin are one fact, and two copies are two places
 * a moved port is half-moved. `CLAUDE.md` §5 fixes the number itself — ports are dedicated and never
 * reassigned.
 */
export const API_PORT_DEFAULT = 8084;

/** The port the web app serves on when nothing says otherwise: the api's default web origin reads it. */
export const WEB_PORT_DEFAULT = 3002;

/** Node's conventional lifecycle switch. */
export const nodeEnvSchema = z.enum(['development', 'test', 'production']).default('development');

/**
 * Temporal. Shared by apps/api (which STARTS workflows) and apps/worker (which
 * EXECUTES them) — one description, two consumers, which is what this file is for.
 *
 * The certificate paths are FILES, not inline PEM. A private key in an environment variable
 * is readable by every child process, appears in a remote shell's output and in any crash
 * dump that snapshots the environment; a file has permissions.
 */
export const temporalAddressSchema = z.string().min(3);
export const temporalNamespaceSchema = z.string().min(1);
/** A path that must exist at boot; the caller asserts readability, the schema asserts shape. */
export const filePathSchema = z.string().min(1);

/** E.164, as the front door stores it: a plus, then seven to fifteen digits, no leading zero. */
export const developmentPhoneSchema = z.string().regex(/^\+[1-9]\d{6,14}$/);
/** A comma list of those numbers, each trimmed; an empty item fails the E.164 pattern. */
export const developmentPhonesSchema = z
  .string()
  .transform((list) => list.split(',').map((phone) => phone.trim()))
  .pipe(z.array(developmentPhoneSchema));
/** One Google OAuth client id. Public: it ships in every client that signs in with it. */
export const googleClientIdSchema = z.string().regex(/^[\w-]+\.apps\.googleusercontent\.com$/);
/** A comma list of Google OAuth client ids, each trimmed; the ids a Google ID token may be issued for. */
export const googleClientIdsSchema = z
  .string()
  .transform((list) => list.split(',').map((id) => id.trim()))
  .pipe(z.array(googleClientIdSchema).min(1));
/** The six digits of a sign-in code, leading zeros included. */
export const developmentCodeSchema = z.string().regex(/^\d{6}$/);
