'use client';
import { useSessionGate } from '@raylinea/data/react';
import type { SetupLanding } from '@raylinea/domain';
import { bootLabel } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { BootSplash } from '@raylinea/ui';
import { useRouter } from 'next/navigation';
import { type ReactNode, useEffect } from 'react';
import { ROUTE_OF } from './constants';
import { keepReturnPath, keptReturnPath, visitorStays } from './return-path';
import { UnreachableScreen } from './UnreachableScreen';

/**
 * What a route group asks of its visitor: `signed-in` means a settled session WITH a company. That
 * group also hands in the setup steps, one per setup landing, which this gate draws in the group's
 * place — required there, so a signed-in group that forgets one does not compile and can never
 * show a blank page.
 */
type GateProps = { children: ReactNode } & (
  | { need: 'signed-out' }
  | { need: 'signed-in'; setupSteps: Record<SetupLanding, ReactNode> }
);

/**
 * The web's one session gate, mounted once per route group by the group's layout. Nothing
 * renders while the store is still asking who the cookies belong to, and the door stays mounted
 * through the sign-in beat so "You are in" is read before the home opens — the same phase the
 * phone's navigator reads (`useSessionPhase`, Law 11). Whether this group keeps its visitor is
 * `useSessionGate`'s; the web's own part is the route each landing maps to (`ROUTE_OF`).
 *
 * A person whose access was removed while signed in is held (`S1.wrong.4`): the signed-in group
 * keeps them on the route they are on, where the shell shows Frame 8, and the door group sends them
 * inside — held at `/login`, the door would say "You are in".
 *
 * A visitor the signed-in group turns away has their address kept, and the door sends them back to
 * it once they are in. One who was inside and left is not followed: after a sign-out the
 * next person in this tab starts at their own home. One whose login was lost is: they alone come
 * back to where they were.
 *
 * An owner who owes a setup step is inside, at the address they asked
 * for: the step is drawn there in the group's place and has no address of its own, so the link
 * they opened is the page that follows it and Back has no step to return to.
 */
export function SessionGate(props: GateProps) {
  const { need, children } = props;
  const { unreachable, landing, leaves, opensTheLink, setupStep, insideId, lostId } =
    useSessionGate(need);
  const router = useRouter();
  const t = useTranslate();
  const sendTo = landing === 'wait' || !leaves ? null : ROUTE_OF[landing];

  useEffect(() => {
    if (landing === 'wait') return;
    if (sendTo === null) {
      visitorStays(need, insideId ?? lostId);
      return;
    }
    if (need === 'signed-in') keepReturnPath(lostId);
    const goesBack = need === 'signed-out' && opensTheLink;
    router.replace((goesBack ? keptReturnPath(insideId) : null) ?? sendTo);
  }, [need, landing, sendTo, opensTheLink, insideId, lostId, router]);

  if (unreachable) return <UnreachableScreen />;
  /* The wait — and the redirect it ends in — draws the boot splash, never a blank window. */
  if (landing === 'wait' || sendTo !== null) return <BootSplash label={bootLabel(t)} />;
  return props.need === 'signed-in' && setupStep !== null ? props.setupSteps[setupStep] : children;
}
