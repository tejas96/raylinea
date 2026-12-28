import type { TranslatedText } from '@raylinea/contracts';
import type { CSSProperties, ReactNode } from 'react';
import { CustomerSurface } from '../CustomerSurface';
import { MadeWith } from '../MadeWith';
import { ProposalPicture } from '../ProposalPicture';
import { TenantMark } from '../TenantHeader';
import type { PageFrame } from './ProposalPages.plan';
import { useFittedBody } from './use-fitted-body';

type PageVars = CSSProperties & Record<`--${string}`, string>;

/**
 * The tenant's colour as the document may carry it: the mark's own pair, and
 * the compliant shade for the accents — never the raw colour under a word. Branding is
 * presentation; it changes no number, label or disclosure.
 */
export function brandVars(brandColor: string | undefined): PageVars {
  const tokens = CustomerSurface.tokens(brandColor);
  if (tokens === null) return {};
  const pick = (name: string): string => tokens[name] ?? '';
  return {
    '--tenant-mark': pick('--tenant-mark'),
    '--tenant-mark-on': pick('--tenant-mark-on'),
    '--accent': pick('--accent'),
    '--accent-text': pick('--accent-hover'),
    '--accent-subtle': pick('--accent-subtle'),
  };
}

export interface PaperSheetProps extends PageFrame {
  company: {
    readonly name: string;
    readonly logoSrc: string | undefined;
    readonly brandColour: string | null | undefined;
  };
  /** Under the company's name. */
  address?: string | null;
  /** Which page it is, for the stylesheet. */
  page: string;
  title: TranslatedText;
  /** The page's spoken name. */
  label: TranslatedText;
  /** What the document says of itself at its head. */
  head: ReactNode;
  foot: ReactNode;
  madeWith: TranslatedText;
  /** The page's number among those that print. */
  place: { readonly number: number; readonly count: number };
  still?: boolean;
  children: ReactNode;
}

/**
 * One inner page of a document at its design size: the company and the document at its head, the
 * title with the brand rule, an optional lead, the body, and the foot with the page's number among
 * the pages that print.
 */
export function PaperSheet({
  company,
  address = null,
  page,
  title,
  label,
  head,
  foot,
  madeWith,
  place: { number, count },
  still = false,
  lead,
  band,
  tone,
  children,
}: PaperSheetProps) {
  const [room, body, fit] = useFittedBody();
  const fitVars: PageVars = fit === 1 ? {} : { '--hg-pp-fit': `${fit}` };
  return (
    <article
      className="hg-pp"
      data-paper=""
      data-page={page}
      data-tone={tone}
      data-band={band === undefined ? undefined : ''}
      data-still={still ? '' : undefined}
      aria-label={label}
      style={brandVars(company.brandColour ?? undefined)}
    >
      {band === undefined ? null : <ProposalPicture name={band} className="hg-pp-band" />}
      <header className="hg-pp-head">
        <span className="hg-pp-head-company">
          <TenantMark
            logo={company.logoSrc}
            name={company.name}
            size={26}
            radius={8}
            showName={false}
          />
          {address === null ? (
            company.name
          ) : (
            <span>
              {company.name}
              <small>{address}</small>
            </span>
          )}
        </span>
        {head}
      </header>
      <h2 className="hg-pp-title">{title}</h2>
      <i className="hg-pp-rule" />
      {lead === undefined || lead === null ? null : <p className="hg-pp-lead">{lead}</p>}
      <div className="hg-pp-body" ref={room}>
        <div
          className="hg-pp-body-fit"
          ref={body}
          data-fitted={fit === 1 ? undefined : ''}
          style={fitVars}
        >
          {children}
        </div>
      </div>
      <footer className="hg-pp-foot">
        <span>{foot}</span>
        <MadeWith line={madeWith} ground={tone === 'deep' ? 'dark' : 'paper'} />
        <span className="hg-pb-mono">{`${number} / ${count}`}</span>
      </footer>
    </article>
  );
}
