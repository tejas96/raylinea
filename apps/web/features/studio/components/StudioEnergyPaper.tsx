'use client';
import type { EnergyPaperAsk, EnergyPaperScreen } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, ShellGlyph } from '@raylinea/ui';
import { paperTaker } from '../hooks/paper-taker';
import { EnergyPaperSheets } from '../paper/EnergyPaperSheets';
import { PaperFileActs, PaperSaid } from './StudioPaperFile';
import { StudioPaperView } from './StudioPaperView';

interface Facts {
  readonly report: EnergyPaperScreen;
  readonly words: StudioCanvasWords;
}

/** What the paper has not: a page of the shade. Where its pictures only failed, a press tries once more. */
function shadeLeftOut({ shown, moves }: EnergyPaperScreen, { energy }: StudioCanvasWords) {
  if (shown === null || shown.shade === 'in') return null;
  return shown.shade === 'none'
    ? { words: energy.noShadePage, onAgain: null }
    : { words: energy.shadePageFailed, onAgain: moves.again };
}

const IDLE = { kind: 'idle' } as const;

/** *Print or send* under the energy of a year, and the paper that it opens. */
export function StudioEnergyPaper({ report, words, coming }: Facts & { coming: boolean }) {
  const { shown, out, moves } = report;
  const again = (ask: EnergyPaperAsk) => moves.take(ask, paperTaker(ask.use));
  return (
    <>
      <PaperSaid out={shown === null ? out : IDLE} words={words} onAgain={again} />
      <Button
        variant="secondary"
        size="md"
        icon={<ShellGlyph name="printer" size="md" />}
        loading={shown === null && out.kind === 'making'}
        disabled={coming}
        disabledReason={coming ? words.bom.counting : undefined}
        onClick={() => again({ use: 'look' })}
      >
        {words.bom.papers.title}
      </Button>
      {shown === null ? null : (
        <StudioPaperView
          papers={[
            {
              id: shown.paper.id,
              sheetsOf: (onDrawn) => <EnergyPaperSheets paper={shown.paper} onDrawn={onDrawn} />,
            },
          ]}
          title={words.energy.report}
          closeWord={words.closeCard}
          onClose={moves.close}
        >
          {{
            said: (
              <PaperSaid {...{ out, words }} rest={shadeLeftOut(report, words)} onAgain={again} />
            ),
            acts: <PaperFileActs {...{ out, words }} onTake={(use) => again({ use })} />,
          }}
        </StudioPaperView>
      )}
    </>
  );
}
