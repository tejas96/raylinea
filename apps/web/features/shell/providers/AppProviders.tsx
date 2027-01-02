'use client';
import type { UiLanguage } from '@raylinea/contracts';
import { createDataLayer } from '@raylinea/data';
import { DataProvider, useChangeProfile, useCompanyPack, useMe } from '@raylinea/data/react';
import { LIVE_LANGUAGES, LOOKS, UI_SOURCE_LOCALE } from '@raylinea/domain';
import { LanguageProvider, TipProvider, ToastHost, useToast } from '@raylinea/ui';
import { type ReactNode, useEffect, useState } from 'react';
import { type Kept, keepLanguage, keepLook } from '../../../lib/keep';
import { LeaveProvider, useRefusal } from '../../shared';
import { ReleaseContext } from './release-context';

interface AppProvidersProps {
  /** How the server drew the first page. */
  readonly first: Kept & { readonly language: UiLanguage };
  readonly release: string;
  readonly children: ReactNode;
}

const live = (code: string | undefined) => LIVE_LANGUAGES.find((each) => each === code) ?? null;

/** The language that is on the page now: a refusal and a mail then come in it. */
const shownLanguage = () => live(document.documentElement.lang) ?? UI_SOURCE_LOCALE;

/** What every page needs round it, once: the data, the words, the messages and the guard of typed text. */
export function AppProviders({ first, release, children }: AppProvidersProps) {
  const [layer] = useState(() => createDataLayer({ baseUrl: '/api', language: shownLanguage }));
  return (
    <ReleaseContext value={release}>
      <DataProvider layer={layer}>
        <Reading language={first.language}>{children}</Reading>
      </DataProvider>
    </ReleaseContext>
  );
}

/** The page reads and looks as the person in it chose, on any device, and this browser keeps that. */
function Reading({ language, children }: { language: UiLanguage; children: ReactNode }) {
  const me = useMe();
  const pack = useCompanyPack();
  const change = useChangeProfile();
  const person = me.kind === 'ready' ? (me.value?.person ?? null) : null;
  const follow = live(person?.language);
  const look = LOOKS.find((each) => each === person?.look);
  useEffect(() => {
    if (follow !== null) keepLanguage(follow);
  }, [follow]);
  useEffect(() => {
    if (look !== undefined) keepLook(look);
  }, [look]);
  return (
    <LanguageProvider
      language={language}
      follow={follow}
      market={pack.kind === 'ready' ? pack.value.formats : null}
      onChosen={(next) => {
        keepLanguage(next);
        if (person !== null) void change.run({ language: next });
      }}
    >
      <TipProvider>
        <ToastHost>
          <Unsaved failure={change.failure} />
          <LeaveProvider>{children}</LeaveProvider>
        </ToastHost>
      </TipProvider>
    </LanguageProvider>
  );
}

/** The language that somebody chose was not kept: the page is back in the last one, and says why. */
function Unsaved({ failure }: { failure: unknown }) {
  const say = useRefusal();
  const toast = useToast();
  useEffect(() => {
    // One message, whose words turn back with the page.
    if (failure !== null) toast.say({ id: 'language', tone: 'danger', title: say(failure) });
  }, [failure, say, toast]);
  return null;
}
