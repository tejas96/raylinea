'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { type SteelLengthView, steelLengthTypingOf, type WalkOneView } from '@raylinea/data/react';
import { STEEL_KG_M2, STEEL_WALK_WIDTH_M, type WalkFault } from '@raylinea/domain';
import { Button, Chip, Input, Pressable, ShellGlyph, useFormat } from '@raylinea/ui';
import { useState } from 'react';
import { StudioSteelNumber } from './StudioSteelNumber';
import type { WalksFacts } from './walks-facts';

/**
 * The parts of one walkway's sheet: a length in the shared length box, the kinds
 * that fit with the rest behind *Other kinds*, what it is made of with a person's own, and one fault
 * with the act that answers it.
 */

/**
 * A walkway's width or height in the shared length box: the slider with − and +, typed in metres or in
 * feet and inches, with the range said while typing and words for a length out of it. Each release or
 * Enter is one Undo step.
 */
export function WalkNumber({
  label,
  length,
  ticks,
  onSet,
  facts,
}: {
  label: TranslatedText;
  length: SteelLengthView;
  ticks?: readonly { readonly value: number; readonly label: TranslatedText }[];
  onSet: (metres: number) => void;
  facts: WalksFacts;
}) {
  const { words } = facts;
  return (
    <StudioSteelNumber
      name={label}
      length={length}
      units={facts.units}
      typing={steelLengthTypingOf(facts.units)}
      words={{ slideIt: words.slideIt, typeIt: words.typeIt, marks: words.steel.marks }}
      {...(ticks === undefined ? {} : { ticks })}
      onSet={onSet}
      // A walkway's width and height have no automatic to go back to: the arrow never shows.
      onAuto={NOTHING}
    />
  );
}
const NOTHING = () => undefined;

/** The kinds that fit, and behind one quiet line the rest, each with why it does not fit. */
export function KindChoice({ one, facts }: { one: WalkOneView; facts: WalksFacts }) {
  const own = facts.words.steel.walks;
  const format = useFormat();
  const [others, setOthers] = useState(false);
  const fitting = one.kinds.filter((kind) => kind.fits);
  const rest = one.kinds.filter((kind) => !kind.fits);
  return (
    <div className="hg-walks-group">
      <span className="hg-walks-label">{own.one.kind}</span>
      <span className="hg-walks-chips">
        {fitting.map(({ kind }) => (
          <Chip key={kind} active={one.kind === kind} onClick={() => facts.walks.moves.kind(kind)}>
            {own.kind(kind)}
          </Chip>
        ))}
      </span>
      {rest.length === 0 ? null : (
        <Pressable className="hg-walks-other" onPress={() => setOthers((now) => !now)}>
          {own.one.otherKinds}
        </Pressable>
      )}
      {others ? (
        <ul className="hg-walks-misfits">
          {rest.map((fit) => (
            <li key={fit.kind}>
              <b>{own.kind(fit.kind)}</b>
              <span className="hg-panels-line">
                {fit.why === null
                  ? null
                  : own.misfit(fit.why, format.steelLength(fit.needM ?? 0, facts.units))}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/** What it is made of: the kind's materials, or a person's own with its name, kilos and width. */
export function MadeChoice({ one, facts }: { one: WalkOneView; facts: WalksFacts }) {
  const own = facts.words.steel.walks;
  const [form, setForm] = useState(false);
  const [name, setName] = useState('');
  const [kg, setKg] = useState('');
  const [width, setWidth] = useState(String(one.widthM));
  const isOwn = typeof one.made === 'object';
  if (one.kind === 'path') return null;
  const kgM2 = Number.parseFloat(kg.replace(',', '.'));
  const widthM = Number.parseFloat(width.replace(',', '.'));
  const ready =
    name.trim().length > 0 &&
    kgM2 > 0 &&
    kgM2 <= STEEL_KG_M2.max &&
    widthM >= STEEL_WALK_WIDTH_M.min &&
    widthM <= STEEL_WALK_WIDTH_M.max;
  return (
    <div className="hg-walks-group">
      <span className="hg-walks-label">{own.one.made}</span>
      <span className="hg-walks-chips">
        {one.mades.map((made) => (
          <Chip key={made} active={one.made === made} onClick={() => facts.walks.moves.made(made)}>
            {own.made(made)}
          </Chip>
        ))}
        <Chip active={isOwn || form} onClick={() => setForm((now) => !now)}>
          {isOwn && typeof one.made === 'object' ? one.made.own : own.one.own}
        </Chip>
      </span>
      {form ? (
        <span className="hg-walks-own">
          <Input
            label={own.one.ownName}
            value={name}
            onChange={setName}
            maxLength={60}
            density="functional"
          />
          <Input
            label={own.one.ownKg}
            type="decimal"
            value={kg}
            onChange={setKg}
            density="functional"
          />
          <Input
            label={own.one.ownWidth}
            type="decimal"
            value={width}
            onChange={setWidth}
            density="functional"
          />
          <Button
            variant="secondary"
            size="md"
            disabled={!ready}
            onClick={() => {
              facts.walks.moves.own({ name, kgM2, widthM });
              setForm(false);
            }}
          >
            {own.one.ownUse}
          </Button>
        </span>
      ) : null}
    </div>
  );
}

/** A walkway's fault in plain words, as its sheet and its line in the list both say it. */
export function useFaultSaid({ words, units }: Pick<WalksFacts, 'words' | 'units'>) {
  const format = useFormat();
  const own = words.steel.walks;
  const metres = (value: number) => format.steelLength(value, units);
  return (fault: WalkFault): TranslatedText => {
    switch (fault.kind) {
      case 'no_rail': {
        const clause = fault.source.split(/[,;]/)[0]?.trim() ?? fault.source;
        const from = fault.fromM === null ? null : metres(fault.fromM);
        return own.fault.rail(fault.side, metres(fault.fallM), fault.toGround, clause, from);
      }
      case 'no_rule':
        return own.fault.noRule(metres(fault.fallM));
      case 'fragile':
        return own.fault.fragile(metres(2));
      case 'under_glass':
        return own.fault.underGlass(fault.row);
      case 'rod_in':
        return own.fault.rodIn(words.steel.rows.act.rodName(fault.rod));
      case 'head_room':
        return own.fault.headRoom(metres(fault.headM), metres(fault.leastM));
      case 'span':
        return own.fault.span(metres(fault.spanM), metres(fault.mostM));
      case 'no_way_up':
        return own.fault.noWayUp;
      case 'stairs_off':
        return own.fault.stairs(fault.outside);
      case 'nothing_over':
        return own.fault.nothingOver;
      case 'loose_in_strip':
        return own.fault.loose;
    }
  };
}

/** One fault, in plain words, with the one act that answers it where there is one. */
export function FaultLine({ fault, facts }: { fault: WalkFault; facts: WalksFacts }) {
  const own = facts.words.steel.walks;
  const { moves } = facts.walks;
  const line = useFaultSaid(facts)(fault);
  const rail = fault.kind === 'no_rail' ? fault.side : null;
  return (
    <li className="hg-walks-fault">
      <ShellGlyph name="alert-triangle" size="sm" tone="current" />
      <span>{line}</span>
      {rail === null ? null : (
        <Button
          variant="ghost"
          size="sm"
          onClick={() =>
            rail === 'left' || rail === 'right' ? moves.edge(rail, 'rail') : moves.end(rail, true)
          }
        >
          {own.line.addRail}
        </Button>
      )}
      {fault.kind === 'stairs_off' ? (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => moves.up(fault.otherEnd ? 'stairs' : 'ladder')}
        >
          {own.fault.stairsAct(fault.otherEnd)}
        </Button>
      ) : null}
    </li>
  );
}
