'use client';
import type { UiLanguage } from '@raylinea/contracts';
import { createDataLayer } from '@raylinea/data';
import { DataProvider, useChangeProfile, useCompanyPack, useMe } from '@raylinea/data/react';
import { LIVE_LANGUAGES, LOOKS, UI_SOURCE_LOCALE } from '@raylinea/domain';
import {
  FirstWindow,
  LanguageProvider,
  MotionLater,
  TipProvider,
  ToastHost,
  useToast,
  whenSpare,
} from '@raylinea/ui';
import { type ReactNode, useEffect, useState } from 'react';
import { takeCaller } from '../../../lib/caller';
import type { FirstPage } from '../../../lib/first-page';
import { keepLanguage, keepLook } from '../../../lib/keep';
import { LeaveProvider, useRefusal } from '../../shared';
import { CarriedWords } from './CarriedWords';
import { FirstAnswers } from './FirstAnswers';
import { ReleaseContext } from './release-context';
import { WordsAhead } from './WordsAhead';

interface AppProvidersProps {
  /** How the server drew the first page. */
  readonly first: FirstPage;
  /** For the server alone: what it reads with for this page. */
  readonly ticket: string;
  readonly release: string;
  readonly children: ReactNode;
}

const live = (code: string | undefined) => LIVE_LANGUAGES.find((each) => each === code) ?? null;

/** The language that is on the page now: a refusal and a mail then come in it. */
const shownLanguage = () => live(document.documentElement.lang) ?? UI_SOURCE_LOCALE;

/** What every page needs round it, once: the data, the words, the messages and the guard of typed text. */
export function AppProviders({ first, ticket, release, children }: AppProvidersProps) {
  const [layer] = useState(() => {
    const caller = takeCaller(ticket);
    return caller === undefined
      ? createDataLayer({ baseUrl: '/api', language: shownLanguage })
      : createDataLayer({ baseUrl: caller.baseUrl, language: () => first.language, caller });
  });
  useEffect(() => whenSpare(layer.warm), [layer]);
  return (
    <ReleaseContext value={release}>
      <DataProvider layer={layer}>
        <FirstAnswers />
        <WordsAhead language={first.language} />
        <FirstWindow value={first.isPhone ? 'narrow' : 'wide'}>
          <MotionLater>
            <Reading language={first.language}>{children}</Reading>
          </MotionLater>
        </FirstWindow>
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
      <CarriedWords />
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
