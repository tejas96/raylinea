/** Per-screen first-run state, persisted under its own key and nothing else. */
export interface CoachMarksState {
  open: boolean;
  seen: boolean;
  /** Records the dismissal under `hg.coachmark.<id>` — shown once, dismissed forever. */
  dismiss: () => void;
  /** Reopens on demand. This is what the Help menu calls. */
  replay: () => void;
}

export interface CoachMarksOptions {
  enabled?: boolean;
}

/** The one storage key shape. Only ever this component's own key, never anything else's. */
export function coachMarkKey(id: string): string {
  return `hg.coachmark.${id}`;
}

/* The inner parts' contracts (Law 7). */
