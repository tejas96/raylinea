import { language } from '../../../i18n/catalog';
import english from '../../../i18n/messages/en.json';

type Messages = typeof english.messages.Hero;
type Group = keyof Messages;
export type HeroWords = Messages;

/** The scene fills these in while it runs, so they pass through as they are. */
const open = {
  count: '{count}',
  size: '{size}',
  percent: '{percent}',
  height: '{height}',
};

export function heroWords(locale: string): HeroWords {
  const { translate } = language(locale, 'Home');
  const group = <Name extends Exclude<Group, 'line'>>(name: Name) =>
    Object.fromEntries(
      Object.keys(english.messages.Hero[name]).map((key) => [
        key,
        translate(`Hero.${name}.${key}` as 'Hero.line', open),
      ]),
    ) as Messages[Name];
  return {
    titles: group('titles'),
    line: translate('Hero.line'),
    header: group('header'),
    pages: group('pages'),
    scenes: group('scenes'),
    house: group('house'),
    campus: group('campus'),
  };
}
