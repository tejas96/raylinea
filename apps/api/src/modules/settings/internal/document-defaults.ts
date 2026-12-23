import type { DocumentDefaults, UiLanguage } from '@raylinea/domain';
import { createTranslator, documentDefaults } from '@raylinea/i18n';

/** The platform's document defaults in one reader's words: catalog copy, translated here. */
export async function documentDefaultsIn(reader: UiLanguage): Promise<DocumentDefaults> {
  return documentDefaults((await createTranslator(reader)).t);
}
