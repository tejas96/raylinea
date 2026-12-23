'use client';
import { SettingsList } from '@raylinea/ui';
import type { ReactNode } from 'react';
import { useIsFocusScreen } from '../../lib/focus-screen';
import { useSettingsList } from './hooks/use-settings-list';
import './settings.css';

/**
 * Every settings page behind `More` at the shell's desktop width stands beside the person's settings
 * list — the `side` form, the page in view marked — so a person moves between settings pages
 * without a way back (*More: the settings list*), as OneOhm's settings do; the
 * sidebar keeps only the work and *Settings*. The list page itself is the list; a person whose list
 * holds one row gets no side list; below the desktop width a page stands alone, as the phone's do.
 */
export function SettingsLayout({ children }: { children: ReactNode }) {
  const { list, person, open, first, openedRow, shownSegment } = useSettingsList();
  const focus = useIsFocusScreen();
  // A focus screen (Proposal defaults) stands alone: no side list beside it.
  if (focus || shownSegment === null || first === null) return children;
  return (
    <div className="hg-settings-page">
      <div className="hg-settings-page-side">
        <SettingsList
          form="side"
          title={list.title}
          person={person}
          groups={list.groups}
          onOpen={open}
          current={openedRow(shownSegment) ?? undefined}
        />
      </div>
      <div className="hg-settings-page-content">{children}</div>
    </div>
  );
}
