'use client';
import { useShell } from '@raylinea/data/react';
import { onItsWayWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { notFound } from 'next/navigation';
import { ComingPage } from './components/ComingPage';
import { DOOR_PATH } from './constants';

/**
 * A door the shell opens before its module's screen exists — inside the same shell, so no control
 * is dead and the rail still leads home. It says what the module will do (`OnItsWay`). Only a door
 * this person's shell offers opens (`useShell`'s `doors`); any other path is not found. A
 * module's own route replaces its door.
 */
export function PlaceholderScreen({ path }: { path: string }) {
  const t = useTranslate();
  const shell = useShell();
  const door = shell.doors.find((offered) => DOOR_PATH[offered] === `/${path}`);
  if (door === undefined || door === 'more') notFound();
  return <ComingPage words={onItsWayWords(t, door)} />;
}
