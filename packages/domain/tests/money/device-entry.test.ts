import { describe, expect, it } from 'vitest';
import * as deviceEntry from '../../src/index';
import type { MinorUnits } from '../../src/money/minor-units';
import * as serverEntry from '../../src/server';
import type { Roof, StudioDocument } from '../../src/studio/document';

/* No device computes a money figure. The index is what every device bundles, so anything on
   it that hands out a function returning a figure — the export itself, a member of an exported
   object, or a function another function returns — is one a screen can call and print. The type
   half reads RETURN TYPES and fails closed past its depth: it cannot see a function that computes a
   figure inside and returns something else, which is why the runtime half below compares every
   function reachable from the index with the server entry's by identity. */

type Deeper<Depth extends unknown[]> = [...Depth, 0];
type TooDeep<Depth extends unknown[]> = Depth['length'] extends 8 ? true : false;
/**
 * The platform's own objects, and primitives — a branded code included — carry no figure of ours;
 * walking their methods only exhausts the depth.
 */
type Platform =
  | string
  | number
  | boolean
  | bigint
  | symbol
  | RegExp
  | Date
  | Promise<unknown>
  | ReadonlyMap<unknown, unknown>
  | ReadonlySet<unknown>;

/** The two types are one and the same: a type that adds a field to another is not it. */
type Same<A, B> =
  (<G>() => G extends A ? 1 : 2) extends <G>() => G extends B ? 1 : 2 ? true : false;
/**
 * The studio's design document, and a roof of it, hold lengths and heights, never money — proven
 * below by the document's own deeper walk (`documentHoldsMoney`), so the walk over every export
 * reads them as proven and does not spend its depth on them. Only exactly them: a roof that gains
 * a money field is walked as any other type.
 */
type IsProven<T> = true extends Same<T, StudioDocument> | Same<T, Roof> ? true : false;

/** Does a value of this type carry a money figure? Past the depth limit it is assumed to. */
type HoldsMoney<
  T,
  Depth extends unknown[] = [],
  Limit extends number = 8,
> = Depth['length'] extends Limit
  ? true
  : T extends MinorUnits
    ? true
    : T extends Platform
      ? false
      : (Limit extends 8 ? IsProven<T> : false) extends true
        ? false
        : T extends (...args: never[]) => unknown
          ? false
          : T extends readonly (infer Item)[]
            ? HoldsMoney<Item, Deeper<Depth>, Limit>
            : T extends object
              ? true extends { [K in keyof T]-?: HoldsMoney<T[K], Deeper<Depth>, Limit> }[keyof T]
                ? true
                : false
              : false;

/** Does a value of this type hand out a function that returns a money figure, at any depth? */
type ComputesMoney<T, Depth extends unknown[] = []> =
  TooDeep<Depth> extends true
    ? true
    : T extends Platform
      ? false
      : IsProven<T> extends true
        ? false
        : T extends (...args: never[]) => infer Result
          ? true extends HoldsMoney<Result>
            ? true
            : ComputesMoney<Result, Deeper<Depth>>
          : T extends readonly (infer Item)[]
            ? ComputesMoney<Item, Deeper<Depth>>
            : T extends object
              ? true extends { [K in keyof T]-?: ComputesMoney<T[K], Deeper<Depth>> }[keyof T]
                ? true
                : false
              : false;

type DeviceEntry = typeof deviceEntry;

type ReturnsMoney = {
  [Name in keyof DeviceEntry]: true extends ComputesMoney<DeviceEntry[Name]> ? Name : never;
}[keyof DeviceEntry];

/** Every function reachable from a value by its own properties, cycles walked once. */
function functionsWithin(value: unknown, seen = new Set<unknown>()): Set<unknown> {
  if (
    value === null ||
    (typeof value !== 'object' && typeof value !== 'function') ||
    seen.has(value)
  ) {
    return seen;
  }
  seen.add(value);
  for (const member of Object.values(value)) functionsWithin(member, seen);
  return seen;
}

/** Returns a figure and computes none. Each name says why; a name without a reason is not reviewed. */
type ReviewedComputesNothing =
  /* mints the brand over a value the wire or a pack already holds */
  | 'minorUnits'
  /* reads the wire's decimal text as the minor units it already holds, refusing a fraction, never rounding */
  | 'minorUnitsOfDecimal'
  /* read a figure out of a pack as written */
  | 'tierRow'
  | 'listedPrice'
  /* the public price list: the book's figures as written, the draft ones withheld */
  | 'publicPricing'
  | 'mandateType'
  | 'activeStatutoryExtras'
  /* return a whole pack as written */
  | 'marketOfPhone'
  | 'packOnTenantTime'
  | 'taxPackOf'
  | 'subsidyPackOf'
  | 'phoneReach'
  | 'parseStoredPack'
  | 'readStoredPack'
  /* the schemas those two parse with: a pack out, as written */
  | 'PACK_SCHEMAS'
  /* picks the setting in force per key; its shape outruns the depth the check walks, and it holds no figure */
  | 'resolveEffectiveSettings'
  /* groups the notification records it is handed and returns them; generic over the record, it holds no figure */
  | 'centreView'
  /* parses a spec envelope and computes nothing: a zod schema outruns the type walk's depth */
  | 'catalogSpecSchema'
  /* decodes a file's bytes; a `Uint8Array` outruns the depth the check walks, and it holds no figure */
  | 'bytesOfBase64'
  /* the Proposal template page's draft and its writes: rich-text terms outrun the depth the check walks, and they hold no figure */
  | 'templateDraftOf'
  | 'templateEdit'
  | 'templateWritesOf'
  /* Proposal defaults' sample deal: every amount in it is authored as it stands and labelled, none worked out — the payment plan prints no part amounts for that reason */
  | 'templateSampleSnapshot'
  /* Global Search's groups, as drawn from the answer it is handed: its rows outrun the depth the check walks, and they hold no figure */
  | 'searchViewOf'
  /* the Projects board, as drawn from the cards it is handed: its groups of rows outrun the depth the check walks, and they hold no figure (block 4 ships no money) */
  | 'projectBoardViewOf'
  /* label a figure they are handed */
  | 'qualifyMoney'
  | 'qualifyMinorUnits'
  | 'compactQualified'
  | 'statedAssumptions'
  /* splits a proposal's terms into the sheets they print on: words in, words out, no figure */
  | 'termsPagesOf'
  /* the studio's roof step: its design document outruns the depth the check walks, and holds lengths, never money */
  | 'roofStepAfter'
  /* the roof step's first state: a line's end in hand carries a mover that hands back the design document, which outruns the depth the check walks, and holds lengths, never money */
  | 'ROOF_STEP_START'
  /* a moved pin's drawings (`site-moved.ts`): the design documents outrun the depth the check walks, and hold lengths, never money */
  | 'drawingsAfterPinMove'
  /* the DXF reader: a plan's blocks and shapes outrun the depth the check walks, and hold its lines' lengths, never money */
  | 'dxfDrawingOf'
  | 'dxfDrawingOfFile';

/** `true` only when the set is empty; otherwise the type NAMES what is in it, so the error does. */
type NoneOf<Names> = [Names] extends [never] ? true : { unreviewed: Names };

/** The design document, walked to its bottom on its own: a roof's faces lie twelve deep. */
type DocumentHoldsMoney = HoldsMoney<StudioDocument, [], 12>;

describe('the device entry — what every screen bundles', () => {
  it('the design document holds no money figure, at any depth', () => {
    const documentHoldsMoney: DocumentHoldsMoney = false;
    expect(documentHoldsMoney).toBe(false);
  });

  it('exports no function that returns a money figure it computed', () => {
    const noneUnreviewed: NoneOf<Exclude<ReturnsMoney, ReviewedComputesNothing>> = true;
    expect(noneUnreviewed).toBe(true);
  });

  it('reaches no function of the server entry, under any name or inside any export', () => {
    const reachable = functionsWithin(deviceEntry);
    const onBoth = Object.entries(serverEntry).filter(([, computation]) =>
      reachable.has(computation),
    );
    expect(onBoth.map(([name]) => name)).toEqual([]);
  });
});
