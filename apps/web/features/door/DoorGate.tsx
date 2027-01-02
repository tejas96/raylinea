'use client';
import type { Me } from '@raylinea/contracts';
import { useMe } from '@raylinea/data/react';
import { type ReactNode, useEffect, useRef } from 'react';
import { GoTo, useDoorFor } from '../shared';
import { DoorRead } from './DoorRead';
import { useAsked } from './door-params';

/** A page for a visitor. Somebody who is in goes on: to the page they asked for, or to what is missing. */
export function ForVisitor({ children }: { children: ReactNode }) {
  const me = useMe();
  const { next } = useAsked();
  const doorFor = useDoorFor(next ?? '/');
  const isVisitor = me.kind === 'ready' && me.value === null;
  /** Who signed in on this page just now, and not somebody who comes by with a session. */
  const wasVisitor = useRef(false);
  useEffect(() => {
    if (isVisitor) wasVisitor.current = true;
  }, [isVisitor]);
  if (me.kind !== 'ready' || me.value === null) return children;
  if (next === null) return null;
  // With more than one company the day begins with the question which one; an asked page knows its own.
  if (wasVisitor.current && next === '/' && me.value.companies.length > 1) {
    return <GoTo href={me.value.mustChoosePassword ? '/new-password' : '/choose-company'} />;
  }
  const door = doorFor(me.value);
  // Somebody in no company is invited into one: they need not open their own first.
  const isInvited = next.startsWith('/invite#') && door !== '/new-password';
  return <GoTo href={isInvited ? next : (door ?? next)} />;
}

interface ForPersonProps {
  /** The address of this page: a person who must pass another one first goes there. */
  readonly at: '/new-password' | '/choose-company' | '/new-company';
  readonly children: (me: Me) => ReactNode;
}

/** A page for somebody who signed in and has one more thing to do. A visitor goes to sign in. */
export function ForPerson({ at, children }: ForPersonProps) {
  const me = useMe();
  const doorFor = useDoorFor(at);
  return (
    <DoorRead read={me}>
      {(person) => {
        const door = doorFor(person);
        if (person === null || door === '/new-password') {
          return person !== null && door === at ? children(person) : <GoTo href={door ?? '/'} />;
        }
        return at === '/new-password' ? <GoTo href="/" /> : children(person);
      }}
    </DoorRead>
  );
}
