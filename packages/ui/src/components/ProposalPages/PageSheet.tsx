import type { ReactNode } from 'react';
import { PaperSheet } from './PaperSheet';
import { sheetPlace } from './ProposalPages.logic';
import type { PageFrame } from './ProposalPages.plan';
import type { ProposalPageProps } from './ProposalPages.types';

export interface PageSheetProps extends ProposalPageProps, PageFrame {
  children: ReactNode;
}

/** One inner page of the proposal: the company and the version at its head, the customer at its foot. */
export function PageSheet({
  page,
  part,
  snapshot,
  facts,
  words,
  still,
  children,
  ...frame
}: PageSheetProps) {
  const { company } = snapshot;
  const title = words.titles[page];
  const place = sheetPlace({ page, part, snapshot });
  return (
    <PaperSheet
      {...frame}
      company={{ name: company.name, logoSrc: facts.logoSrc, brandColour: company.brandColour }}
      page={page}
      title={title}
      label={words.pageName(title, place.number, place.count)}
      head={<span className="hg-pb-mono">{words.head}</span>}
      foot={words.foot ?? snapshot.deal.clientName}
      madeWith={words.madeWith}
      place={place}
      still={still}
    >
      {children}
    </PaperSheet>
  );
}
