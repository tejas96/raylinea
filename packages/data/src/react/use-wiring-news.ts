'use client';
import { type StudioWiring, type WiringAir, wiringNewsOf, wiringRenewed } from '@raylinea/domain';
import { useMemo, useState } from 'react';
import type { InverterOffered } from './inverter-kind-of';
import type { PanelsCommit } from './panels-commit';
import type { WiringNewsRead } from './wiring-screen-view';

/** Told once, on the step; the wiring keeps its numbers until a person says yes (`T-M05-006`). */
export function useWiringNews(input: {
  readonly here: boolean;
  readonly editable: boolean;
  readonly wiring: StudioWiring | null;
  readonly air: WiringAir | null;
  readonly models: readonly InverterOffered[] | null;
  readonly commit: PanelsCommit;
}): { readonly news: WiringNewsRead | null; readonly use: () => void; readonly pass: () => void } {
  const { here, editable, wiring, air, models, commit } = input;
  const [passed, setPassed] = useState<string | null>(null);
  const now = useMemo(
    () => ({ air, sheets: new Map((models ?? []).map(({ item, spec }) => [item ?? '', spec])) }),
    [air, models],
  );
  const news = useMemo((): WiringNewsRead | null => {
    const found = !here || !editable || wiring === null ? null : wiringNewsOf(wiring, now);
    if (found === null || wiring === null) return null;
    const { coldC, hotC, sheets } = found;
    const { air: was } = wiring;
    return {
      cold: coldC === null ? null : { nowC: coldC, wasC: was.coldC },
      hot: hotC === null ? null : { nowC: hotC, wasC: was.hotC },
      sheets,
    };
  }, [here, editable, wiring, now]);
  const key = JSON.stringify(news);
  return {
    news: key === passed ? null : news,
    use: () => void commit((document, rules) => wiringRenewed(document, now, rules)),
    pass: () => setPassed(key),
  };
}
