'use client';
import type { Me } from '@raylinea/contracts';
import { useElsewhere, useIsSeen, useStopActing } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { useToast } from '@raylinea/ui';
import { useRouter } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { later, useLeave } from '../../shared';
import { useElsewhereWords } from './elsewhere-words';

const SignInAgain = later(() => import('./SignInAgain').then((file) => file.SignInAgain));

const MESSAGE = 'elsewhere';

/**
 * One browser has one session. When another window takes it to another company, or ends it, this one says
 * so in one line and follows. Over something typed it waits, and the same line has the button that follows.
 */
export function Elsewhere({ shown }: { shown: Me }) {
  const t = useT();
  const { replace } = useRouter();
  const { say, close } = useToast();
  const { isTyped, leave } = useLeave();
  const isSeen = useIsSeen();
  const wordsOf = useElsewhereWords(shown);
  const elsewhere = useElsewhere();
  const stop = useStopActing();
  const [isSigningIn, setSigningIn] = useState(false);
  const mustAsk = isTyped || elsewhere?.isRefused === true;

  const follow = async (): Promise<void> => {
    if (elsewhere === null) return;
    const { me, hasLeft } = elsewhere;
    const { title } = wordsOf(me, hasLeft);
    await elsewhere.follow();
    close(MESSAGE);
    say({ tone: 'info', title });
    // What is open here belongs to the other company.
    if (me !== null && me.company?.id !== shown.company?.id) replace('/');
  };
  /** The press says what the banner over the page would ask for once more. */
  const goOn = async (): Promise<void> => {
    const hasEnded = elsewhere?.me?.actingEnded != null;
    await follow();
    if (hasEnded) await stop.run(undefined);
  };
  const ask = () => {
    if (elsewhere === null || isSigningIn) return;
    const { title, act } = wordsOf(elsewhere.me, elsewhere.hasLeft);
    const goAlong = () => (elsewhere.me === null ? setSigningIn(true) : leave(() => void goOn()));
    say({
      id: MESSAGE,
      tone: 'warning',
      stays: true,
      title,
      message: isTyped ? t('elsewhere.stays') : undefined,
      act: { label: act, onPress: goAlong },
    });
  };
  const now = useRef({ follow, ask });
  useLayoutEffect(() => {
    now.current = { follow, ask };
  });
  useEffect(() => {
    if (elsewhere === null) close(MESSAGE);
    else if (mustAsk) now.current.ask();
    else if (isSeen) void now.current.follow();
  }, [elsewhere, mustAsk, isSeen, close]);
  return (
    <SignInAgain
      open={isSigningIn && elsewhere?.me === null}
      person={shown.person}
      onClose={() => setSigningIn(false)}
      onElsewhere={() => leave(() => void follow())}
    />
  );
}
