'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { EnergyFigures } from '@raylinea/data/react';
import { useFormat } from '@raylinea/ui';
import type { CSSProperties } from 'react';

/**
 * The year month by month. On a laptop each month says its number; on a phone, where twelve have no room, the
 * best and the worst do, and the others are spoken.
 */
export function StudioEnergyMonths({
  months: { kwh: months, lines },
  title,
  phone,
}: {
  months: NonNullable<EnergyFigures['months']>;
  title: TranslatedText;
  phone: boolean;
}) {
  const format = useFormat();
  const [long, short] = [format.monthNames('long'), format.monthNames(phone ? 'narrow' : 'short')];
  const [most, least] = [Math.max(...months), Math.min(...months)];
  const [best, worst] = [months.indexOf(most), months.indexOf(least)];
  const share = (value: number) => (most === 0 ? 0 : value / most);
  return (
    <div className="hg-energy-months">
      <h3 id="hg-energy-months">{title}</h3>
      <div className="hg-energy-chart">
        <div className="hg-energy-lines" aria-hidden>
          {lines.map((line) => (
            <span key={line} style={{ '--at': share(line) } as CSSProperties}>
              {format.number(line)}
            </span>
          ))}
        </div>
        <ol aria-labelledby="hg-energy-months">
          {months.map((kwh, at) => (
            <li key={long[at]} style={{ '--at': share(kwh) } as CSSProperties}>
              <span className="hg-spoken-only">{long[at]}</span>
              <span className="hg-energy-bar">
                <b data-said={!phone || at === best || at === worst}>{format.number(kwh)}</b>
              </span>
              <span aria-hidden>{short[at]}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
