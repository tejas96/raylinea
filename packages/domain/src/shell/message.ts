/**
 * A passing message on a screen — a toast, a bar at the bottom: how much it matters, which of
 * several shows, and how long one that only reports stays before it goes by itself.
 */

/** Worst first: when two messages are there at once, the worse one shows. */
export const MESSAGE_TONES = ['error', 'warning', 'info'] as const;
export type MessageTone = (typeof MESSAGE_TONES)[number];

/** How long a message that only reports stays before it goes by itself. */
export const MESSAGE_DWELL_MS = 4000;

/**
 * The one message to show: the worst; of two as bad, one that asks (a question, a choice) before
 * one that only reports; else the first given. `null` with none.
 */
export function worstMessage<M extends { readonly tone: MessageTone; readonly asks?: boolean }>(
  messages: readonly M[],
): M | null {
  const rank = (message: M) => MESSAGE_TONES.indexOf(message.tone) * 2 + (message.asks ? 0 : 1);
  let worst: M | null = null;
  for (const message of messages) {
    if (worst === null || rank(message) < rank(worst)) worst = message;
  }
  return worst;
}

/**
 * A message goes by itself only when it reports: information with no act and no choice, or whose
 * act is also on the screen elsewhere (Adjust is in the Picture menu). A warning, an error, or one
 * that asks stays until it is fixed or closed.
 */
export function goesByItself(tone: MessageTone, asks: boolean, actElsewhere = false): boolean {
  return tone === 'info' && (!asks || actElsewhere);
}
