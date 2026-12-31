'use client';
import type { BomActs, BomShown, ResultScreen } from '@raylinea/data/react';
import type { BomGroupName, MeasurementSystem, ShownBom, ShownGroup } from '@raylinea/domain';
import type { BomFigures, StudioCanvasWords } from '@raylinea/i18n';
import { Pressable } from '@raylinea/ui';
import { Fragment, type Ref, useEffect, useRef, useState } from 'react';
import { useBomFigures } from '../hooks/use-bom-figures';
import { StudioBomAdd } from './StudioBomAdd';
import { StudioBomCard } from './StudioBomCard';
import { BomBosRow, BomGroupList, BomGroupRows } from './StudioBomGroup';
import { BomFirstRates, BomMoneyFacts, BomMoneyFoot } from './StudioBomMoney';
import { BomFootActs } from './StudioBomPapers';
import { StudioBomPrint } from './StudioBomPrint';
import { BomToolsAt } from './StudioBomTools';
import type { FootUndo } from './StudioFootUndo';
import { ResultBomNote } from './StudioResultNote';
import { StudioResultTabs } from './StudioResultTabs';
import { Working } from './StudioSteelTile';

interface ListFacts {
  readonly list: BomShown;
  readonly acts: BomActs;
  readonly words: StudioCanvasWords['bom'];
  readonly say: BomFigures;
  readonly phone: boolean;
}

/** The list goes along with its card, as from one missing rate to the next: the open line is in sight. */
function useOpenInSight(open: string | undefined) {
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open === undefined) return;
    const line = list.current?.querySelector(`[data-line="${CSS.escape(open)}"]`);
    line?.scrollIntoView({ block: 'nearest' });
  }, [open]);
  return list;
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

/** The names of the columns. The money takes the place of the make and the note; with no rate yet, the rate alone. */
function Head({ list: { money }, words }: Pick<ListFacts, 'list' | 'words'>) {
  const { item, qty, wastage, order, unit, make, note } = words.head;
  const { rate, amount, total } = words.money;
  const priced = money?.none === false ? [rate, amount, money.tax.name, total] : [rate];
  return (
    <thead>
      <tr>
        <td />
        <th scope="col">{item}</th>
        {[qty, wastage, order].map((name) => (
          <th key={name} scope="col" data-of="count">
            {name}
          </th>
        ))}
        <th scope="col">{unit}</th>
        {money === null
          ? [make, note].map((name) => (
              <th key={name} scope="col">
                {name}
              </th>
            ))
          : priced.map((name) => (
              <th key={name} scope="col" data-of="count">
                {name}
              </th>
            ))}
      </tr>
    </thead>
  );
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
  const { may, opens, onlyByHand, money } = list;
  const groups = groupsIn(bom, list).map((group) => ({
    ...{ group, words, say, may, opens, money, acts, onToggle: onlyByHand ? null : onToggle },
    closed: !onlyByHand && closed.has(group.group),
  }));
  // Among the changed lines alone a sum of all would say another thing than the list.
  const first =
    money === null || money.none || onlyByHand
      ? undefined
      : groups.find(({ group: { group } }) => money.bosGroups.has(group));
  const Group = phone ? BomGroupList : BomGroupRows;
  const drawn = groups.map((facts) => (
    <Fragment key={facts.group.group}>
      {money !== null && facts === first ? <BomBosRow {...{ money, words, phone }} /> : null}
      <Group {...facts} />
    </Fragment>
  ));
  if (phone) return drawn;
  return (
    <table className="hg-bom-table">
      <Head {...{ list, words }} />
      {drawn}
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

/** What the list costs to buy, or how many items it has. */
function Sums({
  list: { bom, coming, money, notes },
  words,
}: Pick<ListFacts, 'list'> & { words: StudioCanvasWords }) {
  if (bom === null) return null;
  if (money !== null) return <BomMoneyFoot {...{ money, notes, words }} />;
  return (
    <p className="hg-bom-foot" aria-live="polite" aria-busy={coming}>
      {words.bom.items(bom.items)}
      {coming ? <Working /> : null}
    </p>
  );
}

/**
 * The BOM: everything to buy for the design, counted from what the steps before worked out, with what a
 * person changed on top. What it leaves out stands over it. It covers the house, so the camera keeps its view
 * under it. An open line, a new item, or what is to be printed stands over the list: beside it on a laptop, on all
 * of it on a phone.
 */
export function StudioBomWindow({
  list,
  result,
  acts,
  tools,
  words,
  units,
  phone,
  footRef,
}: {
  list: BomShown;
  result: Pick<ResultScreen, 'moves' | 'drawings' | 'approval'>;
  acts: BomActs;
  tools: FootUndo | null;
  words: StudioCanvasWords;
  units: MeasurementSystem;
  phone: boolean;
  footRef: Ref<HTMLElement> | null;
}) {
  const say = useBomFigures();
  const { moves } = result;
  const { bom, counting, notes, card, adding, printing, money } = list;
  const { bom: own } = words;
  const over = card !== null || adding !== null || printing !== null;
  const body = useOpenInSight(card?.line.key);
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
          <h2 tabIndex={-1} className="hg-spoken-only">
            {own.title}
          </h2>
          <StudioResultTabs at="bom" {...{ words, result }} />
          {bom === null ? null : (
            <>
              <ByHand {...{ list, bom, words: own, acts }} />
              <BomMoneyFacts
                {...{ list, words: own, acts }}
                again={words.tryAgain}
                count={bom.items}
              />
            </>
          )}
          <BomToolsAt {...{ list, words, say, tools }} said={!over} onClose={moves.closeBom} />
        </div>
        <div ref={body} className="hg-bom-body">
          {notes.map((note) => (
            <ResultBomNote key={`${note.kind}|${note.step}`} {...{ note, words, units, moves }} />
          ))}
          {money?.none === true && money.mayType ? <BomFirstRates words={own} acts={acts} /> : null}
          {bom === null ? (
            <p className="hg-bom-wait" role="status">
              <Working now />
              {own.counting}
            </p>
          ) : (
            <BomGroups {...{ list, bom, say, phone, words: own, acts }} />
          )}
        </div>
        <div className="hg-bom-end">
          <Sums {...{ list, words }} />
          <BomFootActs {...{ list, acts, words, units }} />
        </div>
      </div>
      {card === null ? null : <StudioBomCard key={card.line.key} {...facts} card={card} />}
      {adding === null || bom === null ? null : (
        <StudioBomAdd key={adding} {...facts} bom={bom} group={adding} />
      )}
      {printing === null ? null : (
        <StudioBomPrint {...facts} {...{ units }} names={result.approval.names} choice={printing} />
      )}
    </section>
  );
}
