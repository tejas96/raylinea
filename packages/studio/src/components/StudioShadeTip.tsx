'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { SunShade, SunShadeShown } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Pressable, ShellGlyph, useFormat } from '@raylinea/ui';
import { memo, type ReactNode, useEffect, useLayoutEffect, useRef } from 'react';
import { usePressAway } from '../hooks/use-press-away';

/** The row while its times are on their way: it stays in its place, and a press does nothing. */
const NOTHING = () => {};

/**
 * Row 3, the shade line (board frames 3, 8 and 9), shown on demand from the info button: whose
 * shade it is and when, on the day picked. While the site data is on its way it says so, never an
 * empty row; where the data did not come, a tap asks again.
 */
export const ShadeLine = memo(function ShadeLine({
  shade,
  doubt,
  nearby,
  roof,
  words,
  onRetry,
}: {
  shade: Exclude<SunShadeShown, { kind: 'none' }>;
  /** The height map stands far from the roof: what the sheet says of it, spoken here; else `null`. */
  doubt: TranslatedText | null;
  /** The times count neighbours and trees this view does not draw: the line says so; else `false`. */
  nearby: boolean;
  /** The roof the shade is read for, as its sheet names it. */
  roof: TranslatedText;
  words: StudioCanvasWords;
  onRetry: () => void;
}) {
  const format = useFormat();
  // One button through every state, so the keyboard's focus stays on the row when a retry turns it
  // to loading and then to the shade times.
  if (shade.kind !== 'known') {
    const failed = shade.kind === 'failed';
    return (
      <Pressable
        className="hg-time-shade-line"
        accessibilityRole="button"
        accessibilityState={failed ? {} : { busy: true, disabled: true }}
        onPress={failed ? onRetry : NOTHING}
      >
        <span className="hg-time-shade-words">
          {words.sunChartWait(shade.kind)}
          {failed ? <span className="hg-spoken-only">{words.tryAgain}</span> : null}
        </span>
        {failed ? <ShellGlyph name="retry" size="sm" tone="current" /> : null}
      </Pressable>
    );
  }
  const timesOf = (stretches: readonly SunShade[]) =>
    stretches.map((stretch) => `${format.time(stretch.from.hhmm)}–${format.time(stretch.to.hhmm)}`);
  return (
    <p className="hg-time-shade-line">
      {/* The height map stands far from this roof (D3): the shade is in doubt, and the chart says why. */}
      {doubt === null ? null : <ShellGlyph name="alert-triangle" size="sm" tone="current" />}
      <span className="hg-time-shade-words">
        {words.sunShadeOf(roof, timesOf(shade.part), timesOf(shade.whole))}
        {doubt === null ? null : <span className="hg-spoken-only">{doubt}</span>}
        {nearby && shade.part.length > 0 ? (
          <span className="hg-time-shade-near">{words.sunShadeNearby}</span>
        ) : null}
      </span>
    </p>
  );
});

/** Lines the tip's end up with the info button's, so its point marks the button. */
function placeOverInfo(tip: HTMLElement): void {
  const strip = tip.offsetParent;
  const info = strip?.querySelector('.hg-time-info');
  if (!(strip instanceof HTMLElement) || !(info instanceof HTMLElement)) return;
  const off = strip.getBoundingClientRect().right - info.getBoundingClientRect().right;
  tip.style.insetInlineEnd = `${Math.max(0, off)}px`;
}

/**
 * The shade times as a small popover over the info button: a press outside it, Esc, or the info
 * button again puts it away; a press on the scene only puts it away. A read that failed shows here
 * too while not `open`, with its retry: then nothing outside puts it away.
 */
export function ShadeTip({
  open,
  onAway,
  children,
}: {
  open: boolean;
  onAway: () => void;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  // It stands over the info button, its point on it: placed again after every render (another
  // day's words move the button) and as the strip resizes.
  useLayoutEffect(() => {
    if (box.current !== null) placeOverInfo(box.current);
  });
  useLayoutEffect(() => {
    const tip = box.current;
    const strip = tip?.offsetParent;
    if (tip === null || !(strip instanceof HTMLElement)) return;
    const sized = new ResizeObserver(() => placeOverInfo(tip));
    sized.observe(strip);
    return () => sized.disconnect();
  }, []);
  usePressAway(box, open, onAway, '.hg-time-info', '.hg-studio-scene');
  // Esc in the strip puts away the popover alone: marked as taken, the studio's own Esc (which
  // closes the sun) leaves it. Esc in another part (a field, a sheet) stays that part's.
  useEffect(() => {
    if (!open) return;
    const key = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      const at = document.activeElement;
      const inStrip =
        at === null || at === document.body || box.current?.closest('.hg-time-strip')?.contains(at);
      if (!inStrip) return;
      event.preventDefault();
      onAway();
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [open, onAway]);
  return (
    <div ref={box} className="hg-time-tip" role="status">
      {children}
    </div>
  );
}
