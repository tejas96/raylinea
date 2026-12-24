'use client';
import { useEffect, useInsertionEffect, useRef } from 'react';
import {
  backFromPhone,
  inPhoneWebView,
  leaveAskFromPhone,
  unsentToPhone,
} from '../../../lib/web-view-host';

/**
 * Inside the phone app's web view, the system back comes to this page (a platform adapter): it runs
 * `onBack`, which closes the top thing open before it leaves. Outside the phone it does nothing.
 */
export function usePhoneBack(onBack: () => void): void {
  const back = () => onBack();
  const backNow = useRef(back);
  useInsertionEffect(() => {
    backNow.current = back;
  });
  useEffect(() => {
    if (!inPhoneWebView()) return;
    return backFromPhone(() => backNow.current());
  }, []);
}

/**
 * Inside the phone app's web view, the phone holds its swipe-back while `held`: a swipe then comes
 * here as `onSwipe`, for the page to close what stands over the studio or to ask before it leaves.
 */
export function usePhoneSwipe(held: boolean, onSwipe: () => void): void {
  const swipe = () => onSwipe();
  const swipeNow = useRef(swipe);
  useInsertionEffect(() => {
    swipeNow.current = swipe;
  });
  useEffect(() => {
    if (inPhoneWebView()) unsentToPhone(held);
  }, [held]);
  useEffect(() => {
    if (!inPhoneWebView()) return;
    return leaveAskFromPhone(() => swipeNow.current());
  }, []);
}
