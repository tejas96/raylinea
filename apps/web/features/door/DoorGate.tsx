'use client';
import type { Me } from '@raylinea/contracts';
import { useMe } from '@raylinea/data/react';
import type { ReactNode } from 'react';
import { doorFor, GoTo } from '../shared';
import { useNext } from './door-params';

/** A page for a visitor. Somebody who is in goes on: to the page they asked for, or to what is missing. */
export function ForVisitor({ children }: { children: ReactNode }) {
  const me = useMe();
  const next = useNext();
  if (me.kind !== 'ready' || me.value === null) return children;
  return <GoTo href={doorFor(me.value, next) ?? next} />;
}

interface ForPersonProps {
  /** The address of this page: a person who must pass another one first goes there. */
  readonly at: '/new-password' | '/choose-company' | '/new-company';
  readonly children: (me: Me) => ReactNode;
}

/** A page for somebody who signed in and has one more thing to do. A visitor goes to sign in. */
export function ForPerson({ at, children }: ForPersonProps) {
  const me = useMe();
  if (me.kind !== 'ready') return null;
  const door = doorFor(me.value, at);
  if (me.value === null || door === '/new-password') {
    return door === at && me.value !== null ? children(me.value) : <GoTo href={door ?? '/'} />;
  }
  return at === '/new-password' ? <GoTo href="/" /> : children(me.value);
}
