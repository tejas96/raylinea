'use client';
import type { BomTyped } from '@raylinea/data/react';
import {
  BOM_MAKE_MAX,
  BOM_NAME_MAX,
  BOM_ORDER_MAX,
  BOM_TEXT_MAX,
  type BomGroupName,
  type ShownBom,
} from '@raylinea/domain';
import { numberFieldWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { Button, Input, NumberField } from '@raylinea/ui';
import { useState } from 'react';
import { useBomCardFocus } from '../hooks/use-bom-card-focus';
import { typedRefused, useDoneKeeps } from '../hooks/use-done-keeps';
import type { OverListFacts } from './StudioBomCard';
import { BomToolsAt } from './StudioBomTools';
import { BomGroupField, BomUnitField, OWN_UNITS } from './StudioBomWords';

const alike = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** *Add an item*: a thing no step counts. Only its name is asked; the rest has a start value or may stay empty. */
export function StudioBomAdd({
  bom,
  group: from,
  ...facts
}: OverListFacts & { bom: ShownBom; group: BomGroupName }) {
  const t = useTranslate();
  const { words, say, acts } = facts;
  const { change } = words.bom;
  const { card, add } = change;
  const ref = useBomCardFocus(from);
  const [name, setName] = useState('');
  /** How often the name was asked for: once as the form opens, and at each *Add* without one. */
  const [asked, setAsked] = useState(1);
  const [order, setOrder] = useState(1);
  const [unit, setUnit] = useState<string>('nos');
  const [unitAsked, setUnitAsked] = useState(0);
  const [group, setGroup] = useState(from);
  const [more, setMore] = useState({ spec: '', make: '', note: '' });
  const there = bom.groups
    .flatMap(({ lines }) => lines)
    .find((line) => name.trim() !== '' && alike(words.bom.name(line, say), name));
  const said: BomTyped = Object.fromEntries(
    Object.entries(more).flatMap(([key, word]) => (word.trim() === '' ? [] : [[key, word.trim()]])),
  );
  const onAdd = () => {
    if (name.trim() === '') setAsked((times) => times + 1);
    else if (unit.trim() === '') setUnitAsked((times) => times + 1);
    else acts.add({ name: name.trim(), group, order, unit: unit.trim(), ...said });
  };
  // The design counts whole things: half a one goes in as an item of its own.
  const adds =
    there?.unit === unit &&
    (there.from === 'own' || (there.from === 'design' && Number.isInteger(order)));
  // An order past what a list holds is refused with its reason, and *Add* waits for it.
  const done = useDoneKeeps(onAdd);
  const addTo = useDoneKeeps(() => {
    // The number the press kept may be one the design cannot take: the button goes, and nothing is added.
    if (there !== undefined && adds) acts.addTo(there.key, order, said);
  });
  const field = (key: keyof typeof more, maxLength: number) => (
    <Input
      label={card[key]}
      value={more[key]}
      placeholder={change.optional}
      maxLength={maxLength}
      onChange={(word) => setMore((now) => ({ ...now, [key]: word }))}
    />
  );
  return (
    <aside ref={ref} className="hg-bom-card" aria-label={add.title} tabIndex={-1}>
      <div className="hg-panels-head hg-bom-head">
        <h2>{add.title}</h2>
        <BomToolsAt {...facts} said onClose={acts.closeCard} />
        <p className="hg-bom-spec">{add.why}</p>
      </div>
      <div className="hg-bom-fields">
        <Input
          label={card.name}
          value={name}
          maxLength={BOM_NAME_MAX}
          focusRequest={asked}
          {...(asked > 1 && name.trim() === '' ? { error: card.nameNeeded } : {})}
          onChange={setName}
        />
        {there === undefined ? null : (
          <div className="hg-bom-there" role="status">
            <span>{add.there}</span>
            {adds ? (
              <Button variant="secondary" size="md" onClick={addTo}>
                {add.addTo}
              </Button>
            ) : null}
          </div>
        )}
        <NumberField
          label={card.order}
          value={order}
          min={0}
          max={BOM_ORDER_MAX}
          step={1}
          precision={2}
          unit={words.bom.unit(unit, order)}
          outOfRange="refuse"
          onRefused={typedRefused}
          words={numberFieldWords(t)}
          onCommit={setOrder}
        />
        <div className="hg-bom-two" data-of="unit">
          <BomUnitField
            units={OWN_UNITS}
            unit={unit}
            words={words.bom}
            closeLabel={words.closeCard}
            onPick={setUnit}
            onType={setUnit}
            asked={unitAsked}
          />
          <BomGroupField
            group={group}
            words={words.bom}
            closeLabel={words.closeCard}
            onPick={setGroup}
          />
        </div>
        {field('make', BOM_MAKE_MAX)}
        {field('spec', BOM_TEXT_MAX)}
        {field('note', BOM_TEXT_MAX)}
      </div>
      <div className="hg-bom-card-foot">
        <Button variant="secondary" onClick={acts.closeCard}>
          {add.cancel}
        </Button>
        <Button variant="primary" fullWidth onClick={done}>
          {add.add}
        </Button>
      </div>
    </aside>
  );
}
