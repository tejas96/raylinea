import type { PackLabel } from '../format/languages';

/**
 * The messages the PLATFORM sends to a phone on its own rail: the sign-in
 * code and the team invite. A closed set, because each is a template a market REGISTERS with its
 * sender platform before the carrier will pass it — so the text is pack data and a
 * change is a pack revision, never catalog copy, which translators edit freely and no
 * carrier has seen. A kind added here demands its text in every market's `templates` before
 * anything compiles. Everything a person reads on a SCREEN stays in `packages/i18n`.
 */
export const PLATFORM_MESSAGE_KINDS = ['sign_in_code', 'team_invite'] as const;
export type PlatformMessageKind = (typeof PLATFORM_MESSAGE_KINDS)[number];

/**
 * What a market demands be registered before messaging traffic flows. Registration is a
 * third-party approval clock: it gates activation, not scope — the code ships first.
 */
export interface SenderRegistration {
  /** The registration platform — `DLT` in India. A value, never a field name. */
  readonly platform: string;
  /** What must be registered, coarsest first. Unregistered traffic is carrier-blocked. */
  readonly levels: readonly string[];
}

/** `pack.messaging` — what the platform may send to a phone in this market, and in which words. */
export interface MessagingPack {
  /** What must be registered before a send is carried; `null` where the market demands none. */
  readonly senderRegistration: SenderRegistration | null;
  /**
   * One registered template per kind, per language, with `{slot}`s where the facts go. A `Record`,
   * so a kind added to `PLATFORM_MESSAGE_KINDS` demands its text here before anything compiles.
   */
  readonly templates: Readonly<Record<PlatformMessageKind, PackLabel>>;
}

/** India: SMS rides only a DLT-registered entity, header and template. */
export const IN_MESSAGING: MessagingPack = {
  senderRegistration: { platform: 'DLT', levels: ['entity', 'header', 'template'] },
  templates: {
    /** The product name, the code, the never-call line; nothing else, in every language. */
    sign_in_code: {
      en: 'Raylinea: your sign-in code is {code}. We never call to ask for this code.',
      hi: 'Raylinea: आपका साइन-इन कोड {code} है। हम यह कोड पूछने के लिए कभी कॉल नहीं करते।',
      mr: 'Raylinea: तुमचा साइन-इन कोड {code} आहे. हा कोड विचारण्यासाठी आम्ही कधीही कॉल करत नाही.',
    },
    /** Who invited, to which company, and the one link; the product name untranslated. */
    team_invite: {
      en: 'Raylinea: {inviter} invited you to join {company}. Tap to accept: {link}',
      hi: 'Raylinea: {inviter} ने आपको {company} में शामिल होने के लिए आमंत्रित किया है। स्वीकार करने के लिए खोलें: {link}',
      mr: 'Raylinea: {inviter} यांनी तुम्हाला {company} मध्ये सामील होण्यासाठी आमंत्रित केले आहे. स्वीकारण्यासाठी उघडा: {link}',
    },
  },
};
