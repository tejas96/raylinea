import type { PackLabel } from '../format/languages';
import { passesCheck } from './check-digits';
import type { OfficialNumber } from './pack';

export type NumberCheck =
  /** With a doubt it has the right shape, and may be right all the same. Ask, and take the answer. */
  | { readonly ok: true; readonly value: string; readonly doubt: 'unusual' | 'wrongCheck' | null }
  | {
      readonly ok: false;
      readonly reason: 'malformed' | 'wrongCheck';
      readonly format: PackLabel;
      /** How many characters were typed, where the number has always as many as `signs`, and these are not. */
      readonly typedSigns: number | null;
    };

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
    const count = [...plain].length;
    const isCount = spec.signs !== null && count !== spec.signs;
    return {
      ok: false,
      reason: 'malformed',
      format: spec.format,
      typedSigns: isCount ? count : null,
    };
  }
  const failsCheck = !passesCheck(spec.check, plain);
  if (failsCheck && !spec.mayFailCheck) {
    return { ok: false, reason: 'wrongCheck', format: spec.format, typedSigns: null };
  }
  const isUnusual = spec.usual !== null && !new RegExp(spec.usual).test(plain);
  const unusual = isUnusual ? 'unusual' : null;
  return {
    ok: true,
    value: storedOf(spec, typed, plain),
    doubt: failsCheck ? 'wrongCheck' : unusual,
  };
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
