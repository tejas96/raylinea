import type { FrameLend, FrameSetup } from '@raylinea/contracts';

/** `device`: light or dark as the person's own device. */
export type StudioTheme = NonNullable<FrameSetup['theme']> | 'device';

/**
 * Why there is no token. `signed-out`: the person is not signed in to your product. `no-right`: they may
 * not use the studio. `not-now`: your server did not answer; the studio asks again, and nothing is lost.
 */
export type NoToken = Extract<FrameLend, { kind: 'no-token' }>['why'];

/** Where the person goes: to the deal they worked on (`dealId` is the studio's own id of it), or to your start page. */
export type StudioExit = { readonly to: 'deal'; readonly dealId: string } | { readonly to: 'home' };

/**
 * `yes`: close the studio. `stay`: the person wants to go on. `no-answer`: the studio did not reply, so
 * you decide.
 */
export type CanLeave = 'yes' | 'stay' | 'no-answer';

export interface StudioOptions {
  /** Where the studio is, as `https://studio.example`. */
  readonly address: string;
  /** The page to open, as `/proposals`, `/designs/<id>`, or what `onPage` gave. */
  readonly page: string;
  /** A token for the person signed in now, from your server, or why there is none. Called again as one lapses. */
  readonly lend: () => Promise<string>;
  /** Left out: `device`. */
  readonly theme?: StudioTheme;
  /** What a screen reader calls the frame, in the person's language. Left out: `Studio`. */
  readonly title?: string;
  /**
   * The person pressed × or a way back, and was already asked about unsaved work: show your page. Left
   * out, the studio leads to its own list of proposals.
   */
  readonly onExit?: (exit: StudioExit) => void;
  /** The person moved to another page of the studio. Keep it, and open it again after a reload. */
  readonly onPage?: (page: string) => void;
}

/** One opened studio, for one person. Another person signed in: close it, and open a new one. */
export interface StudioFrame {
  setTheme(theme: StudioTheme): void;
  /** Ask before you close the studio yourself. It can take as long as the person needs to answer. */
  canLeave(): Promise<CanLeave>;
  /** Takes the studio off your page. */
  close(): void;
}
