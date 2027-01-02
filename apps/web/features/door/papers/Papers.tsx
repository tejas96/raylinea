'use client';
import type { OpenedPaperLink } from '@raylinea/contracts';
import { useMarketOf, usePaperLink } from '@raylinea/data/react';
import type { MarketPack } from '@raylinea/domain';
import { paperText } from '@raylinea/i18n';
import { MarketSample } from '@raylinea/ui';
import { useEffect, useRef } from 'react';
import { hasKeptLanguage } from '../../../lib/keep';
import { DoorPage } from '../DoorPage';
import { DoorRead } from '../DoorRead';
import { useHash } from '../use-hash';
import { PaperPlace } from './PaperPlace';
import { useReader, useT } from './words';

/** What the link in a message opens: a customer sends what the company asked for, with no account. */
export function Papers() {
  const secret = useHash();
  const link = usePaperLink(secret === '' ? null : secret);
  if (secret === null) return null;
  if (secret === '') return <Over />;
  return (
    <DoorRead read={link}>
      {(opened) => (opened === null ? <Over /> : <Opened secret={secret} link={opened} />)}
    </DoorRead>
  );
}

interface OpenedProps {
  readonly secret: string;
  readonly link: OpenedPaperLink;
}

/** Papers have the names that they have in the country of the company. */
function Opened({ secret, link }: OpenedProps) {
  const market = useMarketOf(link.marketCode);
  return (
    <DoorRead read={market}>
      {(pack) => (
        <MarketSample market={pack.formats}>
          <Asked secret={secret} link={link} pack={pack} />
        </MarketSample>
      )}
    </DoorRead>
  );
}

function Asked({ secret, link, pack }: OpenedProps & { readonly pack: MarketPack }) {
  const { t, marketWords } = useReader();
  useTheirLanguage(link.language);
  const { companyName: company, companyLogoUrl, customerName, papers } = link;
  const left = papers.filter(({ fileNames }) => fileNames.length === 0).length;
  const lead = () => {
    if (papers.length === 0) return t('papers.none', { company });
    return left === 0
      ? t('papers.allHereWhat', { company })
      : t('papers.what', { name: customerName, company });
  };
  return (
    <DoorPage
      logo={companyLogoUrl === null ? undefined : { url: companyLogoUrl, name: company }}
      title={left === 0 ? t('papers.allHere') : t('papers.title', { company, count: left })}
      lead={lead()}
    >
      <div className="flex flex-col gap-(--sp-6)">
        {papers.map((paper) => (
          <PaperPlace
            key={paper.type}
            secret={secret}
            paper={paper}
            name={paper.name ?? paperText({ t, marketWords, pack }, paper.type)}
          />
        ))}
      </div>
    </DoorPage>
  );
}

/** Somebody who never was here reads the page in the language that the company writes to them in. */
function useTheirLanguage(language: string | null) {
  const { languages, setLanguage } = useReader();
  const isAsked = useRef(false);
  useEffect(() => {
    const theirs = languages.find((each) => each === language);
    if (theirs === undefined || isAsked.current) return;
    isAsked.current = true;
    // Without the words of that language the page stays as it is, and the menu under it can change it.
    if (!hasKeptLanguage()) setLanguage(theirs).catch(() => undefined);
  }, [language, languages, setLanguage]);
}

function Over() {
  const t = useT();
  return <DoorPage title={t('papers.over')} lead={t('papers.overWhat')} />;
}
