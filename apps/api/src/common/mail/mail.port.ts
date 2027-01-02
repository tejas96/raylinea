import type { Translator } from '@raylinea/i18n';

/** A short mail: what it says, and the one link it is about. */
export interface Mail {
  readonly to: string;
  readonly subject: string;
  readonly lines: readonly string[];
  readonly link: { readonly label: string; readonly url: string };
  /** The language it is written in, and how it reads. */
  readonly written: Pick<Translator, 'language' | 'dir'>;
}

/** The way out for mail. Absent when the installation has no mail service: `isSet` then says so. */
export interface Mailer {
  readonly isSet: boolean;
  /** Whether it went out. It never throws: who asked for it always has another way to go on. */
  send(mail: Mail): Promise<boolean>;
}

/** A `symbol` on purpose: a string DI token collides silently across modules. */
export const MAILER = Symbol('MAILER');
