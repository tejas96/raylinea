'use client';
import type { AfterBuildShown, StageSaid, WrittenChange } from '@raylinea/data/react';
import { type BuiltChange, type MeasurementSystem, SITE_CHANGES_MAX } from '@raylinea/domain';
import { drawingFiguresOf } from '@raylinea/i18n';
import { useI18n } from '@raylinea/i18n/react';
import { Button, Pressable, ShellGlyph, type ShellGlyphName } from '@raylinea/ui';
import { type ReactNode, useMemo } from 'react';
import type { ChangesSeen } from '../hooks/use-changes-told';
import { usePageFocus } from '../hooks/use-page-focus';
import type { ApprovalFacts } from './approval-facts';
import { type ChangeDraft, ChangeForm, codesToPick } from './StudioAfterBuildForm';
import { ResultFirstNote, ResultUnreadNote } from './StudioResultNote';
import { Working } from './StudioSteelTile';

/** The page *After the build*, once what the drawings are for is read. */
export interface AfterBuildFacts {
  readonly facts: ApprovalFacts;
  readonly shown: AfterBuildShown;
  readonly now: StageSaid;
}

const GLYPH: Readonly<Record<BuiltChange['what']['is'], ShellGlyphName>> = {
  ...{ table: 'solar-panel', panels: 'solar-panel', roof: 'house', thing: 'package' },
  ...{ steel: 'hammer', steel_round: 'hammer', walkway: 'person-standing', guards: 'shield' },
  ...{ inverter: 'inverter', battery: 'plug-zap', string: 'link', wiring_round: 'bolt' },
  ...{ site: 'pin', values: 'list-number' },
};

/** One line of the page: what it is, its words, and what stands at its end. */
export function BuiltLine({
  glyph,
  title,
  under,
  end,
}: {
  glyph: ShellGlyphName;
  title: string;
  under: string | null;
  end: ReactNode;
}) {
  return (
    <>
      <ShellGlyph name={glyph} size="md" tone="secondary" />
      <span className="hg-approval-said">
        <b>{title}</b>
        {under === null ? null : <small>{under}</small>}
      </span>
      {end}
    </>
  );
}

/** What the design shows of the changes. */
function Drawn({
  changes,
  facts,
  metres,
}: {
  changes: readonly BuiltChange[];
  facts: ApprovalFacts;
  metres: (metres: number) => string;
}) {
  const words = facts.said.words.afterBuild;
  return changes.map((change) => {
    const { what, numbers, how, codes } = change;
    return (
      <li key={JSON.stringify([what, numbers, how])} className="hg-built-line">
        <BuiltLine
          glyph={GLYPH[what.is]}
          title={words.change(change, metres)}
          under={words.onSheets(change)}
          end={
            codes.length === 0 ? null : (
              <span className="hg-built-drawn">
                <ShellGlyph name="check" size="sm" tone="current" />
                {words.drawn}
              </span>
            )
          }
        />
      </li>
    );
  });
}

/** Where the list of the design's own changes stands: worked out, not to be read, or empty. */
function Comparing({
  seen: { drawn, failed, old },
  shown,
  facts: { said },
  isEmpty,
  mayChange,
}: {
  seen: ChangesSeen;
  shown: AfterBuildShown;
  facts: ApprovalFacts;
  isEmpty: boolean;
  mayChange: boolean;
}) {
  const { afterBuild: words, tryAgain } = said.words;
  if (shown.again !== null) {
    return (
      <div className="hg-approval-empty" role="status">
        <p>{words.notRead}</p>
        <Button variant="secondary" size="md" onClick={shown.again}>
          {tryAgain}
        </Button>
      </div>
    );
  }
  if (failed) return <p role="status">{words.failed}</p>;
  if (drawn === null || old || shown.coming) {
    return (
      <p className="hg-approval-wait" role="status">
        <Working now />
        {words.comparing}
      </p>
    );
  }
  return isEmpty ? <p role="status">{mayChange ? words.noneYet : words.none}</p> : null;
}

/** What the list may lack: parts of the drawings that could not be read, or worked out. */
function Lacks({
  shown: { lacks, failed },
  facts: { result, said },
  units,
}: Pick<AfterBuildFacts, 'shown' | 'facts'> & { units: MeasurementSystem }) {
  const { words } = said;
  return (
    <>
      {failed.map((note) => (
        <ResultFirstNote key={note.step} {...{ note, words, units, moves: result.moves }} />
      ))}
      {lacks.length === 0 ? null : (
        <ResultUnreadNote
          said={words.drawings.unread(lacks)}
          again={words.tryAgain}
          onAgain={result.drawings.moves.readAgain}
        />
      )}
    </>
  );
}

/** The changes that the design shows, and its drawings by their names; both empty until they are worked out. */
function tellOf({ drawn }: ChangesSeen) {
  return {
    changes: drawn?.told?.inDesign?.changes ?? [],
    names: new Map((drawn?.pages ?? []).map(({ code, title }) => [code, title])),
  };
}

type Words = ApprovalFacts['said']['words']['afterBuild'];

/** A change that a person wrote. `onDraft`: opens it to be written again; `null`: this person only reads. */
function ByHand({
  change,
  words,
  onDraft,
}: {
  change: WrittenChange;
  words: Words;
  onDraft: ((draft: ChangeDraft) => void) | null;
}) {
  const { text, codes } = change;
  const line = { glyph: 'pencil' as const, title: text, under: words.written(codes) };
  if (onDraft === null) return <BuiltLine {...line} end={null} />;
  return (
    <Pressable className="hg-approval-row" onPress={() => onDraft({ was: change, text, codes })}>
      <BuiltLine {...line} end={<ShellGlyph name="chevron-right" size="sm" tone="secondary" />} />
    </Pressable>
  );
}

/** The way to write one more change, or that the list is full. */
function AddOne({
  count,
  words,
  onDraft,
}: {
  count: number;
  words: Words;
  onDraft: (draft: ChangeDraft) => void;
}) {
  if (count >= SITE_CHANGES_MAX) return <p>{words.full(count)}</p>;
  return (
    <span className="hg-built-add">
      <Button
        variant="secondary"
        size="md"
        icon={<ShellGlyph name="plus" size="md" tone="current" />}
        onClick={() => onDraft({ was: null, text: '', codes: [] })}
      >
        {words.add}
      </Button>
    </span>
  );
}

/** What changed on the site since the version that the crew built from: what the design shows, and what a person wrote. */
export function SiteChanges({
  units,
  seen,
  draft,
  onDraft: setDraft,
  ...all
}: AfterBuildFacts & {
  units: MeasurementSystem;
  seen: ChangesSeen;
  /** The change that is written; `null`: none is. */
  draft: ChangeDraft | null;
  onDraft: (draft: ChangeDraft | null) => void;
}) {
  const { facts, shown, now } = all;
  const { result, said } = facts;
  const { locale } = useI18n();
  const { pack } = said.format;
  const { lengthUnit } = useMemo(
    () => drawingFiguresOf(pack, locale, units),
    [pack, locale, units],
  );
  const words = said.words.afterBuild;
  const holder = usePageFocus<HTMLElement>(
    draft === null ? 'list' : 'form',
    '.hg-built-add > button',
  );
  const { change: write } = result.afterBuild.moves;
  const { changes: byHand, construction, mayChange } = now;
  const { changes, names } = tellOf(seen);
  // One that somebody took out while it is written again stands as a new one.
  const isListed = byHand.some(({ key }) => key === draft?.was?.key);
  const form =
    draft === null ? null : (
      <ChangeForm
        draft={draft}
        codes={codesToPick(names, draft)}
        nameOf={(code) => names.get(code) ?? null}
        busy={shown.sending.kind === 'sending'}
        words={words}
        onDraft={setDraft}
        onDone={async (next) => {
          if (await write(draft.was, next)) setDraft(null);
        }}
        onLeave={() => setDraft(null)}
      />
    );
  const isEmpty = changes.length + byHand.length === 0;
  // For a person who only reads there is nothing to say.
  if (isEmpty && construction === null && !mayChange) return null;
  return (
    <section ref={holder} className="hg-built-changes" aria-label={words.onSite}>
      <h3>{words.onSite}</h3>
      {construction === null ? null : (
        <>
          <Lacks {...{ shown, facts, units }} />
          <Comparing {...{ seen, shown, facts, isEmpty, mayChange }} />
        </>
      )}
      {isEmpty ? null : (
        <ul className="hg-approval-lines">
          <Drawn {...{ changes, facts }} metres={lengthUnit} />
          {byHand.map((change) => (
            <li key={change.key} className="hg-built-line">
              {draft?.was?.key === change.key ? (
                form
              ) : (
                <ByHand {...{ change, words }} onDraft={mayChange ? setDraft : null} />
              )}
            </li>
          ))}
        </ul>
      )}
      {!mayChange ? null : draft !== null && !isListed ? (
        form
      ) : (
        <AddOne count={byHand.length} {...{ words, onDraft: setDraft }} />
      )}
    </section>
  );
}
