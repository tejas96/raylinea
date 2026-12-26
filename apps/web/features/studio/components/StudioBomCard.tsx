'use client';
import type { BomCard, BomMoves, BomShown, ResultScreen } from '@raylinea/data/react';
import { BOM_BAR_KG_MAX, BOM_ORDER_MAX, type BomAct } from '@raylinea/domain';
import { type BomFigures, numberFieldWords, type StudioCanvasWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { Button, Checkbox, NumberField } from '@raylinea/ui';
import { useBomCardFocus } from '../hooks/use-bom-card-focus';
import { typedRefused, useDoneKeeps } from '../hooks/use-done-keeps';
import { BomOrderField, type FieldFacts } from './StudioBomOrder';
import { BomSizeFields } from './StudioBomSizes';
import { BomToolsAt } from './StudioBomTools';
import {
  BomGroupField,
  BomNameField,
  BomPackField,
  BomUnitField,
  BomWordField,
  OWN_UNITS,
} from './StudioBomWords';
import type { FootUndo } from './StudioFootUndo';

/** What stands over the list of the BOM's window: a line's card, or an item to add. */
export interface OverListFacts {
  readonly list: BomShown;
  readonly words: StudioCanvasWords;
  readonly say: BomFigures;
  readonly moves: Pick<ResultScreen['moves'], 'toStep'>;
  readonly acts: BomMoves;
  readonly tools: FootUndo | null;
}

/** The tick over the fields it covers: the other colour of this cable is bought the same way. */
function Together({
  twin,
  words,
  onChange,
}: Pick<FieldFacts, 'words'> & {
  twin: NonNullable<BomCard['twin']>;
  onChange: (on: boolean) => void;
}) {
  const { card } = words.change;
  const { name } = twin.line;
  const black = name !== null && 'part' in name && name.part.endsWith('black');
  return (
    <Checkbox
      label={black ? card.sameBlack : card.sameRed}
      checked={twin.together}
      onChange={onChange}
    />
  );
}

/** What is cut away of a line; of a bar, whose cutting list holds that, the weight of one. */
function Spare({ card, line, words, act }: FieldFacts & { card: BomCard }) {
  const t = useTranslate();
  const { card: said } = words.change;
  const unit = line.line?.unit;
  if (line.wastage === null || unit === undefined) return null;
  if (card.sizes?.of === 'bar') {
    return (
      <NumberField
        label={said.kgEach}
        value={card.sizes.kgEach}
        min={0.01}
        outOfRange="refuse"
        onRefused={typedRefused}
        max={BOM_BAR_KG_MAX}
        precision={2}
        steppers={false}
        unit="kg"
        words={numberFieldWords(t)}
        onCommit={(to) => act({ do: 'kg', to })}
      />
    );
  }
  return (
    <NumberField
      label={said.wastage}
      value={line.wastage}
      min={0}
      max={BOM_ORDER_MAX}
      precision={0}
      steppers={false}
      outOfRange="refuse"
      onRefused={typedRefused}
      unit={words.unit(unit, line.wastage)}
      words={numberFieldWords(t)}
      onCommit={(to) => act({ do: 'wastage', to })}
    />
  );
}

/** The fields of a line that the list still has. */
function Fields({
  card,
  list: { counting },
  words: canvas,
  say,
  moves,
  acts,
  act,
}: Omit<OverListFacts, 'tools'> & Pick<FieldFacts, 'act'> & { card: BomCard }) {
  const { line, twin } = card;
  const words = canvas.bom;
  const facts = { line, words, say, act };
  const { closeCard: closeLabel } = canvas;
  if (line.from === 'gone') {
    const { goneWhy, ordered } = words.change.card;
    return (
      <>
        <p>{goneWhy}</p>
        <dl className="hg-bom-sums">
          <div>
            <dt>{ordered}</dt>
            <dd>
              {say.number(line.order)} {words.unitOf(line, say)}
            </dd>
          </div>
        </dl>
      </>
    );
  }
  return (
    <>
      {twin === null ? null : <Together {...{ twin, words }} onChange={acts.together} />}
      <BomOrderField {...facts} />
      <BomSizeFields
        {...facts}
        {...{ card, counting, canvas }}
        onOwn={acts.ownSection}
        onDraw={acts.draw}
        toStep={moves.toStep}
      />
      <div className="hg-bom-two">
        <Spare {...facts} card={card} />
        <BomWordField {...facts} of="make" />
      </div>
      <div className="hg-bom-two" data-of="unit">
        {line.own === null ? (
          <BomPackField {...facts} closeLabel={closeLabel} />
        ) : (
          <BomUnitField
            units={OWN_UNITS}
            unit={line.unit}
            {...{ words, closeLabel }}
            onPick={(to) => act({ do: 'own_unit', to })}
          />
        )}
        <BomGroupField
          group={line.group}
          {...{ words, closeLabel }}
          onPick={(to) => act({ do: 'group', to })}
        />
      </div>
      <BomNameField {...facts} toStep={moves.toStep} />
      <BomWordField {...facts} of="spec" />
      <BomWordField {...facts} of="note" />
    </>
  );
}

/** The two ways out: *Remove* leaves a line of the design in the list with its tick off, and *Put it back* ticks it. */
function Foot({
  card: { line },
  list: { counting },
  words,
  acts,
  act,
}: Pick<OverListFacts, 'acts' | 'words' | 'list'> & Pick<FieldFacts, 'act'> & { card: BomCard }) {
  const { card: said } = words.bom.change;
  const done = useDoneKeeps(acts.doneCard);
  if (line.from === 'gone') {
    return (
      <>
        <Button variant="secondary" onClick={() => act({ do: 'remove' })}>
          {said.remove}
        </Button>
        <Button variant="primary" fullWidth onClick={() => act({ do: 'keep' })}>
          {said.keepIt}
        </Button>
      </>
    );
  }
  const off = line.words.off === true;
  return (
    <>
      <Button
        variant="secondary"
        disabled={counting}
        onClick={() => {
          act(off ? { do: 'off', to: false } : { do: 'remove' });
          if (!off) acts.closeCard();
        }}
      >
        {off ? said.putBack : said.remove}
      </Button>
      <Button variant="primary" fullWidth onClick={done}>
        {said.done}
      </Button>
    </>
  );
}

/** A line of the BOM opened: all of it that a person may change, each field saved as it is left. */
export function StudioBomCard({
  card,
  list,
  words,
  say,
  moves,
  acts,
  tools,
}: OverListFacts & { card: BomCard }) {
  const { line, twin } = card;
  const { bom } = words;
  const ref = useBomCardFocus(line.key);
  const spec = bom.spec(line, say);
  const name = bom.name(line, say);
  // Said with the act: a field that saves as its card goes comes when no card stands open any more.
  const act = (to: BomAct) => acts.act(to, line.key, twin?.together ? twin.line.key : undefined);
  return (
    <aside ref={ref} className="hg-bom-card" aria-label={name} tabIndex={-1}>
      <div className="hg-panels-head hg-bom-head">
        <h2>{name}</h2>
        <BomToolsAt {...{ list, words, say, tools }} said onClose={acts.closeCard} />
        {spec === null ? null : <p className="hg-bom-spec">{spec}</p>}
      </div>
      <div className="hg-bom-fields" inert={list.counting}>
        <Fields {...{ card, list, words, say, moves, acts, act }} />
      </div>
      <div className="hg-bom-card-foot">
        <Foot {...{ card, list, words, acts, act }} />
      </div>
    </aside>
  );
}
