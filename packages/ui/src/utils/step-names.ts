import type { TranslatedText } from '@raylinea/contracts';
import type { Translate } from '@raylinea/i18n';

/** What − and + are called: by the field they change, or by its value where it has no name. */
export function stepNames(
  t: Translate,
  name: string | undefined,
): { readonly less: TranslatedText; readonly more: TranslatedText } {
  return name === undefined
    ? { less: t('common.decreaseValue'), more: t('common.increaseValue') }
    : { less: t('common.decrease', { name }), more: t('common.increase', { name }) };
}
