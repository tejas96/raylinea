'use client';
import { type UiLanguage, uiLanguageOfTag } from '@raylinea/domain';
import { useState } from 'react';

/**
 * The device's first language where the set holds it, else null — never the source
 * language in its place: the language step tells a person whose device is outside the set that
 * English was chosen for them, and it cannot tell that from an English device. Read once, by the app.
 */
export function useDeviceLanguage(firstTag: () => string | undefined): UiLanguage | null {
  const [device] = useState(() => uiLanguageOfTag(firstTag()));
  return device;
}
