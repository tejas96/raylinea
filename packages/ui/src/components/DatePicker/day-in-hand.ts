/** Where the keyboard lands: the calendar's one tab stop among its days (the one chosen, else today). */
export function dayInHand(calendar: HTMLElement | null): HTMLElement | true {
  return calendar?.querySelector<HTMLElement>('[role="grid"] button[tabindex="0"]') ?? true;
}
