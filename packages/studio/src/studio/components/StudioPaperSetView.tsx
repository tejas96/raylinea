'use client';
import type { PaperInSet, PaperSetAsk, PaperSetScreen } from '@raylinea/data/react';
import type { MeasurementSystem } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import type { ReactElement } from 'react';
import { usePaperHands } from '../hooks/use-paper-hands';
import { BasisPaperSheets } from '../paper/BasisPaperSheets';
import { BomPaperSheets } from '../paper/BomPaperSheets';
import { DrawingsPaperSheets } from '../paper/DrawingsPaperSheets';
import { EnergyPaperSheets } from '../paper/EnergyPaperSheets';
import { HandoverPaperSheets } from '../paper/HandoverPaperSheets';
import { RoofPaperSheets } from '../paper/RoofPaperSheets';
import { PaperFileActs, PaperSaid } from './StudioPaperFile';
import { StudioPaperView } from './StudioPaperView';

/**
 * What the papers that were made last have not: the 3D views, or the page of the shade. Where one only failed, a
 * press tries once more.
 */
export function leftOutOf(
  { leftOut: { views, shade } }: Pick<PaperSetScreen, 'leftOut'>,
  { drawings, energy, paperSet }: StudioCanvasWords,
  again: () => void,
) {
  const words = paperSet.leftOut([
    ...(views === null ? [] : [drawings.print.viewsLeftOut[views]]),
    ...(shade === 'failed' ? [energy.shadePageFailed] : []),
    ...(shade === 'none' ? [energy.noShadePage] : []),
  ]);
  const mayHelp = views === 'failed' || shade === 'failed';
  return words && { words, onAgain: mayHelp ? again : null };
}

/** The certificate that stopped the last PDF; `null`: none did. */
export const unreadableOf = (
  { unreadable }: Pick<PaperSetScreen, 'unreadable'>,
  { approval, paperSet }: StudioCanvasWords,
) => unreadable && paperSet.unreadable(approval.roof.titleOf(unreadable));

function sheetsOf(one: PaperInSet, onDrawn: () => void): ReactElement {
  switch (one.kind) {
    case 'drawings':
      return <DrawingsPaperSheets paper={one.paper} onDrawn={onDrawn} />;
    case 'bom':
      return <BomPaperSheets paper={one.paper} onDrawn={onDrawn} />;
    case 'energy':
      return <EnergyPaperSheets paper={one.paper} onDrawn={onDrawn} />;
    case 'basis':
      return <BasisPaperSheets paper={one.paper} onDrawn={onDrawn} />;
    case 'roof':
      return <RoofPaperSheets paper={one.paper} onDrawn={onDrawn} />;
    case 'handover':
      return <HandoverPaperSheets paper={one.paper} onDrawn={onDrawn} />;
  }
}

/** The papers of the set as they are printed, one under the other, over everything. */
export function StudioPaperSetView({
  set,
  words,
  units,
}: {
  set: PaperSetScreen;
  words: StudioCanvasWords;
  units: MeasurementSystem;
}) {
  const hands = usePaperHands(units);
  const { shown, out, moves } = set;
  if (shown === null) return null;
  const { ask, papers } = shown;
  const take = (use: PaperSetAsk['use']) => moves.take({ ...ask, use }, hands(use));
  return (
    <StudioPaperView
      papers={papers.map((one) => ({
        id: one.paper.id,
        sheetsOf: (onDrawn) => sheetsOf(one, onDrawn),
      }))}
      title={words.paperSet.titleFor(ask.reader)}
      closeWord={words.closeCard}
      onClose={moves.close}
    >
      {{
        said: (
          <PaperSaid
            {...{ out, words }}
            failed={unreadableOf(set, words)}
            rest={leftOutOf(set, words, () => take('look'))}
            onAgain={({ use }) => take(use)}
          />
        ),
        acts: <PaperFileActs {...{ out, words }} onTake={take} />,
      }}
    </StudioPaperView>
  );
}
