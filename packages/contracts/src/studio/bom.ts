import {
  BOM_BAR_KG_MAX,
  BOM_CHANGES_MAX,
  BOM_HOLDS_MAX,
  BOM_KEY_MAX,
  BOM_MAKE_MAX,
  BOM_NAME_MAX,
  BOM_ORDER_MAX,
  BOM_OWN_MAX,
  BOM_TEXT_MAX,
  BOM_UNIT_MAX,
  type BomChange,
  type BomHand,
  type BomOwn,
  type BomSeen,
  CABLE_METALS,
  WIRING_CABLE_MAX_MM2,
} from '@raylinea/domain';
import { z } from 'zod';
import { uuidSchema } from '../common';
import { listed } from './panels';
import { storedName } from './roof';
import { type KeysNamed, steelSizeSchema } from './steel-shared';

/**
 * What a person changed of a design's BOM, on the wire (domain's `BomHand`). Every reader takes it one
 * release before any studio writes it (`CLAUDE.md` §8, expand then contract).
 *
 * A key this release does not know is KEPT and sent back (`.passthrough()`), and a part, a group or a unit is
 * an open name: a later release may count one that this one does not know. A change whose line is gone is no
 * fault: a refusal would stop the studio's saves for good, and the BOM asks the person about it.
 */

const word = (max: number) => z.string().min(1).max(max);
const wordsShape = {
  name: word(BOM_NAME_MAX).optional(),
  spec: word(BOM_TEXT_MAX).optional(),
  make: word(BOM_MAKE_MAX).optional(),
  note: word(BOM_TEXT_MAX).optional(),
  off: z.literal(true).optional(),
};
const amount = z.number().min(0).max(BOM_ORDER_MAX);
const whole = z.number().int();

/** What a line is called, as it is stored: a kind of name a later release adds is kept (domain's `BomName`). */
export const bomLineNameSchema = z.union([
  z.object({ of: z.literal('model'), name: word(BOM_KEY_MAX) }).passthrough(),
  z
    .object({
      of: storedName,
      part: storedName,
      size: word(BOM_NAME_MAX).optional(),
      cores: z.union([z.literal(2), z.literal(4)]).optional(),
    })
    .passthrough(),
]);

const seenShape = {
  group: storedName,
  part: word(BOM_KEY_MAX),
  name: bomLineNameSchema,
  unit: storedName,
  order: amount.int(),
  only: z.literal(true).optional(),
};

const changeShape = {
  key: word(BOM_KEY_MAX),
  seen: z.object(seenShape).passthrough(),
  extra: whole.min(-BOM_ORDER_MAX).max(BOM_ORDER_MAX).optional(),
  wastage: z
    .object({ n: whole.min(0).max(BOM_ORDER_MAX), of: whole.min(1).max(BOM_ORDER_MAX) })
    .passthrough()
    .optional(),
  size: z
    .union([
      z
        .object({
          mm2: z.number().positive().max(WIRING_CABLE_MAX_MM2),
          metal: z.enum(CABLE_METALS),
        })
        .passthrough(),
      z.object({ section: steelSizeSchema }).passthrough(),
    ])
    .optional(),
  metal: z.literal('aluminium').optional(),
  kgEach: z.number().positive().max(BOM_BAR_KG_MAX).optional(),
  unit: z
    .object({ name: word(BOM_UNIT_MAX), holds: z.number().positive().max(BOM_HOLDS_MAX) })
    .passthrough()
    .optional(),
  group: storedName.optional(),
  ...wordsShape,
};

const ownShape = {
  id: uuidSchema,
  group: storedName,
  option: storedName.optional(),
  named: bomLineNameSchema.optional(),
  part: word(BOM_KEY_MAX).optional(),
  order: amount,
  unit: word(BOM_UNIT_MAX),
  told: z.literal(true).optional(),
  ...wordsShape,
};

/** An item of a person's own, or one the company gives every new design, whose id is the company's row. */
export const bomOwnSchema = z.object(ownShape).passthrough();
/**
 * The same as it is given to every new design, before it has an id: only what this release names is kept.
 * Whether a customer reads of it is each design's own.
 */
export const bomOwnItemSchema = bomOwnSchema.omit({ id: true, told: true }).strip();

const handShape = {
  changes: z
    .array(z.object(changeShape).passthrough())
    .max(BOM_CHANGES_MAX)
    .refine((changes) => new Set(changes.map(({ key }) => key)).size === changes.length, {
      message: 'A line of the BOM has one change.',
    })
    .optional(),
  own: listed(bomOwnSchema, BOM_OWN_MAX).optional(),
};

/** Typed as domain's own shape, so every place the document travels names it, never spells it out. */
export const bomHandSchema: z.ZodType<BomHand, z.ZodTypeDef, unknown> = z
  .object(handShape)
  .passthrough();

/* A key a domain type gains and its schema does not name would travel unchecked: it fails here. */
const EVERY_BOM_KEY_NAMED: [
  KeysNamed<BomHand, typeof handShape>,
  KeysNamed<BomChange, typeof changeShape>,
  KeysNamed<BomSeen, typeof seenShape>,
  KeysNamed<BomOwn, typeof ownShape>,
] = [true, true, true, true];
void EVERY_BOM_KEY_NAMED;
