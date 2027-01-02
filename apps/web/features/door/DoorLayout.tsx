'use client';
import { useElsewhere } from '@raylinea/data/react';
import { DoorFrame } from '@raylinea/ui';
import { usePathname } from 'next/navigation';
import { type ReactNode, useEffect, useState } from 'react';
import { LanguagePicker } from './LanguagePicker';
import { PanelContext } from './panel-context';

const WITHOUT_PANEL: readonly string[] = ['/sign-up', '/new-company'];

/** Stays from one page of the door to the next, so the sun rises once. */
export function DoorLayout({ children }: { children: ReactNode }) {
  const path = usePathname();
  // Two pages of the door have no panel. Each says so itself, and only after the first picture.
  const [isLaid, setLaid] = useState(!WITHOUT_PANEL.includes(path));
  const elsewhere = useElsewhere();
  // Somebody came or went in another window: a page of the door is always for who is here now.
  useEffect(() => void elsewhere?.follow(), [elsewhere]);
  return (
    <PanelContext value={setLaid}>
      <DoorFrame hasPanel={isLaid} foot={<LanguagePicker />}>
        {children}
      </DoorFrame>
    </PanelContext>
  );
}
