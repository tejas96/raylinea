import { type UiLanguage, uiLanguageOrSource } from '@raylinea/domain';
import { sessionOf } from '@raylinea/server/auth/session-context';
import type { Request } from 'express';

/** The language the request's person reads in — the words of any platform default it is shown. */
export const readerOf = (req: Request): UiLanguage =>
  uiLanguageOrSource(sessionOf(req).actor.interfaceLanguage);
