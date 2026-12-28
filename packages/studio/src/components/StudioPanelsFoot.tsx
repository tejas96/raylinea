'use client';
import type { NothingFits, PanelCardView, StudioScreen } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { AnimatePresence, Button, ShellGlyph, useFormat } from '@raylinea/ui';
import { type Ref, useState } from 'react';
import { AddItemPanel } from './AddItemPanel';
import { ImportPanel } from './ImportPanel';
import { noFitLine } from './no-fit-line';
import { StudioPanelPicker } from './StudioPanelPicker';
import { StudioPanelsAdd } from './StudioPanelsAdd';
import { StudioPanelsCard } from './StudioPanelsCard';
import { StudioPanelsChange } from './StudioPanelsChange';
import { StudioPanelsCut } from './StudioPanelsCut';
import { StudioPanelsNotice } from './StudioPanelsNotice';
import { StudioPanelsRows } from './StudioPanelsRows';
import { StudioPanelsDraw, StudioPanelsItem, StudioPanelsSafety } from './StudioPanelsSafety';
import { StudioPanelsSun } from './StudioPanelsSun';
import { StudioPanelsWay, StudioPanelsWayUp } from './StudioPanelsWay';
import { StudioPanelsWhy } from './StudioPanelsWhy';
import { StudioRowNumbers } from './StudioRowNumbers';

type PanelsStudio = Pick<
  StudioScreen,
  'panels' | 'units' | 'view' | 'moves' | 'numberEntry' | 'editing'
>;

interface FootFacts {
  readonly studio: PanelsStudio;
  readonly words: StudioCanvasWords;
  readonly phone: boolean;
  readonly footRef: Ref<HTMLElement> | null;
}

/** Nothing to lay: the company's catalog holds no panel yet, and the way to add the first. */
function EmptyCatalog({
  words,
  footRef,
  studio,
  onAdd,
}: FootFacts & { onAdd: (() => void) | null }) {
  return (
    <StudioPanelsNotice
      title={words.panel.empty}
      lines={[words.panel.emptyWhy]}
      words={words}
      footRef={footRef}
      onClose={studio.panels.moves.close}
      act={
        onAdd === null ? null : (
          <Button
            variant="primary"
            size="md"
            icon={<ShellGlyph name="plus" size="sm" />}
            onClick={onAdd}
          >
            {words.panel.addOwn(false)}
          </Button>
        )
      }
    />
  );
}

/** The one way on from a reason: to the areas kept free here, or to the step that can change it. */
function changeOf(fits: NothingFits, { studio, words }: FootFacts) {
  const { panel } = words;
  const { changeAt } = studio.panels.moves;
  switch (fits.why) {
    case 'free':
      return { label: panel.safety, onClick: studio.panels.safetyMoves.openSafety };
    case 'things':
      return { label: panel.changeInObjects, onClick: () => changeAt({ step: 'objects' }) };
    case 'edge':
      return {
        label: panel.changeInRoof,
        onClick: () => changeAt({ roof: fits.roof, number: 'setback' }),
      };
    default:
      return { label: panel.changeInRoof, onClick: () => changeAt({ roof: fits.roof }) };
  }
}

/** No row of panels fits: the first reason, with its numbers, and what can change it. */
function NoFit({ fits, ...facts }: FootFacts & { fits: NothingFits }) {
  const { studio, words, footRef } = facts;
  const format = useFormat();
  const { panel } = words;
  const line = noFitLine(fits, panel, format, studio.units);
  if (fits.why === 'shade') {
    return (
      <StudioPanelsNotice
        title={panel.noFitShade}
        lines={[line, ...(fits.heightInDoubt ? [panel.heightMayBeOff] : [])]}
        words={words}
        footRef={footRef}
        onClose={studio.panels.moves.close}
        act={
          <Button variant="primary" size="md" onClick={studio.panels.moves.useShady}>
            {panel.useShady}
          </Button>
        }
      />
    );
  }
  const { label, onClick } = changeOf(fits, facts);
  return (
    <StudioPanelsNotice
      title={panel.noFit(fits.why)}
      lines={[line]}
      words={words}
      footRef={footRef}
      onClose={studio.panels.moves.close}
      act={
        <Button variant="primary" size="md" onClick={onClick}>
          {label}
        </Button>
      }
    />
  );
}

/** No roof of the design holds a panel: each with its reason. */
function NoRoof({ card, ...facts }: FootFacts & { card: PanelCardView }) {
  const { studio, words, footRef } = facts;
  const [first] = card.none;
  return (
    <StudioPanelsNotice
      title={words.panel.noRoof}
      lines={card.none.map(({ name, why, material, named }) =>
        words.panel.takesNone(name, why, material, named),
      )}
      words={words}
      footRef={footRef}
      onClose={studio.panels.moves.close}
      act={
        first === undefined ? null : (
          <Button
            variant="primary"
            size="md"
            onClick={() => studio.panels.moves.changeAt({ roof: first.roof })}
          >
            {first.why === 'shape' ? words.panel.changeInRoof : words.panel.changeRoofType}
          </Button>
        )
      }
    />
  );
}

/** The layout, or the panels of the catalog, could not be had: said once, and asked again on a press. */
function Failed({ catalog, ...facts }: FootFacts & { catalog: boolean }) {
  const { studio, words, footRef } = facts;
  const { panel } = words;
  const { moves } = studio.panels;
  return (
    <StudioPanelsNotice
      title={catalog ? panel.failed : panel.placeFailed}
      lines={[catalog ? panel.failedWhy : panel.placeFailedWhy]}
      words={words}
      footRef={footRef}
      onClose={moves.close}
      act={
        <Button
          variant="primary"
          size="md"
          icon={<ShellGlyph name="retry" size="sm" />}
          onClick={moves.retry}
        >
          {panel.retry}
        </Button>
      }
    />
  );
}

/** The card that offers a layout, or the one thing that stands in its way. */
function Offer({
  card,
  onAdd,
  ...facts
}: FootFacts & { card: PanelCardView; onAdd: (() => void) | null }) {
  const { studio, words, phone, footRef } = facts;
  const { panels } = studio;
  if (panels.catalog === 'empty' && card.panel === null) {
    return <EmptyCatalog {...facts} onAdd={onAdd} />;
  }
  if (panels.catalog === 'failed' && card.panel === null) return <Failed {...facts} catalog />;
  if (card.status === 'failed') return <Failed {...facts} catalog={false} />;
  if (card.noRoof) return <NoRoof {...facts} card={card} />;
  if (card.noneFits?.kind === 'no_card') return <NoFit {...facts} fits={card.noneFits.why} />;
  if (card.change?.what === 'panel') {
    return <StudioPanelsChange {...{ card, words, phone, footRef }} moves={panels.moves} />;
  }
  return (
    <StudioPanelsCard
      card={card}
      moves={panels.moves}
      words={words}
      phone={phone}
      view={studio.view}
      units={studio.units}
      onView={studio.moves.see}
      onRoof={(roof) => panels.moves.changeAt({ roof })}
      footRef={footRef}
    />
  );
}

/** Safety and free space, what waits to be put on the roof, or the one picked. */
function SafetyFoot({ studio, words, phone, footRef }: FootFacts) {
  const { safety, draw, item, moves, safetyMoves } = studio.panels;
  const entry = { entry: studio.numberEntry, choose: studio.moves.chooseNumberEntry };
  const facts = { safetyMoves, moves, words, units: studio.units, entry, phone, footRef };
  // On a wide screen it stands at the side: the roof keeps the room it has.
  if (safety !== null) {
    return <StudioPanelsSafety safety={safety} {...facts} footRef={phone ? footRef : null} />;
  }
  if (draw !== null) return <StudioPanelsDraw draw={draw} {...facts} />;
  return item === null ? null : <StudioPanelsItem item={item} {...facts} />;
}

/** The sun on the panels: its key, the limit and the yes that takes the shady ones out. */
function SunFoot({ studio, words, footRef }: FootFacts) {
  const { sun, sunMoves, moves } = studio.panels;
  if (sun === null) return null;
  return (
    <StudioPanelsSun
      {...{ sun, sunMoves, moves, words, footRef }}
      entry={{ entry: studio.numberEntry, choose: studio.moves.chooseNumberEntry }}
      editable={studio.editing.kind === 'editor'}
      view={studio.view}
      onView={studio.moves.see}
    />
  );
}

/** The row in hand's tilt and gaps, while their sheet stands open. */
function Numbers({ studio, words, footRef }: FootFacts) {
  const { row, rowMoves } = studio.panels;
  if (row === null || row.numbers === null) return null;
  const entry = { entry: studio.numberEntry, choose: studio.moves.chooseNumberEntry };
  return (
    <StudioRowNumbers
      {...{ row, words, footRef, entry }}
      numbers={row.numbers}
      moves={rowMoves}
      units={studio.units}
    />
  );
}

/**
 * What stands open at the foot of the Panels step, one part at a time; `null` with none,
 * where its pill stands. *Add your own panel* opens the catalog's own form over it, and the panel it
 * saves is picked on the shelf; the form's spreadsheet row opens the catalog's import, and its panels
 * join the shelf when it ends while still open.
 */
export function StudioPanelsFoot(facts: FootFacts & { upright: boolean }) {
  const [adding, setAdding] = useState<'one' | 'many' | null>(null);
  const { studio, words, phone, upright, footRef } = facts;
  const { here, picker, card, cut, wayUp, way, why, moves, rights } = studio.panels;
  if (!here) return null;
  const add = rights.adds ? () => setAdding('one') : null;
  const shelf =
    picker === null ? null : picker.whole === 0 && picker.cards.length === 0 ? (
      <EmptyCatalog {...facts} onAdd={add} />
    ) : (
      <StudioPanelPicker
        picker={picker}
        moves={moves}
        words={words.panel}
        close={words.closeCard}
        phone={phone}
        units={studio.units}
        onAdd={add}
        footRef={footRef}
      />
    );
  return (
    <>
      {shelf}
      {card === null ? null : <Offer {...facts} card={card} onAdd={add} />}
      {cut === null ? null : (
        <StudioPanelsCut cut={cut} moves={moves} words={words} phone={phone} footRef={footRef} />
      )}
      {wayUp === null ? null : <StudioPanelsWayUp {...{ wayUp, moves, words, phone, footRef }} />}
      {way === null ? null : <StudioPanelsWay {...{ way, moves, words, phone, footRef }} />}
      {why === null ? null : (
        <StudioPanelsWhy {...{ why, moves, words, phone, footRef }} units={studio.units} />
      )}
      <Numbers {...facts} />
      <SafetyFoot {...facts} />
      <SunFoot {...facts} />
      {upright ? (
        <>
          <StudioPanelsRows panels={studio.panels} words={words} footRef={footRef} at="foot" />
          <StudioPanelsAdd panels={studio.panels} words={words} footRef={footRef} at="foot" />
        </>
      ) : null}
      <AnimatePresence>
        {adding === 'one' ? (
          <AddItemPanel
            key="one"
            kind="panel"
            caller="picker"
            priced={rights.prices}
            onClose={() => setAdding(null)}
            onAdded={(item) => {
              setAdding(null);
              moves.panelAdded(item.id);
            }}
            onSpreadsheet={() => setAdding('many')}
          />
        ) : null}
        {adding === 'many' ? <ImportPanel key="many" onClose={() => setAdding(null)} /> : null}
      </AnimatePresence>
    </>
  );
}
