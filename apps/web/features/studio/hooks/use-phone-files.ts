'use client';
import { useSyncExternalStore } from 'react';
import { filesFromPhone, filesInPhone, inPhoneWebView } from '../../../lib/web-view-host';

const listen = (onChange: () => void) =>
  inPhoneWebView() ? filesFromPhone(onChange) : () => undefined;
const takes = () => !inPhoneWebView() || filesInPhone();

/**
 * Whether a file leaves the studio here: a browser saves it itself, and inside the phone app the app does, where
 * it is new enough to say so. Asked as the studio opens, so the answer is there before the BOM.
 */
export const useFilesLeave = (): boolean => useSyncExternalStore(listen, takes, takes);
