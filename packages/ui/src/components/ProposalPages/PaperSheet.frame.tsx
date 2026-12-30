import type { EnergyPaper, RoofPaper, TranslatedText } from '@raylinea/contracts';
import type { PaperSheetProps } from './PaperSheet';

/** What a sheet of a design's paper has round its body: the company, whose job it is, and what the paper says of itself. */
export function paperFrameOf(
  {
    company: { name, address, logoUrl },
    brandColour,
    project,
    site,
  }: Pick<RoofPaper, 'company' | 'project' | 'site'> & Partial<Pick<EnergyPaper, 'brandColour'>>,
  /** The first line stands out. */
  {
    head: [first, ...rest],
    madeWith,
  }: {
    readonly head: readonly TranslatedText[];
    readonly madeWith: TranslatedText;
  },
) {
  return {
    company: { name, logoSrc: logoUrl ?? undefined, brandColour },
    address,
    head: (
      <span className="hg-er-of">
        <b>{first}</b>
        {rest.map((line) => (
          <span key={line}>{line}</span>
        ))}
      </span>
    ),
    foot: [project, site].filter(Boolean).join(', '),
    madeWith,
    still: true,
  } satisfies Partial<PaperSheetProps>;
}
