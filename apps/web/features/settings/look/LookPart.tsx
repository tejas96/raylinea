'use client';
import type { CompanyProfile } from '@raylinea/contracts';
import {
  type MarketRules,
  useChangeCompany,
  useColourCheck,
  useCompany,
  useMarketRules,
  useRegistrations,
} from '@raylinea/data/react';
import { COMPANY_ABOUT_MAX } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { PageHead, ReadFrame, Textarea } from '@raylinea/ui';
import { useAutosave } from '../../shared';
import { Beside } from '../beside';
import { CompanyPaper } from '../company/CompanyPaper';
import { SavedLine } from '../SavedLine';
import { LogoRow } from './LogoRow';
import { PaperColour } from './PaperColour';

const ABOUT_ROWS = 5;

/** How the company's papers look: its logo, its colour, and a few words about it. */
export function LookPart() {
  const t = useT();
  const company = useCompany();
  const rules = useMarketRules();
  return (
    <div>
      <PageHead title={t('settings.look')} lead={t('settings.lookWhat')} />
      <ReadFrame read={company} isNone={() => false} empty={null} failed={t('settings.failed')}>
        {(value) =>
          value === null || rules.kind !== 'ready' ? null : (
            <LookForm company={value} rules={rules.value} />
          )
        }
      </ReadFrame>
    </div>
  );
}

function LookForm({ company, rules }: { company: CompanyProfile; rules: MarketRules }) {
  const t = useT();
  const change = useChangeCompany();
  const checkColour = useColourCheck();
  const registrations = useRegistrations();
  const wrongIn = (colour: string) => (colour === '' ? null : checkColour(colour));
  const form = useAutosave({
    saved: { colour: company.colour ?? '', about: company.about ?? '' },
    version: company.version,
    keepAs: 'company-look',
    isFine: ({ colour }) => wrongIn(colour) !== 'unread',
    change: {
      ...change,
      run: ({ colour, about, version }) =>
        change.run({
          version,
          colour: colour === '' ? null : colour,
          about: about?.trim() === '' ? null : about,
        }),
    },
  });
  const { colour, about } = form.value;
  const wrong = wrongIn(colour);
  const isUnread = wrong === 'unread';
  return (
    <div className="flex flex-col gap-(--sp-6)">
      <LogoRow company={company} />
      <PaperColour
        value={colour}
        onChange={(next) => form.set({ colour: next })}
        logoFileId={company.logoFileId}
        isResting={form.isResting}
      />
      <Textarea
        label={t('settings.about')}
        rows={ABOUT_ROWS}
        maxLength={COMPANY_ABOUT_MAX}
        value={about}
        onChange={(next) => form.set({ about: next })}
        helper={t('settings.aboutWhat')}
      />
      <SavedLine
        of={form}
        isWrong={isUnread && form.isResting}
        last={company}
        step="company.look"
      />
      <Beside>
        <CompanyPaper
          company={{ ...company, colour: isUnread || colour === '' ? null : colour, about }}
          registrations={registrations.kind === 'ready' ? registrations.value : []}
          rules={rules}
        />
      </Beside>
    </div>
  );
}
