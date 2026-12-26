import { useSession } from '@raylinea/data/react';
import { CommonActions } from '@react-navigation/native';
import { useEffect, useRef } from 'react';
import { useNavigationLanding } from './phase';
import { navigationRef } from './ref';

/** The page over the tabs that a person had in front, and what it was opened with. */
interface Page {
  readonly name: string;
  readonly params: object | undefined;
}

/**
 * The page a lost login closed, held for its own person until they are back. Kept outside the
 * component for the reason the navigator's own place is (`index.tsx`).
 */
let waiting: { readonly who: string; readonly page: Page } | null = null;

/** The page in front; `null` on the tabs, which open on Home. */
function pageInFront(): Page | null {
  const state = navigationRef.isReady() ? navigationRef.getRootState() : undefined;
  if (state === undefined || state.index === 0) return null;
  const route = state.routes[state.index];
  return route === undefined ? null : { name: route.name, params: route.params };
}

/**
 * Takes a person whose login was lost back to the page they were on, once they sign in again. One
 * who signed out by hand, and anyone else who signs in on this phone, opens on Home.
 */
export function WayBack() {
  const { user, lost } = useSession();
  const inside = useNavigationLanding() === 'home';
  const who = user?.id ?? null;
  const lostId = lost?.userId ?? null;
  const front = useRef<Page | null>(null);

  useEffect(() => {
    if (!inside) return;
    const seen = () => {
      front.current = pageInFront();
    };
    seen();
    return navigationRef.addListener('state', seen);
  }, [inside]);

  useEffect(() => {
    if (lostId !== null && front.current !== null) waiting = { who: lostId, page: front.current };
  }, [lostId]);

  useEffect(() => {
    if (!inside || waiting === null) return;
    const { page, who: whose } = waiting;
    waiting = null;
    if (whose === who) navigationRef.dispatch(CommonActions.navigate(page.name, page.params));
  }, [inside, who]);
  return null;
}
