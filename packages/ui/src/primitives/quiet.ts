interface Line {
  readonly saveData?: boolean;
  readonly effectiveType?: string;
}

/** A person who pays for each megabyte, or waits for it: they get what they asked for and no more. */
function isThinLine(): boolean {
  const { connection } = navigator as Navigator & { readonly connection?: Line };
  if (connection === undefined) return false;
  return connection.saveData === true || (connection.effectiveType ?? '4g') !== '4g';
}

/** Does it once the page is there and nothing else goes on. */
export function whenQuiet(act: () => void): void {
  // One browser has no idle moment to ask for.
  const soon = () => {
    if ('requestIdleCallback' in window) window.requestIdleCallback(act);
    else setTimeout(act, 1);
  };
  if (document.readyState === 'complete') soon();
  else window.addEventListener('load', soon, { once: true });
}

/** The same for what nobody has asked for yet: not at all on a thin line. */
export function whenSpare(act: () => void): void {
  if (!isThinLine()) whenQuiet(act);
}
