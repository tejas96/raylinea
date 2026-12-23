'use client';
import type { StringCardView, StringCell } from '@raylinea/data/react';
import { Button, IconButton, ShellGlyph } from '@raylinea/ui';
import { stringTintStyle } from '../constants';
import { DoneButton, WiringCard, type WiringFacts } from './StudioWiringCard';
import { StringDot, StringPill, WiringNote } from './StudioWiringParts';

/**
 * A string's panels as a row of cells: full in its colour, empty where more fit, amber where the inverter
 * only waits, red where it breaks. Read as one figure; the ones past the good stretch carry a mark, so the
 * colour never says it alone.
 */
function Cells({ cells, nth }: { cells: readonly StringCell[]; nth: number }) {
  return (
    <span
      className="hg-string-cells"
      style={stringTintStyle(nth)}
      data-many={cells.length > 24}
      aria-hidden="true"
    >
      {cells.map((cell, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a cell is its place in the row, and nothing else
        <span key={i} className="hg-string-cell" data-cell={cell}>
          {cell === 'waits' || cell === 'breaks' ? '!' : null}
        </span>
      ))}
    </span>
  );
}

/** What is wrong with the string, in two lines; `null` with nothing. */
function wrongOf(view: StringCardView, facts: WiringFacts) {
  const { fault, span, volts, twins, where } = view;
  const { wrong } = facts.words.wiring.string;
  const { say } = facts;
  if ((fault === 'breaks' || fault === 'over_limit') && span !== null && volts !== null)
    return wrong.long(volts.coldV, span.stopV, span.stop, say);
  if (fault === 'stops' && span !== null) return wrong.short(span.least);
  if (fault === 'unequal')
    return wrong.unequal(
      twins.map(({ nth }) => nth),
      where.input,
      twins.map(({ panels }) => panels),
    );
  if (fault === 'waits' && volts !== null && span !== null)
    return wrong.waits(volts.coldV, span.worksV, say);
  if (fault === null) return null;
  // Any other kind is said as the list of faults says it.
  return facts.words.wiring.fault.said(
    {
      fault: { kind: 'string', string: view.nth, fault, panels: view.panels, volts },
      ...{ all: false, many: 1 },
    },
    1,
    say,
  );
}

/** The row of − and +, the cells between them, and the numbers under them. */
function Count({ facts, view }: { facts: WiringFacts; view: StringCardView }) {
  const { moves, editable } = facts.studio.wiring;
  const words = facts.words.wiring.string;
  const { cells, nth, span, panels, free, only } = view;
  const count = words.panelsFree(panels, free);
  // It could be longer, but no panel is free and no string beside it can miss one.
  const alone = editable && !only && !view.more && span !== null && panels < span.most;
  return (
    <div className="hg-string-count">
      <div className="hg-string-steps">
        {editable ? (
          <IconButton label={words.less} disabled={!view.less} onClick={() => moves.step(-1)}>
            <ShellGlyph name="minus" size="md" />
          </IconButton>
        ) : null}
        <Cells cells={cells} nth={nth} />
        {editable ? (
          <IconButton label={words.more} disabled={!view.more} onClick={() => moves.step(1)}>
            <ShellGlyph name="plus" size="md" />
          </IconButton>
        ) : null}
      </div>
      <div className="hg-string-scale" data-steps={editable}>
        <span aria-live="polite">{count}</span>
        {span === null ? null : (
          <span>{alone ? words.noneGives : words.fit(span.least, span.most)}</span>
        )}
      </div>
    </div>
  );
}

/** The card's acts: the one-tap way out, and *Done*; a string that breaks has its way out in blue. */
function Acts({ facts, view }: { facts: WiringFacts; view: StringCardView }) {
  const { studio, words } = facts;
  const { moves, editable } = studio.wiring;
  const { fix } = view;
  if (view.ends !== null && fix === null && editable) {
    return (
      <>
        <Button variant="secondary" size="md" onClick={() => moves.swapEnds(view.id)}>
          {words.wiring.string.swapEnds}
        </Button>
        <DoneButton facts={facts} />
      </>
    );
  }
  if (fix === null || !editable) return <DoneButton facts={facts} />;
  const holds = view.tone === 'red';
  return (
    <>
      {holds ? (
        <Button variant="secondary" size="md" onClick={moves.rest}>
          {words.steel.done}
        </Button>
      ) : null}
      <Button variant={holds ? 'primary' : 'secondary'} size="md" onClick={moves.fixString}>
        {words.wiring.string.fix(fix)}
      </Button>
      {holds ? null : <DoneButton facts={facts} />}
    </>
  );
}

/** Every string after a change, so the one that gave or took a panel is seen (`A7`). */
function All({ facts, view }: { facts: WiringFacts; view: StringCardView }) {
  const { all, twins, fault } = view;
  if (all === null || all.chips.length < 2) return null;
  const said = facts.words.wiring.string;
  return (
    <div className="hg-string-all">
      {all.chips.map((chip) => (
        <StringPill key={chip.id} chip={chip} />
      ))}
      {all.more > 0 ? <small>{said.andMore(all.more)}</small> : null}
      {twins.length > 1 && fault === null ? <small>{said.equal}</small> : null}
    </div>
  );
}

/**
 * The string in hand (`A3`): its panels as cells with − and + — twins step together — and the one thing that
 * is wrong with its one-tap way out. A finger on the roof adds panels while it is open.
 */
export function StudioWiringString({ facts, view }: { facts: WiringFacts; view: StringCardView }) {
  const { moves, editable } = facts.studio.wiring;
  const said = facts.words.wiring.string;
  const at = said.where(view.where.box, view.where.input);
  const wrong = wrongOf(view, facts);
  const quiet = wrong === null && view.all === null && editable;
  return (
    <WiringCard
      facts={facts}
      part="string"
      lead={<StringDot nth={view.nth} size="lg" />}
      title={said.name(view.nth)}
      link={{ label: at, said: said.openWhere(at), onPress: () => moves.openBox(view.to) }}
      onClose={moves.close}
      foot={{
        hint:
          view.ends !== null
            ? said.endsAt(view.ends)
            : quiet && !(view.only && view.free === 0)
              ? said.hint
              : null,
        act: <Acts {...{ facts, view }} />,
      }}
    >
      {/* What comes and goes stands over − and +, so they stay under the finger. */}
      {wrong === null || view.tone === null ? null : (
        <WiringNote tone={view.tone} title={wrong.title} line={wrong.line} />
      )}
      <All {...{ facts, view }} />
      <Count {...{ facts, view }} />
    </WiringCard>
  );
}
