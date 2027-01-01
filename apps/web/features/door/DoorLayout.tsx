'use client';
import { DoorFrame } from '@raylinea/ui';
import { type ReactNode, useState } from 'react';
import { LanguagePicker } from './LanguagePicker';
import { PanelContext } from './panel-context';

/** Stays from one page of the door to the next, so the sun rises once. */
export function DoorLayout({ children }: { children: ReactNode }) {
  const [isLaid, setLaid] = useState(true);
  return (
    <PanelContext value={setLaid}>
      <DoorFrame hasPanel={isLaid} foot={<LanguagePicker />}>
        {children}
      </DoorFrame>
    </PanelContext>
  );
}
