'use client';
import type { SteelScreen, StudioScreen } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button } from '@raylinea/ui';
import type { Ref } from 'react';
import { useSteelFootFocus } from '../hooks/use-steel-foot-focus';
import { footUndoOf } from './StudioFootUndo';
import { StudioPanelsNotice } from './StudioPanelsNotice';
import { awayAtFoot, StudioSteelAwayFoot } from './StudioSteelAway';
import { StudioSteelCard } from './StudioSteelCard';
import { StudioSteelEngineer } from './StudioSteelEngineer';
import { StudioSteelFrames } from './StudioSteelFrames';
import { StudioSteelMore } from './StudioSteelMore';
import { StudioSteelNotes } from './StudioSteelNotes';
import { steelLegSheet } from './StudioSteelPartSheets';
import { steelRoofSheet } from './StudioSteelRoofSheets';
import { StudioSteelRowNumber } from './StudioSteelRowNumber';
import { steelChangeActs } from './StudioSteelSheetChange';
import { steelHandSheet } from './StudioSteelSheets';
import { StudioSteelViews } from './StudioSteelViews';
import { StudioSteelWalkFootLine, walkLineAtFoot } from './StudioSteelWalkLine';
import { StudioSteelWalks } from './StudioSteelWalks';
import { StudioWeather } from './StudioWeather';

type SteelStudio = Pick<
  StudioScreen,
  | 'steel'
  | 'canRedo'
  | 'moves'
  | 'measure'
  | 'editing'
  | 'units'
  | 'numberEntry'
  | 'canUndo'
  | 'canRedo'
  | 'panels'
  | 'result'
>;

/**
 * What stands open at the foot of the Structure step, one part at a time, by what holds
 * it (`SteelScreen.held`): the card, More, the notes, a view, the weather, a row's number, the
 * company's frames, the engineer's list, a part's sheet, a question of the card, the walkways, or the
 * line that says the steel could not be made (`E07`). `null` with none, where the step's bar stands.
 * What changed while away, a rail the rule asks and More hold the foot on a phone only.
 */
export function StudioSteelFoot({
  studio,
  words,
  phone,
  footRef: given,
  onSite,
}: {
  studio: SteelStudio;
  words: StudioCanvasWords;
  phone: boolean;
  footRef: Ref<HTMLElement> | null;
  /** Site details, where the site's district is set; `null` for a reader who may not change it. */
  onSite: (() => void) | null;
}) {
  // The part that opens here takes the keyboard's focus, and gives it back to its opener as it closes.
  const footRef = useSteelFootFocus(given);
  const { steel, units } = studio;
  const { held, moves } = steel;
  if (!steel.here || held === null) return null;
  const facts = { studio, words, footRef };
  // The card and the weather stand in the bar's place on a phone, so Undo stands at their foot too.
  const undo = footUndoOf(studio, words, phone && steel.editable);
  switch (held.kind) {
    case 'card':
      return (
        <StudioSteelCard
          {...{ moves, words, phone, units, footRef, undo, onSite }}
          card={held.card}
          roofs={steel.roofs.moves}
          change={steelChangeActs({ hand: steel.hand, words, editable: steel.editable })}
        />
      );
    // A laptop opens More over its own button, in the bar (`StudioSteelBar`).
    case 'more':
      return phone ? <StudioSteelMore {...{ studio, words, footRef }} /> : null;
    case 'notes':
      return (
        <StudioSteelNotes
          notes={held.notes}
          keys={held.keys}
          sets={held.sets}
          coming={held.coming}
          storm={held.storm}
          roofs={steel.roofs.moves}
          acts={{
            split: { press: () => steel.hand.moves.splitLong('all'), off: steel.hand.gapOff },
            apart: { press: steel.hand.moves.moveApart, off: steel.hand.apartOff ?? 0 },
          }}
          editable={steel.editable}
          {...{ moves, words, units, onSite, footRef }}
        />
      );
    case 'view':
      return <StudioSteelViews {...{ studio, words, phone, footRef }} />;
    case 'weather':
      return (
        <StudioWeather weather={held.weather} {...{ words, phone, units, footRef, onSite, undo }} />
      );
    case 'number':
      return <StudioSteelRowNumber {...{ studio, words, footRef }} />;
    case 'frames':
      return <StudioSteelFrames frames={held.frames} {...{ words, phone, units, footRef }} />;
    case 'engineer':
      return <StudioSteelEngineer engineer={held.engineer} {...{ words, units, footRef }} />;
    case 'legs':
      return steelLegSheet(facts);
    case 'hand':
      return steelHandSheet({ ...facts, onSite });
    case 'roofs':
      return steelRoofSheet(facts);
    case 'walks':
      return (
        <StudioSteelWalks
          walks={steel.walks}
          undo={studio.moves.undo}
          {...{ words, phone, units, footRef }}
          canUndo={studio.canUndo}
        />
      );
    case 'failed':
      return (
        <SteelFailed
          said={steel.said}
          editable={steel.editable}
          noSteel={steel.hand.moves.noSteel}
          {...{ moves, words, footRef }}
        />
      );
    case 'away':
      return awayAtFoot(steel, phone) ? (
        <StudioSteelAwayFoot steel={steel} words={words} footRef={footRef} />
      ) : null;
    case 'walk_line':
      return walkLineAtFoot(steel, phone) ? (
        <StudioSteelWalkFootLine steel={steel} words={words} units={units} footRef={footRef} />
      ) : null;
  }
}

/**
 * The steel could not be made (`E07`): the panels stay, and *Try again* always stands. On the card it
 * stands only once every frame there failed; before that the card keeps its frames to pick. Before any
 * steel is chosen *Go on without* puts the card aside. Every new steel failing over steel the design has
 * leaves that steel: × goes back to it. The design's own steel failing keeps it saved; an editor may
 * also *Change the steel* — its card marks that steel as not made and offers every other frame — or
 * take it off with *No steel* (one Undo brings it back).
 */
function SteelFailed({
  said,
  editable,
  noSteel,
  moves,
  words,
  footRef,
}: {
  said: SteelScreen['said'];
  /** The reader may change the design: *Change the steel* and *No steel* are theirs. */
  editable: boolean;
  noSteel: () => void;
  moves: SteelScreen['moves'];
  words: StudioCanvasWords;
  footRef: Ref<HTMLElement> | null;
}) {
  if (said?.kind !== 'failed') return null;
  const own = words.steel;
  const retry = (
    <Button variant="primary" size="md" onClick={moves.retry}>
      {own.retry}
    </Button>
  );
  const facts = { title: own.failed, words, footRef, wide: true } as const;
  if (!said.chosen) {
    return (
      <StudioPanelsNotice
        {...facts}
        lines={[own.failedWhy]}
        onClose={moves.goWithout}
        act={
          <>
            <Button variant="ghost" size="md" onClick={moves.goWithout}>
              {own.without}
            </Button>
            {retry}
          </>
        }
      />
    );
  }
  if (said.card) {
    return (
      <StudioPanelsNotice
        {...facts}
        lines={[own.failedOver]}
        onClose={moves.closeCard}
        act={retry}
      />
    );
  }
  return (
    <StudioPanelsNotice
      {...facts}
      lines={[own.failedKept]}
      onClose={null}
      act={
        editable ? (
          <>
            <Button variant="ghost" size="md" onClick={noSteel}>
              {own.rows.list.noSteel}
            </Button>
            <Button variant="ghost" size="md" onClick={moves.openCard}>
              {own.change}
            </Button>
            {retry}
          </>
        ) : (
          retry
        )
      }
    />
  );
}
