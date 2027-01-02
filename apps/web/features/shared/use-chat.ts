'use client';
import { useCallback } from 'react';

/**
 * Opens a chat with the words in it already. Nothing is sent: the person reads it and presses send. Without
 * a number the chat app asks to whom.
 */
export function useChat(): (phoneE164: string | null, text: string) => void {
  return useCallback((phoneE164: string | null, text: string) => {
    const number = phoneE164?.replace('+', '') ?? '';
    window.open(`https://wa.me/${number}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  }, []);
}
