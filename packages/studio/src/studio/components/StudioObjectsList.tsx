'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { type ObjectsScreen, useObjectsListSearch } from '@raylinea/data/react';
import {
  type MeasurementSystem,
  OBJECTS_MAX,
  OBJECTS_SEARCH_FROM,
  type ObjectGroup,
  type ObjectKind,
  type ObjectListed,
} from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Pressable, SearchField, ShellGlyph, useFormat } from '@raylinea/ui';
import { type RefObject, useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRadioPanel } from '../hooks/use-radio-panel';
import { OBJECT_KIND_GLYPH } from './object-kind-glyph';
import { StudioPanelHead } from './StudioPanelHead';

/**
 * The Objects list by kind (owner pick 2026-12-07, sample A): a row a kind — its
 * picture, its name, where its things stand, how many — the kind with most first; a tap opens it to
 * its things, each by its kind's number, its place and its height, and a tap on one picks it, as
 * the model does. The picked thing's kind opens with the list, scrolled to it. Past
 * `OBJECTS_SEARCH_FROM` things a search stands over the rows, which opens every kind it finds in.
 */
export function StudioObjectsList({
  objects,
  units,
  words,
  opener,
  foot,
}: {
  objects: ObjectsScreen;
  units: MeasurementSystem;
  words: StudioCanvasWords;
  opener: RefObject<HTMLElement | null>;
  foot: HTMLElement | null;
}) {
  const open = objects.state.panel === 'list';
  const panel = useRef<HTMLDivElement>(null);
  useRadioPanel(panel, open, objects.moves.closePanel, opener, '.hg-studio-roofs-button');
  if (!open) return null;
  const body = (
    <div
      ref={panel}
      className="hg-studio-glass hg-studio-view-panel hg-objects-list"
      data-at={foot === null ? 'beside' : 'foot'}
      data-side-room={foot === null ? '' : undefined}
      data-finds={objects.count > OBJECTS_SEARCH_FROM}
      role="dialog"
      aria-label={words.objectsList}
    >
      <ListBody objects={objects} units={units} words={words} panel={panel} />
    </div>
  );
  return foot === null ? body : createPortal(body, foot);
}

/** The panel's head, its search, and its rows; mounted with the panel, so each opening starts afresh. */
function ListBody({
  objects,
  units,
  words,
  panel,
}: {
  objects: ObjectsScreen;
  units: MeasurementSystem;
  words: StudioCanvasWords;
  panel: RefObject<HTMLDivElement | null>;
}) {
  const format = useFormat();
  const title = useId();
  const { groups, picked, moves, count } = objects;
  const [opened, setOpened] = useState<readonly ObjectKind[]>(() =>
    picked === null ? [] : [picked.kind],
  );
  const placeOf = useCallback(
    (thing: ObjectListed): TranslatedText =>
      thing.roof === null ? words.objectsOnGround : words.sheetRoof(thing.roof),
    [words],
  );
  const say = useCallback(
    (thing: ObjectListed) => `${words.objectNumbered(thing.kind, thing.number)} ${placeOf(thing)}`,
    [words, placeOf],
  );
  const { search, setSearch, shown, searching } = useObjectsListSearch(groups, say);
  const height = (thing: ObjectListed) => format.roofHeight(thing.heightM, units);
  // Opened, the list shows its picked thing, as Roofs shows its lit roof: only as far as it takes.
  useEffect(() => {
    const row = panel.current?.querySelector<HTMLElement>(
      '.hg-roofs-row-pick[aria-checked="true"]',
    );
    row?.scrollIntoView({ block: 'nearest' });
    // Nothing picked, no choice to land on: the first kind takes the focus, as a list's head would.
    if (row === undefined || row === null) {
      panel.current?.querySelector<HTMLElement>('.hg-objects-kind .hg-roofs-row-pick')?.focus();
    }
  }, [panel]);
  // While a search is typed every kind it finds in stands open, and a press shuts one; a new
  // search, or none, starts from what was open before.
  const [shut, setShut] = useState<readonly ObjectKind[]>([]);
  const flip = (list: readonly ObjectKind[], kind: ObjectKind) =>
    list.includes(kind) ? list.filter((each) => each !== kind) : [...list, kind];
  const toggle = (kind: ObjectKind) =>
    searching ? setShut((now) => flip(now, kind)) : setOpened((now) => flip(now, kind));
  const find = (text: string) => {
    // The panel hangs from its foot: while a search is typed it keeps its height, so the search stays put.
    const box = panel.current;
    if (box !== null) box.style.blockSize = text === '' ? '' : `${box.offsetHeight}px`;
    setSearch(text);
    setShut([]);
  };
  return (
    <>
      <div className="hg-objects-list-top">
        <StudioPanelHead
          id={title}
          title={words.objectsList}
          closeLabel={words.objectClose}
          onClose={moves.closePanel}
        />
        {count > OBJECTS_SEARCH_FROM ? (
          <SearchField
            value={search}
            onChange={find}
            placeholder={words.objectsFind}
            onClear={() => find('')}
            clearLabel={words.objectsFindClear}
          />
        ) : null}
      </div>
      {count === 0 ? <p className="hg-studio-view-word">{words.objectsEmpty}</p> : null}
      {objects.atCap ? (
        <p className="hg-studio-view-word hg-objects-list-none" role="status">
          {words.objectsFullCount(count, OBJECTS_MAX)}
        </p>
      ) : null}
      {count > 0 && shown.length === 0 ? (
        <p className="hg-studio-view-word hg-objects-list-none">{words.objectsNoMatch}</p>
      ) : null}
      <div className="hg-roofs-rows">
        {shown.flatMap((group) => {
          // A search opens every kind it finds in, so a match is never one more tap away.
          const isOpen = searching ? !shut.includes(group.kind) : opened.includes(group.kind);
          return [
            <KindRow
              key={group.kind}
              group={group}
              open={isOpen}
              words={words}
              places={placesOf(group, words)}
              onToggle={() => toggle(group.kind)}
            />,
            isOpen ? (
              <div
                key={`${group.kind}:things`}
                className="hg-objects-things"
                role="radiogroup"
                aria-label={words.objectKind(group.kind)}
              >
                {group.things.map((thing, row) => (
                  <ThingRow
                    key={thing.id}
                    name={words.objectNumbered(thing.kind, thing.number)}
                    where={words.objectStandsTall(placeOf(thing), height(thing))}
                    spoken={words.objectListedSpoken(
                      words.objectNumbered(thing.kind, thing.number),
                      words.objectStandsTall(placeOf(thing), height(thing)),
                    )}
                    picked={picked?.id === thing.id}
                    branch={row === group.things.length - 1 ? 'last' : 'mid'}
                    onPick={() => moves.pick(thing.id)}
                  />
                ))}
              </div>
            ) : null,
          ];
        })}
      </div>
    </>
  );
}

/** Where a kind's things stand, as one line: each roof by its name, then the ground. */
function placesOf(group: ObjectGroup, words: StudioCanvasWords): string {
  const roofs = group.roofs.map((roof) => words.sheetRoof(roof));
  return [...roofs, ...(group.onGround ? [words.objectsOnGround] : [])].join(' · ');
}

/** A kind's row: its picture, its name, where its things stand, how many, and a chevron that turns as it opens. */
function KindRow({
  group,
  open,
  words,
  places,
  onToggle,
}: {
  group: ObjectGroup;
  open: boolean;
  words: StudioCanvasWords;
  places: string;
  onToggle: () => void;
}) {
  return (
    <div className="hg-roofs-row hg-objects-kind" data-branch="none">
      <Pressable
        className="hg-roofs-row-pick"
        accessibilityLabel={words.objectsGroup(group.kind, group.things.length)}
        accessibilityState={{ expanded: open }}
        onPress={onToggle}
      />
      <span className="hg-roofs-row-glyph" aria-hidden>
        <ShellGlyph name={OBJECT_KIND_GLYPH[group.kind]} size="sm" />
      </span>
      <span className="hg-roofs-row-words">
        <span className="hg-roofs-row-name">{words.objectKind(group.kind)}</span>
        <span className="hg-roofs-row-sub">{places}</span>
      </span>
      <span className="hg-roofs-row-area hg-objects-count" aria-hidden>
        {group.things.length}
      </span>
      <span className="hg-objects-chevron" data-open={open} aria-hidden>
        <ShellGlyph name="chevron" size="sm" />
      </span>
    </div>
  );
}

/** One thing, hanging from its kind's row on the tree's line: its number, its place and its height. */
function ThingRow({
  name,
  where,
  spoken,
  picked,
  branch,
  onPick,
}: {
  name: TranslatedText;
  where: string;
  /** What a screen reader says of the row: its name, its place and its height. */
  spoken: TranslatedText;
  picked: boolean;
  branch: 'mid' | 'last';
  onPick: () => void;
}) {
  return (
    <div className="hg-roofs-row hg-objects-thing" data-branch={branch}>
      <Pressable
        className="hg-roofs-row-pick"
        accessibilityRole="radio"
        accessibilityLabel={spoken}
        accessibilityState={{ checked: picked }}
        onPress={onPick}
      />
      <span className="hg-objects-dot" aria-hidden />
      <span className="hg-roofs-row-words">
        <span className="hg-roofs-row-name">{name}</span>
        <span className="hg-roofs-row-sub">{where}</span>
      </span>
      <span className="hg-objects-tick" aria-hidden>
        {picked ? <ShellGlyph name="check" size="sm" /> : null}
      </span>
    </div>
  );
}
