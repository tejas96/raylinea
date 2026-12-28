'use client';
import type { BomPaper } from '@raylinea/contracts';
import { usePaperHands } from '../hooks/use-paper-hands';
import { BomPaperSheets } from '../paper/BomPaperSheets';
import { PaperActs, type PaperFacts } from './StudioBomPapers';
import { PaperSaid } from './StudioPaperFile';
import { StudioPaperView } from './StudioPaperView';

/** The BOM on paper, on the screen. */
export function StudioBomPaper({ paper, ...facts }: PaperFacts & { paper: BomPaper }) {
  const { list, acts, words, units } = facts;
  const hands = usePaperHands(units);
  return (
    <StudioPaperView
      paperId={paper.id}
      title={words.bom.title}
      closeWord={words.closeCard}
      onClose={acts.closePaper}
      sheetsOf={(onDrawn) => <BomPaperSheets paper={paper} onDrawn={onDrawn} />}
    >
      {{
        said: (
          <PaperSaid
            out={list.papers.card}
            words={words}
            onAgain={(ask) => acts.takePaper(ask, hands(ask.use))}
          />
        ),
        acts: <PaperActs {...facts} />,
      }}
    </StudioPaperView>
  );
}
