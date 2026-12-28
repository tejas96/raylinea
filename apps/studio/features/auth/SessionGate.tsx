'use client';
import { type GateNeed, useSessionGate } from '@raylinea/data/react';
import { bootLabel } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { BootSplash } from '@raylinea/ui';
import { useRouter } from 'next/navigation';
import { type ReactNode, useEffect } from 'react';
import { AccessRemovedScreen } from './AccessRemovedScreen';
import { ROUTE_OF } from './constants';
import { HomeScreen } from './HomeScreen';
import { keepReturnPath, keptReturnPath, visitorStays } from './return-path';
import { UnreachableScreen } from './UnreachableScreen';

/**
 * The web's one session gate, mounted once per route group by the group's layout. `signed-in` means
 * a settled session WITH a company. Nothing renders while the store is still asking who the cookies
 * belong to, and the door stays mounted through the sign-in beat so "You are in" is read before the
 * home opens. Whether this group keeps its visitor is `useSessionGate`'s; the web's own part is the
 * route each landing maps to (`ROUTE_OF`).
 *
 * A visitor the signed-in group turns away has their address kept, and the door sends them back to
 * it once they are in. One who was inside and left is not followed: after a sign-out the
 * next person in this tab starts at their own home. One whose login was lost is: they alone come
 * back to where they were.
 *
 * A signed-in person with no company belongs to no page here: the signed-in group draws them the
 * home, where they can sign out, on whichever address is open. One whose company removed them is
 * told so there.
 */
export function SessionGate({ need, children }: { need: GateNeed; children: ReactNode }) {
  const { unreachable, landing, leaves, opensTheLink, insideId, lostId } = useSessionGate(need);
  const router = useRouter();
  const t = useTranslate();
  const noCompany = need === 'signed-in' && landing === 'company-step';
  const sendTo = landing === 'wait' || noCompany || !leaves ? null : ROUTE_OF[landing];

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
  if (need === 'signed-in' && landing === 'access-removed') return <AccessRemovedScreen />;
  return noCompany ? <HomeScreen /> : children;
}
