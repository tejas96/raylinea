'use client';
import type { StringCardView, StringCell } from '@raylinea/data/react';
import type { StringFault } from '@raylinea/domain';
import { Button, IconButton, ShellGlyph } from '@raylinea/ui';
import { stringTintStyle } from '../constants';
import { DoneButton, WiringCard, type WiringCardFoot, type WiringFacts } from './StudioWiringCard';
import { StringDot, StringPill, WiringAct, WiringNote } from './StudioWiringParts';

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

/** What a fault of the string is, in two lines. */
function wrongOf(fault: StringFault, view: StringCardView, facts: WiringFacts) {
  const { span, volts, twins, where, short } = view;
  const { wrong } = facts.words.wiring.string;
  const { say } = facts;
  if ((fault === 'breaks' || fault === 'over_limit') && span !== null && volts !== null)
    return wrong.long(volts.coldV, span.stopV, span.stop, say);
  if (fault === 'stops' && span !== null) return wrong.short(span.least);
  if (fault === 'unequal' && where !== null)
    return wrong.unequal(
      twins.map(({ nth }) => nth),
      where.input,
      twins.map(({ panels }) => panels),
    );
  if (fault === 'waits' && volts !== null && span !== null)
    return wrong.waits(volts.coldV, span.worksV, say);
  // Any other kind is said as the list of faults says it.
  return facts.words.wiring.fault.said(
    {
      fault: { kind: 'string', string: view.nth, fault, panels: view.panels, volts, short },
      ...{ all: false, many: 1, of: null },
    },
    1,
    say,
  );
}

/** The row of − and +, the cells between them, and the numbers under them. */
function Count({ facts, view }: { facts: WiringFacts; view: StringCardView }) {
  const { moves, editable } = facts.studio.wiring;
  const words = facts.words.wiring.string;
  const { cells, nth, span, panels, free, only, line, fault } = view;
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
        {/* Too strong for its input at any length: no count fits. */}
        {span === null || fault === 'short_over' ? null : (
          <span>{alone ? words.noneGives : words.fit(span.least, span.most)}</span>
        )}
        {line === null || line.most === null ? null : (
          <span>{facts.words.wiring.small.lineMost(line.most)}</span>
        )}
      </div>
    </div>
  );
}

/** The way out in blue where no length puts the string right, and beside it a second one. */
function WayOut({ facts, out }: { facts: WiringFacts; out: NonNullable<StringCardView['out']> }) {
  const { studio, words } = facts;
  const { moves } = studio.wiring;
  const { string: said, said: ways, offer } = words.wiring;
  if (out.to === 'anew') {
    return (
      <>
        <Button variant="secondary" size="md" onClick={moves.rest}>
          {words.steel.done}
        </Button>
        <Button variant="primary" size="md" onClick={moves.renew}>
          {offer.renew.newWiring}
        </Button>
      </>
    );
  }
  const { one, number } = out;
  return (
    <>
      {number === null ? (
        <Button variant="secondary" size="md" onClick={moves.toPanels}>
          {ways.toPanels}
        </Button>
      ) : (
        <Button variant="secondary" size="md" onClick={() => moves.openNumber(number)}>
          {said.typeNumber}
        </Button>
      )}
      <Button variant="primary" size="md" onClick={() => moves.openModels(one)}>
        {said.otherInverter}
      </Button>
    </>
  );
}

/** The card's acts: the way out, in blue where the string breaks, and *Done* where the way out is no other inverter. */
function Acts({ facts, view }: { facts: WiringFacts; view: StringCardView }) {
  const { studio, words } = facts;
  const { moves, editable } = studio.wiring;
  const { fix, out } = view;
  if (out !== null && editable) return <WayOut {...{ facts, out }} />;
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

/** The card's foot: its optimisers come off here, and one quiet line while nothing is wrong. */
function footOf(view: StringCardView, facts: WiringFacts, quiet: boolean): WiringCardFoot {
  const { moves, editable } = facts.studio.wiring;
  const { string: said, part } = facts.words.wiring;
  const hint = quiet && !(view.only && view.free === 0) ? said.hint : null;
  return {
    tools:
      editable && view.optimisers > 0 ? (
        <WiringAct glyph="unplug" label={part.take} onPress={() => moves.partsOff(view.id)} />
      ) : null,
    hint: view.ends === null ? hint : said.endsAt(view.ends),
    act: <Acts {...{ facts, view }} />,
  };
}

/** What the title does not say: the small inverters of a line, or the optimisers of a string. */
function subOf({ line, optimisers }: StringCardView, { words }: WiringFacts) {
  const { small, part } = words.wiring;
  if (line !== null) return small.count(line.units);
  return optimisers > 0 ? part.count(optimisers) : null;
}

/**
 * The string in hand (`A3`): its panels as cells with − and + — twins step together — and what is wrong,
 * the worst with its way out. A finger on the roof adds panels while it is open.
 */
export function StudioWiringString({ facts, view }: { facts: WiringFacts; view: StringCardView }) {
  const { moves, editable } = facts.studio.wiring;
  const { string: said, small } = facts.words.wiring;
  const { where, to, line, fault, also } = view;
  const at = where === null ? null : said.where(where.box, where.input);
  const wrong = fault === null ? null : wrongOf(fault, view, facts);
  const quiet = wrong === null && view.all === null && editable;
  return (
    <WiringCard
      facts={facts}
      part="string"
      lead={<StringDot nth={view.nth} size="lg" />}
      title={line === null ? said.name(view.nth) : small.line(view.nth, null)}
      sub={subOf(view, facts)}
      link={
        at === null || to === null
          ? null
          : { label: at, said: said.openWhere(at), onPress: () => moves.openBox(to) }
      }
      onClose={moves.close}
      foot={footOf(view, facts, quiet)}
    >
      {/* What comes and goes stands over − and +, so they stay under the finger. */}
      {wrong === null || view.tone === null ? null : (
        <WiringNote tone={view.tone} title={wrong.title} line={wrong.line} />
      )}
      {also === null ? null : (
        <WiringNote tone={also.tone} title={wrongOf(also.fault, view, facts).title} line={null} />
      )}
      <All {...{ facts, view }} />
      <Count {...{ facts, view }} />
    </WiringCard>
  );
}
