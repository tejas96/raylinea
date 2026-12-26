import { example, exampleYear } from '../app/_brand/example';
import { largestPlan, lowestPrice, rupees, sizeText } from '../app/_brand/plans';
import type { Page } from '../routing/links';
import { language } from './catalog';
import english from './messages/en.json';
import type { Messages } from './validate';

/** Numbers that every text may name, so each has one owner. `{number}` stays open for the page. */
const known = {
  examplePanels: String(example.panels),
  exampleSize: `${example.kw} kW`,
  exampleBattery: `${example.batteryKwh} kWh`,
  exampleYear,
  planLimit: sizeText(largestPlan),
  planFrom: rupees(lowestPrice),
  number: '{number}',
};

type Values = Record<string, string>;
type Tree = string | { [key: string]: Tree };

/**
 * A whole group of words in one language. A word with an argument stays open when `values` gives the
 * argument its own name back, as in `{ count: '{count}' }`, so the page can fill it in later.
 */
export function words<Group extends keyof Messages>(
  locale: string,
  page: Page,
  group: Group,
  values: Values = {},
): Messages[Group] {
  const { translate } = language(locale, page);
  const read = (tree: Tree, path: string): Tree =>
    typeof tree === 'string'
      ? translate(path as 'Hero.line', { ...known, ...values })
      : Object.fromEntries(
          Object.entries(tree).map(([key, child]) => [key, read(child, `${path}.${key}`)]),
        );
  return read(english.messages[group], group) as Messages[Group];
}
