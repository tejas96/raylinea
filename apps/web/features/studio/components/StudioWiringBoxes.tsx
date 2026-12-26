'use client';
import type { BoxesNote, BoxesView, FaultShown, RemoveView } from '@raylinea/data/react';
import type { WiringFault } from '@raylinea/domain';
import { sliderWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { Button, IconButton, ShellGlyph, Slider } from '@raylinea/ui';
import { useState } from 'react';
import { WiringBoards } from './StudioWiringBoards';
import { BoxPicture } from './StudioWiringBoxTile';
import { DoneButton, WiringCard, type WiringFacts, WiringFailed } from './StudioWiringCard';
import { WiringAct, WiringNote } from './StudioWiringParts';
import { WiringTyped } from './StudioWiringTyped';
import { batteriesSaid, inverterName, inverterSize } from './wiring-name';

/** The site's meter or its bill does not allow it: no other number of inverters helps. */
const ofSite = ({ kind }: WiringFault): boolean =>
  kind === 'over_load' ||
  kind === 'one_phase_meter' ||
  kind === 'three_phase' ||
  kind === 'one_phase' ||
  kind === 'other_volts';

/** What the site does not allow, where it may still stand so. */
const warnsOfSite = (note: BoxesNote): boolean =>
  note.kind === 'fault' && note.fault.tone === 'amber' && ofSite(note.fault.fault);

/** It stands where it cannot: no other number of inverters helps, another place does. */
const ofPlace = ({ kind }: WiringFault): boolean =>
  kind === 'gone' || kind === 'blocked' || kind === 'indoors';

/** What a press on a fault does here: the same number shared evenly, or one more; else what puts it right. */
function faultActOf(shown: FaultShown, view: BoxesView, facts: WiringFacts) {
  const { fault } = shown;
  const { moves } = facts.studio.wiring;
  const { note } = facts.words.wiring.box;
  if (fault.kind === 'big' || fault.kind === 'too_big') return null;
  if (fault.kind === 'free') return { word: null, act: moves.openFree };
  // Of many in a bad place each has its own picture here.
  if (ofPlace(fault) && shown.many > 1) return null;
  if (ofSite(fault) || ofPlace(fault)) return { word: null, act: () => moves.openFault(shown) };
  // One is full while others have room: the panels are only shared badly.
  const uneven =
    fault.kind === 'empty' ||
    view.boxes.some((box) => box.fault === null && box.nth !== boxOfFault(fault));
  if (uneven) return { word: note.tapEven, act: moves.shareEvenly };
  return view.more === true ? { word: note.tapAdd, act: () => moves.count(view.count + 1) } : null;
}
const boxOfFault = (fault: WiringFault): number | null => ('box' in fault ? fault.box : null);

/** The one line over − and +: as it comes and goes, they stay under the finger. */
function Note({ note, view, facts }: { note: BoxesNote; view: BoxesView; facts: WiringFacts }) {
  const { words, say, studio } = facts;
  const { moves, editable } = studio.wiring;
  const said = words.wiring.box.note;
  if (note.kind === 'swapped') {
    const { count } = view;
    const to = inverterSize(note.to, words.wiring, say, count);
    const from = inverterSize(note.from, words.wiring, say, count);
    return <WiringNote tone="info" title={said.swapped(to, from)} line={null} />;
  }
  if (note.kind === 'better') {
    const size = inverterSize(note.to, words.wiring, say);
    return (
      <WiringNote
        tone="info"
        title={said.better(size)}
        line={said.betterWhy}
        onPress={editable ? () => moves.keepSize(note.key) : null}
      />
    );
  }
  if (note.kind === 'refused') {
    return <WiringNote tone="amber" title={said.noMore} line={said.noMoreWhy} />;
  }
  if (note.kind === 'same') return <WiringNote tone="info" title={said.same} line={null} />;
  if (note.kind === 'failed') return <WiringFailed facts={facts} />;
  const { tone } = note.fault;
  const { title, line } = words.wiring.fault.said(note.fault, view.boxes.length, say);
  const way = editable ? faultActOf(note.fault, view, facts) : null;
  return (
    <WiringNote tone={tone} title={title} line={way?.word ?? line} onPress={way?.act ?? null} />
  );
}

/** How many, up to eight: − and + with the inverters between them as pictures. */
function Pictures({ view, facts }: { view: BoxesView; facts: WiringFacts }) {
  const { moves, editable } = facts.studio.wiring;
  const words = facts.words.wiring.box;
  // The number a press asked for: a second press while it is worked out counts on from there.
  const { count } = view;
  return (
    <div className="hg-wiring-count" data-steps={editable}>
      {editable ? (
        <IconButton label={words.less} disabled={!view.less} onClick={() => moves.count(count - 1)}>
          <ShellGlyph name="minus" size="md" />
        </IconButton>
      ) : null}
      <div className="hg-wiring-boxes" data-count={view.boxes.length}>
        {view.boxes.map((tile) => (
          <BoxPicture
            key={tile.box}
            {...{ tile, facts }}
            mixed={view.name === null}
            noted={view.note?.kind === 'fault' ? view.note.fault.fault.kind : null}
          />
        ))}
      </div>
      {editable ? (
        <IconButton
          label={words.more}
          disabled={view.more !== true}
          onClick={() => moves.count(count + 1)}
        >
          <ShellGlyph name="plus" size="md" />
        </IconButton>
      ) : null}
    </div>
  );
}

/** How many, from nine up: one number on its slider or typed, and in a list the boards, then each
 * inverter that is on none. */
function Many({
  view,
  facts,
  slider,
}: {
  view: BoxesView;
  facts: WiringFacts;
  slider: NonNullable<BoxesView['slider']>;
}) {
  const t = useTranslate();
  const { studio, words } = facts;
  const { moves, editable } = studio.wiring;
  const said = words.wiring;
  const [held, setHeld] = useState<number | null>(null);
  const { count } = view;
  return (
    <>
      {editable ? (
        <WiringTyped
          facts={facts}
          name={said.box.number}
          shown={said.box.count(held ?? count)}
          typed={slider.typed}
          precision={0}
          onSet={moves.count}
        >
          <Slider
            value={held ?? count}
            min={slider.from}
            max={slider.to}
            step={1}
            label={said.box.number}
            labelSpokenOnly
            format={(value) => said.box.count(value)}
            words={sliderWords(t)}
            onInput={setHeld}
            onCommit={(value) => {
              setHeld(null);
              if (value !== count) moves.count(value);
            }}
            onEnd={() => setHeld(null)}
          />
        </WiringTyped>
      ) : null}
      {view.boards === null ? null : <WiringBoards boards={view.boards} facts={facts} />}
    </>
  );
}

/** The size the app picked is new: the one before is one press away. */
function KeepSize({ note, facts }: { note: BoxesView['note']; facts: WiringFacts }) {
  if (note?.kind !== 'swapped') return null;
  const { studio, words, say } = facts;
  const { model, kw } = note.from;
  return (
    <Button variant="secondary" size="md" onClick={() => studio.wiring.moves.keepSize(note.keep)}>
      {words.wiring.box.note.keep(kw === null ? model : say.kw(kw))}
    </Button>
  );
}

/**
 * All inverters in one card (`E46`, `E47`, `E50`): − and + give one less or one more and share the roof again
 * at once, and each press is one Undo. The app picks the size that fits the number, and says so.
 */
export function StudioWiringBoxes({ facts, view }: { facts: WiringFacts; view: BoxesView }) {
  const { studio, words, say } = facts;
  const { moves, editable } = studio.wiring;
  const said = words.wiring.box;
  const { count, name, stops, note, more, slider } = view;
  const one = count === 1;
  const title =
    name === null
      ? words.wiring.bar.mixed(count, say.kw(view.acKw))
      : inverterName(name, words.wiring, say, count);
  const most = more === true ? null : said.note.mostHere(more.most, Math.max(1, more.least));
  return (
    <WiringCard
      facts={facts}
      part="boxes"
      title={title}
      sub={stops === null ? said.load(say.kwp(view.panelKw), say.kw(view.acKw)) : said.stops(stops)}
      busy={view.working}
      onClose={moves.close}
      foot={{
        tools: editable ? (
          <>
            <WiringAct
              glyph="arrow-left-right"
              label={one ? said.change : said.changeAll}
              onPress={() => moves.openModels(null)}
            />
            <WiringAct
              glyph="move"
              label={one ? said.move : said.moveAll}
              onPress={() => moves.openMove({ of: 'all' })}
            />
          </>
        ) : null,
        act: (
          <>
            {editable ? <KeepSize {...{ note, facts }} /> : null}
            <DoneButton facts={facts} />
          </>
        ),
      }}
    >
      {/* At the most this roof feeds, that is the line to read: only what cannot stay so comes before it. */}
      {note === null || (most !== null && warnsOfSite(note)) ? null : (
        <Note {...{ note, view, facts }} />
      )}
      {most === null ? null : <WiringNote tone="info" title={most} line={null} />}
      {slider === null ? <Pictures {...{ view, facts }} /> : <Many {...{ view, facts, slider }} />}
    </WiringCard>
  );
}

/** What puts its panels to work again: the others take them, or one bigger takes all; `null`: nothing does. */
function bestOf(
  { panels, after, others, bigger }: RemoveView,
  { studio, words, say }: WiringFacts,
) {
  const { moves } = studio.wiring;
  const said = words.wiring.box.away;
  // It has no string: the panels are shared over all inverters, and it stays.
  if (panels === 0) return { word: said.evenly, act: moves.shareEvenly };
  if (after !== null) return { word: said.shareIt(others), act: () => moves.remove('share') };
  if (bigger === null) return null;
  const size = bigger.kw === null ? bigger.model : say.kw(bigger.kw);
  return { word: said.bigger(size), act: () => moves.remove('bigger') };
}

/** What becomes of its panels. */
function WhereTo({ view, facts }: { view: RemoveView; facts: WiringFacts }) {
  const said = facts.words.wiring.box.away;
  const { panels, after, others, working, failed } = view;
  if (panels === 0) return <WiringNote tone="info" title={said.evenlyWhy} line={null} />;
  if (failed) return <WiringFailed facts={facts} />;
  if (after === null && !working) {
    return <WiringNote tone="amber" title={said.noPlace(panels)} line={said.noPower} />;
  }
  const line = after === null ? null : said.after(after, others);
  return <WiringNote tone="info" title={said.share(panels, others)} line={line} />;
}

/** One of several goes away (`E37`): its panels to the others, or left with none. */
export function StudioWiringRemove({ facts, view }: { facts: WiringFacts; view: RemoveView }) {
  const { moves } = facts.studio.wiring;
  const said = facts.words.wiring.box.away;
  const { nth, others, failed, after, bigger, battery } = view;
  // Of one with no string nothing has to find a place.
  const working = view.working && view.panels > 0;
  const best = bestOf(view, facts);
  return (
    <WiringCard
      facts={facts}
      part="remove"
      title={said.title(nth)}
      undo={false}
      busy={working}
      onClose={moves.close}
      foot={{
        act: (
          <>
            <Button variant="secondary" size="md" onClick={() => moves.remove('away')}>
              {said.away}
            </Button>
            {best === null && (failed || !working) ? null : (
              <Button
                variant="primary"
                size="md"
                disabled={working}
                onClick={best?.act ?? moves.close}
              >
                {best?.word ?? said.shareIt(others)}
              </Button>
            )}
          </>
        ),
      }}
    >
      <WhereTo {...{ view, facts }} />
      {view.bent ? <WiringNote tone="info" glyph="cable" title={said.bent} line={null} /> : null}
      {battery.count > 0 ? (
        <WiringNote
          tone="info"
          glyph="battery"
          title={
            after === null && bigger !== null
              ? said.batteryAway
              : facts.words.wiring.offer.renew.battery(batteriesSaid(battery, facts))
          }
          line={null}
        />
      ) : null}
    </WiringCard>
  );
}
