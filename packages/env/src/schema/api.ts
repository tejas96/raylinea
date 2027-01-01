import { z } from 'zod';
import {
  API_PORT_DEFAULT,
  developmentCodeSchema,
  developmentPhonesSchema,
  googleClientIdsSchema,
  portSchema,
  secretSchema,
  serviceAccountJsonBase64Schema,
} from './fragments';
import { refuseHalfStore, serverEnvObject } from './server';

/**
 * Everything apps/api reads from the environment: what every server reads, and what Raylinea's own
 * sign-in, invites, billing and phone apps add. Adding a var here or there, and to `.env.example`, is
 * the whole job.
 */
const apiEnvObject = serverEnvObject.extend({
  API_PORT: portSchema.default(API_PORT_DEFAULT),

  /**
   * Makes an invite link's secret again from the invitation's id, so the text can leave after the
   * commit without the secret ever being stored or carried. No default. Rotating
   * it voids every live invite link; a fresh invite sends a working one. Never the value of
   * `AUTH_TOKEN_SECRET` (refused below): that rotation must not void invites.
   */
  INVITE_LINK_SECRET: secretSchema,

  /**
   * The FCM credential a push leaves through. Optional on purpose: absent binds the
   * development adapter, which writes the push to the log — so a machine with no Firebase
   * project still runs the whole path, and CI does too.
   */
  FCM_SERVICE_ACCOUNT_JSON_BASE64: serviceAccountJsonBase64Schema.optional(),
  /**
   * The platform's billing gateway: the key pair the api calls it with and the secret
   * its signed messages carry. Named for the capability, never the vendor, so a second market's
   * gateway is these values and an adapter. All three or none: absent binds the development
   * adapter, so a machine and CI with no gateway account still run the whole path; production
   * refuses to boot without them (the billing module owns that refusal).
   */
  BILLING_GATEWAY_KEY_ID: z.string().min(1).optional(),
  BILLING_GATEWAY_KEY_SECRET: z.string().min(1).optional(),
  BILLING_GATEWAY_WEBHOOK_SECRET: z.string().min(1).optional(),
  /**
   * The development numbers whose sign-in code is the one fixed code, so a local sign-in and a QA
   * run never read a log or wait out a cap (the caps and the single use still hold
   * for every other number). Both or neither, and refused outright in production: the boot stops,
   * the door never carries a known code. Each number must be one the market packs resolve.
   */
  DEV_OTP_PHONES: developmentPhonesSchema.optional(),
  DEV_OTP_CODE: developmentCodeSchema.optional(),
  /**
   * The Google OAuth client ids a Google ID token may be issued for: each
   * environment's web id (which the web and Android sign-ins name) and its iOS id. Client ids, not
   * secrets. Optional: unset, POST /auth/sign-in/google refuses every token and nothing else changes.
   */
  GOOGLE_CLIENT_IDS: googleClientIdsSchema.optional(),
  /**
   * The oldest phone build the api still serves, and where each store sells the new one.
   * Unset: no minimum, nothing refused. Raising it is a config change and a restart,
   * never an app release. Its grammar is domain's (`parseClientVersion`), which this package may
   * not import — so `createApp` owns both boot refusals, a minimum it cannot read and a minimum
   * without both store links, in one place with one test.
   */
  MOBILE_MIN_VERSION: z.string().min(1).optional(),
  MOBILE_STORE_URL_IOS: z.string().url().optional(),
  MOBILE_STORE_URL_ANDROID: z.string().url().optional(),
});

export const apiEnvSchema = apiEnvObject.superRefine((env, ctx) => {
  refuseHalfStore(env, ctx);
  const gateway = [
    env.BILLING_GATEWAY_KEY_ID,
    env.BILLING_GATEWAY_KEY_SECRET,
    env.BILLING_GATEWAY_WEBHOOK_SECRET,
  ].filter((v) => v !== undefined).length;
  if (gateway > 0 && gateway < 3) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['BILLING_GATEWAY_KEY_ID'],
      message:
        'The BILLING_GATEWAY_ key id, key secret and webhook secret are set together, or not at all.',
    });
  }
  if (env.INVITE_LINK_SECRET === env.AUTH_TOKEN_SECRET) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['INVITE_LINK_SECRET'],
      message:
        'INVITE_LINK_SECRET is its own value, never AUTH_TOKEN_SECRET: rotating the token secret must not void every invite link.',
    });
  }
  const declared = [env.DEV_OTP_PHONES, env.DEV_OTP_CODE].filter((v) => v !== undefined).length;
  if (declared === 1) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['DEV_OTP_PHONES'],
      message: 'DEV_OTP_PHONES and DEV_OTP_CODE are set together, or not at all.',
    });
  }
  if (declared > 0 && env.NODE_ENV === 'production') {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['DEV_OTP_PHONES'],
      message:
        'A fixed sign-in code never runs in production. Remove DEV_OTP_PHONES and DEV_OTP_CODE.',
    });
  }
});

export type ApiEnv = z.infer<typeof apiEnvSchema>;
