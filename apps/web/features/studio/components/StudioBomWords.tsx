'use client';
import {
  BOM_GROUPS,
  BOM_HOLDS_MAX,
  BOM_MAKE_MAX,
  BOM_NAME_MAX,
  BOM_OWN_UNITS,
  BOM_PACKS,
  BOM_TEXT_MAX,
  BOM_UNIT_MAX,
  type StepInHand,
} from '@raylinea/domain';
import { numberFieldWords, type StudioCanvasWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { Button, Input, NumberField, Select, ShellGlyph } from '@raylinea/ui';
import { useState } from 'react';
import { typedRefused } from '../hooks/use-done-keeps';
import type { BomWords } from './StudioBomLine';
import type { FieldFacts } from './StudioBomOrder';

type CloseLabel = StudioCanvasWords['closeCard'];

const OTHER = 'other';
/** A list of units reads as many of each: "rolls", "boxes". */
const MANY = 2;

/** What an item is counted in: one of ours, or a word a person types. */
export function BomUnitField({
  units,
  unit,
  words,
  closeLabel,
  onPick,
  onType,
  asked,
}: {
  units: readonly string[];
  unit: string;
  words: BomWords;
  closeLabel: CloseLabel;
  onPick: (unit: string) => void;
  /** A form that saves with its own button hears each letter: it starts from none. */
  onType?: (typed: string) => void;
  /** How often that button was pressed with no unit typed. */
  asked?: number;
}) {
  const { card } = words.change;
  const [typing, setTyping] = useState(false);
  const own = typing || !units.includes(unit);
  return (
    <>
      <Select
        label={card.unit}
        placeholder={card.unit}
        closeLabel={closeLabel}
        value={own ? OTHER : unit}
        options={[
          ...units.map((each) => ({ value: each, label: words.unit(each, MANY) })),
          { value: OTHER, label: card.other },
        ]}
        onChange={(picked) => {
          setTyping(picked === OTHER);
          if (picked !== OTHER) onPick(picked);
          else onType?.('');
        }}
      />
      {own && onType !== undefined ? (
        <Input
          label={card.unitTyped}
          value={unit}
          maxLength={BOM_UNIT_MAX}
          {...(asked && unit.trim() === '' ? { error: card.unitTyped, focusRequest: asked } : {})}
          onChange={(typed) => {
            setTyping(true);
            onType(typed);
          }}
        />
      ) : null}
      {own && onType === undefined ? (
        <Input
          label={card.unitTyped}
          value={units.includes(unit) ? '' : unit}
          maxLength={BOM_UNIT_MAX}
          commitOnBlur
          onCommit={(typed) => {
            setTyping(false);
            onPick(typed);
          }}
        />
      ) : null}
    </>
  );
}

/** The unit of a line of the design: its own, or a pack, with how much of its own one pack holds. */
export function BomPackField({
  line,
  words,
  closeLabel,
  act,
}: FieldFacts & { closeLabel: CloseLabel }) {
  const t = useTranslate();
  const { card } = words.change;
  // A pack picked whose size is not said yet: the unit stays as it was until it is.
  const [picked, setPicked] = useState<string | null>(null);
  const unit = picked ?? line.unit;
  const { holds, ownUnit: own } = line;
  return (
    <>
      <BomUnitField
        units={[own, ...BOM_PACKS]}
        {...{ unit, words, closeLabel }}
        onPick={(name) => {
          setPicked(name === own || holds !== null ? null : name);
          if (name === own) act({ do: 'unit', to: null });
          else if (holds !== null) act({ do: 'unit', to: { name, holds } });
        }}
      />
      {unit === own ? null : (
        <NumberField
          label={card.holds(words.unit(unit, 1))}
          {...(holds === null ? {} : { value: holds })}
          min={0.01}
          outOfRange="refuse"
          onRefused={typedRefused}
          max={BOM_HOLDS_MAX}
          precision={2}
          steppers={false}
          unit={words.unit(own, MANY)}
          words={numberFieldWords(t)}
          onCommit={(typed) => {
            setPicked(null);
            act({ do: 'unit', to: { name: unit, holds: typed } });
          }}
        />
      )}
    </>
  );
}

/** The groups of the BOM, one of them picked. */
export function BomGroupField({
  group,
  words,
  closeLabel,
  onPick,
}: {
  group: (typeof BOM_GROUPS)[number];
  words: BomWords;
  closeLabel: CloseLabel;
  onPick: (group: (typeof BOM_GROUPS)[number]) => void;
}) {
  const { card } = words.change;
  return (
    <Select
      label={card.group}
      placeholder={card.group}
      closeLabel={closeLabel}
      value={group}
      options={BOM_GROUPS.map((each) => ({ value: each, label: words.group(each) }))}
      onChange={(picked) => {
        const to = BOM_GROUPS.find((each) => each === picked);
        if (to !== undefined) onPick(to);
      }}
    />
  );
}

type Worded = 'make' | 'name' | 'spec' | 'note';

const WORD_MAX: Readonly<Record<Worded, number>> = {
  make: BOM_MAKE_MAX,
  name: BOM_NAME_MAX,
  spec: BOM_TEXT_MAX,
  note: BOM_TEXT_MAX,
};

/** One word of a line. What the design says stands in the field; emptied, it stands there again. */
export function BomWordField({ of, line, words, say, act }: FieldFacts & { of: Worded }) {
  const [emptied, setEmptied] = useState(false);
  // An item that only a person named keeps its name until another is typed.
  const needed = of === 'name' && line.name === null;
  const drawn: Readonly<Record<Worded, string>> = {
    name: words.drawnName(line, say) ?? '',
    spec: words.drawnSpec(line, say) ?? '',
    make: line.line?.make ?? '',
    note: '',
  };
  return (
    <Input
      label={words.change.card[of]}
      value={line.words[of] ?? drawn[of]}
      maxLength={WORD_MAX[of]}
      {...(of === 'name' ? {} : { placeholder: words.change.optional })}
      {...(needed && emptied ? { error: words.change.card.nameNeeded } : {})}
      commitOnBlur
      // The design's own word typed again is no word of a person's.
      onCommit={(to) => {
        setEmptied(false);
        act({ do: 'words', to: { [of]: to === drawn[of] ? '' : to } });
      }}
      onClear={() => {
        setEmptied(true);
        if (!needed) act({ do: 'words', to: { [of]: '' } });
      }}
    />
  );
}

/** The name of a line; of a model, it says where the drawings show another. */
export function BomNameField({
  toStep,
  ...facts
}: FieldFacts & { toStep: (step: StepInHand) => void }) {
  const { card } = facts.words.change;
  const model = facts.line.labels.find((label) => label.kind === 'model');
  return (
    <div className="hg-bom-field">
      <BomWordField {...facts} of="name" />
      {model === undefined ? null : (
        <div className="hg-bom-differ">
          <ShellGlyph name="alert-triangle" size="md" tone="current" />
          <div>
            <p>{card.shown(model.drawn)}</p>
            <Button variant="secondary" size="md" onClick={() => toStep(model.step)}>
              {card.changeIn(model.step)}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export const OWN_UNITS: readonly string[] = BOM_OWN_UNITS;
