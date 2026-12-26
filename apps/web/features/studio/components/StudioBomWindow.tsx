'use client';
import type { BomMoves, BomShown, ResultScreen } from '@raylinea/data/react';
import type { BomGroupName, MeasurementSystem, ShownBom, ShownGroup } from '@raylinea/domain';
import type { BomFigures, StudioCanvasWords } from '@raylinea/i18n';
import { Pressable } from '@raylinea/ui';
import { type Ref, useState } from 'react';
import { useBomFigures } from '../hooks/use-bom-figures';
import { StudioBomAdd } from './StudioBomAdd';
import { StudioBomCard } from './StudioBomCard';
import { BomGroupList, BomGroupRows } from './StudioBomGroup';
import { BomToolsAt } from './StudioBomTools';
import type { FootUndo } from './StudioFootUndo';
import { ResultBomNote } from './StudioResultNote';
import { Working } from './StudioSteelTile';

interface ListFacts {
  readonly list: BomShown;
  readonly acts: BomMoves;
  readonly words: StudioCanvasWords['bom'];
  readonly say: BomFigures;
  readonly phone: boolean;
}

/** The groups that stand in the list: a person who may change it sees all ten, to add to any of them. */
function groupsIn({ groups }: ShownBom, { onlyByHand, may }: BomShown): readonly ShownGroup[] {
  if (may && !onlyByHand) return groups;
  return groups
    .map(({ group, lines }) => ({
      ...{ group, offers: [] },
      lines: onlyByHand ? lines.filter((line) => line.byHand) : lines,
    }))
    .filter(({ lines }) => lines.length > 0);
}

/** The ten groups: a table on a laptop, blocks on a phone. A group a person closed stays closed while the counts change. */
function BomGroups({ list, bom, acts, words, say, phone }: ListFacts & { bom: ShownBom }) {
  const [closed, setClosed] = useState<ReadonlySet<BomGroupName>>(() => new Set());
  const onToggle = (group: BomGroupName) =>
    setClosed((was) => {
      const next = new Set(was);
      if (!next.delete(group)) next.add(group);
      return next;
    });
  const { may, onlyByHand } = list;
  const groups = groupsIn(bom, list).map((group) => ({
    ...{ group, words, say, may, acts, onToggle: onlyByHand ? null : onToggle },
    closed: !onlyByHand && closed.has(group.group),
  }));
  if (phone) return groups.map((facts) => <BomGroupList key={facts.group.group} {...facts} />);
  const { item, qty, wastage, order, unit, make, note } = words.head;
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
          <th scope="col">{make}</th>
          <th scope="col">{note}</th>
        </tr>
      </thead>
      {groups.map((facts) => (
        <BomGroupRows key={facts.group.group} {...facts} />
      ))}
    </table>
  );
}

/** How many a person changed, and the way to see only those, or all again. */
function ByHand({
  list,
  bom,
  acts,
  words,
}: Pick<ListFacts, 'list' | 'acts' | 'words'> & { bom: ShownBom }) {
  if (bom.byHand === 0) return null;
  const said = words.change.byHand(bom.byHand);
  const { onlyByHand } = list;
  return (
    <span className="hg-bom-hand">
      {onlyByHand ? <span>{said}</span> : null}
      <Pressable className="hg-studio-link" onPress={() => acts.showByHand(!onlyByHand)}>
        {onlyByHand ? words.change.showAll(bom.items) : said}
      </Pressable>
    </span>
  );
}

/**
 * The BOM: everything to buy for the design, counted from what the steps before worked out, with what a
 * person changed on top. What it leaves out stands over it. It covers the house, so the camera keeps its view
 * under it. An open line, or a new item, stands over the list: beside it on a laptop, on all of it on a phone.
 */
export function StudioBomWindow({
  list,
  moves,
  acts,
  tools,
  words,
  units,
  phone,
  footRef,
}: {
  list: BomShown;
  moves: ResultScreen['moves'];
  acts: BomMoves;
  tools: FootUndo | null;
  words: StudioCanvasWords;
  units: MeasurementSystem;
  phone: boolean;
  footRef: Ref<HTMLElement> | null;
}) {
  const say = useBomFigures();
  const { bom, coming, counting, notes, card, adding } = list;
  const { bom: own } = words;
  const over = card !== null || adding !== null;
  const facts = { list, words, say, moves, acts, tools };
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card hg-bom"
      data-part="bom"
      aria-label={own.title}
    >
      <div className="hg-bom-page" inert={(over && phone) || counting}>
        <div className="hg-panels-head hg-bom-head">
          <h2 tabIndex={-1}>{own.title}</h2>
          {bom === null ? null : <ByHand {...{ list, bom, words: own, acts }} />}
          <BomToolsAt {...{ list, words, say, tools }} said={!over} onClose={moves.closeBom} />
        </div>
        <div className="hg-bom-body">
          {notes.map((note) => (
            <ResultBomNote key={`${note.kind}|${note.step}`} {...{ note, words, units, moves }} />
          ))}
          {bom === null ? (
            <p className="hg-bom-wait" role="status">
              <Working now />
              {own.counting}
            </p>
          ) : (
            <BomGroups {...{ list, bom, say, phone, words: own, acts }} />
          )}
        </div>
        {bom === null ? null : (
          <p className="hg-bom-foot" aria-live="polite" aria-busy={coming}>
            {own.items(bom.items)}
            {coming ? <Working /> : null}
          </p>
        )}
      </div>
      {card === null ? null : <StudioBomCard key={card.line.key} {...facts} card={card} />}
      {adding === null || bom === null ? null : (
        <StudioBomAdd key={adding} {...facts} bom={bom} group={adding} />
      )}
    </section>
  );
}
