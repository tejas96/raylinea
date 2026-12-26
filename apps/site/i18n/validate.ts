import { type MessageFormatElement, parse, TYPE } from '@formatjs/icu-messageformat-parser';
import type english from './messages/en.json';

export type Messages = typeof english.messages;

type Choice = Extract<MessageFormatElement, { type: TYPE.select | TYPE.plural }>;

function visitOptions(element: Choice, locale: string, names: Set<string>) {
  const categories =
    element.type === TYPE.plural
      ? new Intl.PluralRules(locale, { type: element.pluralType }).resolvedOptions()
          .pluralCategories
      : undefined;
  for (const [option, branch] of Object.entries(element.options)) {
    if (categories && !/^=\d+$/.test(option) && !categories.some((key) => key === option)) {
      throw new Error(`Invalid plural category ${option}`);
    }
    if (!categories) names.add(`${element.value}=${option}`);
    collect(branch.value, locale, names);
  }
}

function collect(elements: MessageFormatElement[], locale: string, names: Set<string>) {
  for (const element of elements) {
    if (element.type === TYPE.literal || element.type === TYPE.pound) continue;
    const kind = element.type === TYPE.plural ? element.pluralType : element.type;
    names.add(`${kind}:${element.value}`);
    if (element.type === TYPE.tag) collect(element.children, locale, names);
    if (element.type === TYPE.select || element.type === TYPE.plural)
      visitOptions(element, locale, names);
  }
}

/** The items of a list inside a text: the marks that part its names, words and numbers. */
function listShape(text: string) {
  if (!/[\n|]/.test(text)) return '';
  return text
    .split('\n')
    .map((line) => `${line.includes(': ') ? ':' : ''}${'|'.repeat(line.split('|').length - 1)}`)
    .join('\n');
}

function signature(text: string, locale: string) {
  const names = new Set<string>();
  collect(parse(text, { requiresOtherClause: true }), locale, names);
  return JSON.stringify([...names].sort()) + listShape(text);
}

export function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function validateMessages(value: unknown, source: unknown, locale: string, path: string) {
  if (typeof source === 'string') {
    if (typeof value !== 'string' || !value.trim()) throw new Error(`${path} is missing or blank`);
    try {
      if (signature(value, locale) !== signature(source, 'en'))
        throw new Error('ICU arguments, tags or list items differ');
    } catch (error) {
      throw new Error(`${path}: ${String(error)}`);
    }
    return;
  }
  if (!object(value) || !object(source)) throw new Error(`${path} must be a message group`);
  for (const key of Object.keys(value)) {
    if (!Object.hasOwn(source, key)) throw new Error(`${path}.${key} is unknown`);
  }
  for (const [key, child] of Object.entries(source)) {
    validateMessages(value[key], child, locale, `${path}.${key}`);
  }
}
