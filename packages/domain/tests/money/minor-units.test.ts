import { describe, expect, it } from 'vitest';
import {
  AMOUNT_WHOLE_DIGITS_MAX,
  amountFitsWire,
  amountForQuantity,
  minorUnits,
  minorUnitsOfDecimal,
  minorUnitsToDecimal,
  sumMinorUnits,
  wholeMajorUnits,
} from '../../src/money/minor-units';

describe('minorUnits — a whole number of the currency minor unit', () => {
  it.each([[0], [1], [-1], [Number.MAX_SAFE_INTEGER]])('accepts %d', (amount) => {
    expect(minorUnits(amount)).toBe(amount);
  });

  it.each([
    [0.5],
    [-0.01],
    [Number.NaN],
    [Number.POSITIVE_INFINITY],
    [Number.MAX_SAFE_INTEGER + 1],
  ])('refuses %o — a fraction of a paisa or an unsafe integer is an authoring error', (amount) => {
    expect(() => minorUnits(amount)).toThrow(RangeError);
  });
});

describe('sumMinorUnits — a total is the sum of its parts', () => {
  it.each([
    [[], 0],
    [[5], 5],
    [[1, 2, 3], 6],
    [[10, -4], 6],
  ])('%j sums to %d', (amounts, expected) => {
    expect(sumMinorUnits(amounts.map(minorUnits))).toBe(expected);
  });

  it('refuses a total past the safe range rather than losing a paisa', () => {
    const parts = [minorUnits(Number.MAX_SAFE_INTEGER), minorUnits(1)];
    expect(() => sumMinorUnits(parts)).toThrow(RangeError);
  });
});

describe('amountForQuantity — a quantity at a per-unit amount, rounded once', () => {
  it.each([
    [100, 0, 0],
    [100, 1, 100],
    [100, 2.5, 250],
    [-100, 2.5, -250],
    [3_000_000, 0.5, 1_500_000],
  ])('%d per unit × %d units is %d', (perUnit, quantity, expected) => {
    expect(amountForQuantity(minorUnits(perUnit), quantity)).toBe(expected);
  });

  it.each([
    [1, 0.5, 1],
    [1, 1.5, 2],
    [1, 2.5, 3],
    [-1, 0.5, -1],
  ])('%d × %d rounds half AWAY from zero to %d', (perUnit, quantity, expected) => {
    expect(amountForQuantity(minorUnits(perUnit), quantity)).toBe(expected);
  });

  it('rounds the float away rather than carrying it into the sum above', () => {
    expect(amountForQuantity(minorUnits(3_000_000), 2.7)).toBe(8_100_000);
  });

  it.each([[-1], [Number.NaN], [Number.POSITIVE_INFINITY]])(
    'refuses a quantity of %o',
    (quantity) => {
      expect(() => amountForQuantity(minorUnits(100), quantity)).toThrow(RangeError);
    },
  );
});

describe('minorUnitsOfDecimal — the wire and the column as whole minor units', () => {
  it.each([
    ['1234.50', 2, 123450],
    ['1234.500', 2, 123450],
    ['1234', 2, 123400],
    ['1234.5', 2, 123450],
    ['-5.25', 2, -525],
    ['0', 2, 0],
    ['0.05', 2, 5],
    ['12.0', 0, 12],
    ['7', 3, 7000],
    ['-0.00', 2, 0],
  ])('%s at %d digits is %d', (text, digits, expected) => {
    expect(minorUnitsOfDecimal(text, digits)).toBe(expected);
  });

  it('a signed zero is the one zero, never -0', () => {
    expect(Object.is(minorUnitsOfDecimal('-0.00', 2), 0)).toBe(true);
  });

  it.each([
    ['1234.505', 2],
    ['0.001', 2],
    ['12.5', 0],
    ['abc', 2],
    ['', 2],
    ['1,234.50', 2],
    ['1e3', 2],
    ['99999999999999999', 2],
  ])(
    'refuses %s at %d digits — a fraction of a minor unit, a non-number or an unsafe total',
    (text, digits) => {
      expect(() => minorUnitsOfDecimal(text, digits)).toThrow(RangeError);
    },
  );
});

describe('minorUnitsToDecimal — whole minor units as the wire text', () => {
  it.each([
    [123450, 2, '1234.50'],
    [-525, 2, '-5.25'],
    [0, 2, '0.00'],
    [5, 2, '0.05'],
    [12, 0, '12'],
    [7000, 3, '7.000'],
  ])('%d at %d digits reads %s', (amount, digits, expected) => {
    expect(minorUnitsToDecimal(minorUnits(amount), digits)).toBe(expected);
  });

  it('reads back what it wrote, for every sign and scale', () => {
    for (const [text, digits] of [
      ['1234.50', 2],
      ['-0.01', 2],
      ['0.000', 3],
    ] as const) {
      expect(minorUnitsToDecimal(minorUnitsOfDecimal(text, digits), digits)).toBe(text);
    }
  });
});

describe('wholeMajorUnits — an estimate to the whole major unit of its currency', () => {
  it.each([
    ['two digits: half a rupee rounds up', 1_234_550, 2, 1_234_600],
    ['two digits: a paisa under half rounds down', 1_234_549, 2, 1_234_500],
    ['two digits: a whole rupee stays', 1_234_500, 2, 1_234_500],
    ['two digits: under half a rupee is nothing', 49, 2, 0],
    ['two digits: a negative half rounds away from zero', -150, 2, -200],
    ['three digits: a thousandth of the unit', 1_499, 3, 1_000],
    ['no minor unit: the amount is already whole', 1_234, 0, 1_234],
    ['a fraction of a minor unit, as a share of a year', 299_999.5, 2, 300_000],
    ['zero', 0, 2, 0],
  ])('%s', (_, amount, digits, whole) => {
    expect(wholeMajorUnits(amount, digits)).toBe(whole);
  });
});

describe('amountFitsWire — a typed figure the wire can carry', () => {
  const ceiling = 10 ** AMOUNT_WHOLE_DIGITS_MAX;

  it.each([
    ['zero', 0, true],
    ['the largest figure with the whole digits the wire carries', ceiling - 0.01, true],
    ['the same figure as a credit', -(ceiling - 0.01), true],
    ['one digit past the wire', ceiling, false],
    ['one digit past the wire, as a credit', -ceiling, false],
  ])('%s', (_, figure, fits) => {
    expect(amountFitsWire(figure)).toBe(fits);
  });
});
