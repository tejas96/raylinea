'use client';
import { useSettingsScreen } from '@raylinea/data/react';
import { isComingRow, onItsWayWords, SHELL, settingsRowName } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { notFound } from 'next/navigation';
import { ComingPage, EmptyShellPage } from '../shell';

/**
 * A settings row's screen before it exists — inside the same shell, so no row is dead, as the
 * shell's doors are (`PlaceholderScreen`); a row still to come says what it will do (`OnItsWay`). Only a row this person's presets open opens
 * (`useSettingsScreen`'s `openedRow`); any other address is not found. A screen's own
 * route replaces it.
 */
export function SettingsRowScreen({ segment }: { segment: string }) {
  const t = useTranslate();
  const row = useSettingsScreen().openedRow(segment);
  if (row === null) notFound();
  if (isComingRow(row)) return <ComingPage words={onItsWayWords(t, row)} />;
  return <EmptyShellPage title={settingsRowName(t, row)} description={t(SHELL.comingLater)} />;
}
