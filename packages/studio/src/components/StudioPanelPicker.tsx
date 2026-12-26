'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { Button, IconButton, SearchField, ShellGlyph, useFormat } from '@raylinea/ui';
import { type Ref, useEffect, useRef } from 'react';
import { StudioPanelFilter } from './StudioPanelFilter';
import { StudioPanelFill, StudioPanelNumbers } from './StudioPanelNumbers';
import { StudioPanelShelf } from './StudioPanelShelf';
import { type PickerFacts, PickerUnsized, PickerUse } from './StudioPanelUse';

/** What the line under the title says: how many match, the mark that comes first, or nothing. */
function usePickerLine({ picker, words, phone }: PickerFacts): TranslatedText | null {
  const format = useFormat();
  if (picker.narrowed && picker.matching !== null && picker.whole !== null) {
    return words.matching(format.number(picker.matching), format.number(picker.whole));
  }
  if (picker.read.kind === 'failed') return picker.cards.length > 0 ? words.failedOwn : null;
  // The mark that comes first is said only where a panel carries it: else the order is the usual one.
  const first = picker.marks.find((mark) => mark.scheme === picker.first);
  return first === undefined || first.count === 0 ? null : words.markFirst(first.scheme, phone);
}

/** The search: a field in the head on a wide screen; on a phone a button that gives it the head. */
function PickerSearch({
  picker,
  moves,
  words,
  phone,
  holdHeight,
}: PickerFacts & { readonly holdHeight: () => void }) {
  const { state } = picker;
  if (phone && !state.searching) {
    return (
      <IconButton label={words.search} variant="ghost" onClick={() => moves.search(true)}>
        <ShellGlyph name="search" size="md" />
      </IconButton>
    );
  }
  return (
    <span className="hg-panel-search">
      <SearchField
        value={state.filter.q}
        onChange={(q) => {
          holdHeight();
          moves.filter({ q });
        }}
        onClear={() => moves.filter({ q: '' })}
        clearLabel={words.clear}
        placeholder={words.searchFor}
        autoFocus={phone}
      />
    </span>
  );
}

function PickerHead(
  facts: PickerFacts & { readonly close: TranslatedText; readonly holdHeight: () => void },
) {
  const { picker, moves, words, phone, close } = facts;
  const line = usePickerLine(facts);
  const searching = phone && picker.state.searching;
  return (
    <div className="hg-panels-head" data-searching={searching}>
      {searching ? null : (
        <span className="hg-panels-names">
          <span className="hg-panels-title" tabIndex={-1}>
            {words.title}
          </span>
          {line === null ? null : (
            <span className="hg-panels-line" role="status">
              {line}
            </span>
          )}
        </span>
      )}
      <PickerSearch {...facts} />
      {searching ? (
        <IconButton label={words.searchClose} variant="ghost" onClick={() => moves.search(false)}>
          <ShellGlyph name="close" size="md" />
        </IconButton>
      ) : (
        <>
          <IconButton
            label={words.filter}
            variant="ghost"
            pressed={picker.state.filtering}
            onClick={moves.toggleFilter}
          >
            <ShellGlyph name="sliders" size="md" />
          </IconButton>
          <IconButton label={close} variant="ghost" onClick={moves.close}>
            <ShellGlyph name="close" size="md" />
          </IconButton>
        </>
      )}
    </div>
  );
}

/**
 * *Which panel?* — one shelf of the company's panels, each in its true shape
 * with how many fit on these roofs; its filter; and one panel's numbers, to read or to fill in. The
 * picker is the foot's one part while it is open: nothing changes until *Use this panel*.
 */
export function StudioPanelPicker({
  footRef,
  close,
  onAdd,
  ...facts
}: PickerFacts & {
  readonly footRef: Ref<HTMLElement> | null;
  readonly close: TranslatedText;
  /** Add your own panel; `null` for a person who may add none. */
  readonly onAdd: (() => void) | null;
}) {
  const { picker, moves, words, phone } = facts;
  const { page } = picker.state;
  const part = useRef<HTMLDivElement>(null);
  // A page turned lands the focus on its title: the button that turned it is gone.
  useEffect(() => {
    part.current?.dataset.page === page &&
      part.current.querySelector<HTMLElement>('.hg-panels-title')?.focus();
  }, [page]);
  // The card hangs from its foot: while a search is typed it keeps its height, so the search stays put.
  const { filter, filtering } = picker.state;
  const finds = filter.q !== '';
  const heightTo = (tall: string) => {
    const card = part.current?.parentElement;
    if (card != null) card.style.blockSize = tall;
  };
  const holdHeight = () => heightTo(`${part.current?.parentElement?.offsetHeight ?? 0}px`);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a search that ends, the filter or another page takes the height it needs
  useEffect(() => {
    if (!finds) heightTo('');
  }, [finds]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: as above
  useEffect(() => heightTo(''), [filtering, page]);
  const body =
    page === 'shelf' || picker.picked === null ? (
      <>
        <PickerHead {...facts} {...{ close, holdHeight }} />
        {picker.state.filtering ? <StudioPanelFilter {...facts} /> : null}
        <StudioPanelShelf {...facts} />
        <PickerUnsized {...facts} />
        <div className="hg-panels-foot">
          {onAdd === null ? null : (
            <Button
              variant="ghost"
              size="md"
              icon={<ShellGlyph name="plus" size="sm" />}
              onClick={onAdd}
            >
              {words.addOwn(phone)}
            </Button>
          )}
          <span className="hg-panels-acts">
            <Button
              variant="secondary"
              size="md"
              disabled={picker.picked === null}
              onClick={() => moves.pickerPage('numbers')}
            >
              {words.seeNumbers(phone)}
            </Button>
            <PickerUse {...facts} />
          </span>
        </div>
      </>
    ) : page === 'numbers' ? (
      <StudioPanelNumbers {...facts} picked={picker.picked} close={close} />
    ) : (
      <StudioPanelFill {...facts} picked={picker.picked} close={close} />
    );
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card"
      data-part="picker"
      data-page={page}
      aria-label={words.title}
    >
      <div ref={part} className="hg-panels-page" data-page={page}>
        {body}
      </div>
    </section>
  );
}
