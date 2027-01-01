import type { PackLabel } from '../format/languages';
import { passesCheck } from './check-digits';
import type { OfficialNumber } from './pack';

export type NumberCheck =
  /** `isUnusual`: of the right shape, but none like it was given out so far. Ask, and take the answer. */
  | { readonly ok: true; readonly value: string; readonly isUnusual: boolean }
  | { readonly ok: false; readonly reason: 'malformed' | 'wrongCheck'; readonly format: PackLabel };

function plainOf(typed: string, ignores: string): string {
  const signs = [...typed.normalize('NFKC').toUpperCase()];
  return signs.filter((sign) => sign.trim() !== '' && !ignores.includes(sign)).join('');
}

/** `123456789` in the shape `##-#######` is `12-3456789`. */
function shapedBy(shape: string, plain: string): string {
  const signs = [...plain];
  return shape.replace(/#/g, () => signs.shift() ?? '');
}

function storedOf(spec: OfficialNumber, typed: string, plain: string): string {
  if (spec.keepsMarks) return typed.trim();
  return spec.shape === null ? plain : shapedBy(spec.shape, plain);
}

/** What a person typed as it is stored, or why it cannot be this number. */
export function checkOfficialNumber(spec: OfficialNumber, typed: string): NumberCheck {
  const plain = plainOf(typed, spec.ignores);
  if (!new RegExp(spec.pattern).test(plain)) {
    return { ok: false, reason: 'malformed', format: spec.format };
  }
  if (!passesCheck(spec.check, plain)) {
    return { ok: false, reason: 'wrongCheck', format: spec.format };
  }
  const isUnusual = spec.usual !== null && !new RegExp(spec.usual).test(plain);
  return { ok: true, value: storedOf(spec, typed, plain), isUnusual };
}

const LAST_SHOWN = 4;

/** The last four signs, for everybody who may not see the whole. */
export function hiddenNumber(value: string): string {
  return `••••${value.slice(-LAST_SHOWN)}`;
}

/** Whether this value is one person's own number, as the PAN of a firm of one is. */
export function isSecretNumber(spec: OfficialNumber, value: string): boolean {
  return spec.secretWhen !== null && new RegExp(spec.secretWhen).test(value);
}
