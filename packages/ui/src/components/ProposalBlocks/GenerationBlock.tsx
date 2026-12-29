import { ShellGlyph } from '../AppShell/ShellGlyph';
import { useFormat } from '../MarketProvider/market-context';
import { BlockFigure, BlockOver, FigureLine } from './BlockParts';
import { MonthBars } from './MonthBars';
import type { ProposalGenerationBlockProps } from './ProposalBlocks.types';
import { generationView } from './ProposalBlocks.views';

/**
 * A year of generation: the annual figure with its tier and its source label,
 * twelve bars with the best month marked and named, and the average month in words.
 */
export function ProposalGenerationBlock({
  mode,
  generation,
  tier,
  words,
}: ProposalGenerationBlockProps) {
  const format = useFormat();
  const view = generationView(generation, format);
  const { peak } = view;
  return (
    <div className="hg-pb hg-pb-gen" data-mode={mode}>
      <BlockOver overline={words.overline} tier={tier} />
      <div className="hg-pb-top">
        <div>
          <BlockFigure figure={view.annual} />
          <span className="hg-pb-unit">{words.perYear}</span>
        </div>
        {words.source === undefined ? null : (
          <span className="hg-pb-source">
            <ShellGlyph name="sun" size="sm" />
            {words.source}
          </span>
        )}
      </div>
      <MonthBars
        monthly={generation.monthlyKwh}
        peak={peak}
        figureOf={(month) => (month === peak ? (view.monthly[month]?.text ?? null) : null)}
        narrow={mode !== 'paper'}
        label={words.chart(format.monthNames('long')[peak] ?? '')}
      />
      <p className="hg-pb-sub">
        <FigureLine sentence={words.average(view.average.text)} figure={view.average.text} />
      </p>
    </div>
  );
}
