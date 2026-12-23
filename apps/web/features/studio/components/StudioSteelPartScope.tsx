'use client';
import { PART_SCOPES, type PartScope, type SizedPart } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { SegmentedControl } from '@raylinea/ui';

/**
 * What a sheet that changes a part changes: *This leg · This row · All 11 rows*,
 * pinned above Undo and Done, as wide as the sheet. It starts on the part tapped and is never
 * remembered; the sheet's data offers *All* only where it reaches more than the one row. On *All*, the
 * line under it says how many rows keep a change of their own (`M08`, "1 row keeps yours"): the
 * switch's words stay short enough to fit.
 */
export function StudioSteelPartScope({
  scopes,
  scope,
  part = 'leg',
  rows,
  keep,
  words,
  onScope,
}: {
  scopes: readonly PartScope[];
  scope: PartScope;
  /** The part *This part* names: "This leg", "This rafter". */
  part?: SizedPart;
  /** The rows *All* changes, and those of them that keep their own. */
  rows: number;
  keep: number;
  words: Pick<StudioCanvasWords['steel']['hand'], 'scope' | 'scopeName' | 'keeps'>;
  onScope: (scope: PartScope) => void;
}) {
  return (
    <div className="hg-steel-leg-scope">
      <SegmentedControl
        ariaLabel={words.scopeName}
        value={scope}
        fill
        options={scopes.map((one) => ({ value: one, label: words.scope(one, rows, part) }))}
        onChange={(value) => {
          const picked = PART_SCOPES.find((one) => one === value);
          if (picked !== undefined) onScope(picked);
        }}
      />
      {scope === 'all' && keep > 0 ? (
        <span className="hg-steel-leg-keeps">{words.keeps(keep)}</span>
      ) : null}
    </div>
  );
}
