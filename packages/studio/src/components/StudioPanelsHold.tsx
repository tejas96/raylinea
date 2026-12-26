import type { KnownHold } from '@raylinea/domain';

/** Each hold as a small drawing: the roof's line, the tilted panel over it, and what stands between. */
const DRAWN: Readonly<Record<KnownHold, readonly { readonly d: string; readonly look: string }[]>> =
  {
    blocks: [
      { d: 'M3 20h28', look: 'line' },
      { d: 'M8 9.5 25 4', look: 'panel' },
      { d: 'M10 10v6M23 5v11', look: 'line' },
      { d: 'M7 16h6v3.4H7zM20 16h6v3.4h-6z', look: 'solid' },
    ],
    bolted: [
      { d: 'M3 15.5h28', look: 'line' },
      { d: 'M8 10.5 25 5.5', look: 'panel' },
      { d: 'M10 11v10M23 6.5V21', look: 'line' },
      { d: 'M7.6 15.5h4.8M20.6 15.5h4.8', look: 'panel' },
    ],
    walk_under: [
      { d: 'M3 20h28', look: 'line' },
      { d: 'M8 9 25 4', look: 'panel' },
      { d: 'M10 9v11M23 5v15', look: 'line' },
      {
        d: 'M16.5 12.2v4.2m0 0-1.6 3.4m1.6-3.4 1.6 3.4M16.5 10.3v.1',
        look: 'line',
      },
    ],
    weights: [
      { d: 'M3 20h28', look: 'line' },
      { d: 'M7 15 26 12', look: 'panel' },
      { d: 'M5 16.4h9v3h-9zM19 15.4h9v4h-9z', look: 'solid' },
    ],
    flat_on: [
      { d: 'M3 18 31 8', look: 'line' },
      { d: 'M9 13.6 26 7.5', look: 'panel' },
    ],
  };

/** How a roof holds its panels, drawn: a word stands beside it, so it is silent. */
export function StudioPanelsHold({ hold }: { hold: KnownHold }) {
  return (
    <svg className="hg-panels-hold" width="30" height="20" viewBox="0 0 34 22" aria-hidden="true">
      {DRAWN[hold].map(({ d, look }) => (
        <path key={d} d={d} data-look={look} />
      ))}
    </svg>
  );
}
