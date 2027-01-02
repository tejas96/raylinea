'use client';
import { useElsewhere } from '@raylinea/data/react';
import { DoorFrame } from '@raylinea/ui';
import { type ReactNode, useEffect, useState } from 'react';
import { LanguagePicker } from './LanguagePicker';
import { PanelContext } from './panel-context';

/** Stays from one page of the door to the next, so the sun rises once. */
export function DoorLayout({ children }: { children: ReactNode }) {
  const [isLaid, setLaid] = useState(true);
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
