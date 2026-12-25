'use client';
import type { BomShown, ResultScreen } from '@raylinea/data/react';
import type { Bom, BomGroupName } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { IconButton, ShellGlyph } from '@raylinea/ui';
import { type Ref, useState } from 'react';
import { useBomFigures } from '../hooks/use-bom-figures';
import { BomGroupList, BomGroupRows } from './StudioBomGroup';
import { type FootUndo, StudioFootUndo } from './StudioFootUndo';
import { ResultBomNote } from './StudioResultNote';
import { Working } from './StudioSteelTile';

/** The ten groups: a table on a laptop, blocks on a phone. A group a person closed stays closed while the counts change. */
function BomGroups({
  bom,
  words,
  phone,
}: {
  bom: Bom;
  words: StudioCanvasWords['bom'];
  phone: boolean;
}) {
  const say = useBomFigures();
  const [closed, setClosed] = useState<ReadonlySet<BomGroupName>>(() => new Set());
  const onToggle = (group: BomGroupName) =>
    setClosed((was) => {
      const next = new Set(was);
      if (!next.delete(group)) next.add(group);
      return next;
    });
  const factsOf = (group: Bom['groups'][number]) => ({
    ...{ group, words, say, onToggle },
    closed: closed.has(group.group),
  });
  if (phone) {
    return bom.groups.map((group) => <BomGroupList key={group.group} {...factsOf(group)} />);
  }
  const { item, qty, wastage, order, unit } = words.head;
  return (
    <table className="hg-bom-table">
      <thead>
        <tr>
          <td />
          <th scope="col">{item}</th>
          <th scope="col" data-of="count">
            {qty}
          </th>
          <th scope="col" data-of="count">
            {wastage}
          </th>
          <th scope="col" data-of="count">
            {order}
          </th>
          <th scope="col">{unit}</th>
        </tr>
      </thead>
      {bom.groups.map((group) => (
        <BomGroupRows key={group.group} {...factsOf(group)} />
      ))}
    </table>
  );
}

/**
 * The BOM: everything to buy for the design, counted from what the steps before worked out, with what is
 * bought more than the drawing needs. What it leaves out stands on top. It covers the house, so the camera
 * keeps its view under it.
 */
export function StudioBomWindow({
  list,
  moves,
  undo,
  words,
  phone,
  footRef,
}: {
  list: BomShown;
  moves: ResultScreen['moves'];
  /** `null` for a person who may only look. */
  undo: FootUndo | null;
  words: StudioCanvasWords;
  phone: boolean;
  footRef: Ref<HTMLElement> | null;
}) {
  const { bom, coming, notes } = list;
  const { bom: own } = words;
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card hg-bom"
      data-part="bom"
      aria-label={own.title}
    >
      <div className="hg-panels-head hg-bom-head">
        <h2>{own.title}</h2>
        {undo === null ? null : <StudioFootUndo undo={undo} />}
        <IconButton label={words.closeCard} variant="ghost" onClick={moves.closeBom}>
          <ShellGlyph name="close" size="md" />
        </IconButton>
      </div>
      <div className="hg-bom-body">
        {notes.map((note) => (
          <ResultBomNote key={`${note.kind}|${note.step}`} {...{ note, words, moves }} />
        ))}
        {bom === null ? (
          <p className="hg-bom-wait" role="status">
            <Working now />
            {own.counting}
          </p>
        ) : (
          <BomGroups bom={bom} words={own} phone={phone} />
        )}
      </div>
      {bom === null ? null : (
        <p className="hg-bom-foot" aria-live="polite" aria-busy={coming}>
          {own.items(bom.items)}
          {coming ? <Working /> : null}
        </p>
      )}
    </section>
  );
}
