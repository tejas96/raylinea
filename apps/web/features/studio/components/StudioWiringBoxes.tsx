'use client';
import type { BoxesNote, BoxesView, BoxTile, RemoveView } from '@raylinea/data/react';
import type { WiringFault } from '@raylinea/domain';
import { sliderWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { Button, IconButton, Pressable, ShellGlyph, Slider } from '@raylinea/ui';
import { useState } from 'react';
import { DoneButton, WiringCard, type WiringFacts } from './StudioWiringCard';
import { InverterArt, StringDot, WiringAct, WiringNote, WiringRow } from './StudioWiringParts';
import { WiringTyped } from './StudioWiringTyped';
import { inverterName, inverterSize } from './wiring-name';

/** Past this many strings a picture says only how many panels it has. */
const DOTS_MOST = 4;

/** One inverter as a small picture: its number, the colours of its strings, its panels. */
function Tile({ tile, facts, mixed }: { tile: BoxTile; facts: WiringFacts; mixed: boolean }) {
  const { words, studio, say } = facts;
  const said = words.wiring;
  const { nth, kw, strings, panels, fault, box } = tile;
  const size = kw === null ? '' : say.kw(kw);
  const tone = fault === null ? '' : ` hg-wiring-tone-${fault.tone}`;
  return (
    <Pressable
      className={`hg-wiring-box-tile${tone}`}
      accessibilityLabel={said.box.tile(nth, size, panels)}
      onPress={() => studio.wiring.moves.openBox(box)}
    >
      <span className="hg-wiring-box-nth">{nth}</span>
      <InverterArt />
      {strings.length > DOTS_MOST ? null : (
        <span className="hg-wiring-box-dots">
          {strings.map((chip) => (
            <StringDot key={chip.id} nth={chip.nth} size="sm" />
          ))}
        </span>
      )}
      <b>{said.string.panels(panels)}</b>
      {mixed && kw !== null ? <small>{size}</small> : null}
    </Pressable>
  );
}

/** What a press on a fault of one inverter does here: the same number shared evenly, or one more. */
function faultActOf(fault: WiringFault, view: BoxesView, facts: WiringFacts) {
  const { moves } = facts.studio.wiring;
  const { note } = facts.words.wiring.box;
  if (fault.kind === 'big') return null;
  // One is full while others have room: the panels are only shared badly.
  const uneven =
    fault.kind === 'empty' ||
    view.boxes.some((box) => box.fault === null && box.nth !== boxOfFault(fault));
  if (uneven) return { word: note.tapEven, act: moves.shareEvenly };
  return view.more === true
    ? { word: note.tapAdd, act: () => moves.count(view.boxes.length + 1) }
    : null;
}
const boxOfFault = (fault: WiringFault): number | null => ('box' in fault ? fault.box : null);

/** The one line over − and +: as it comes and goes, they stay under the finger. */
function Note({ note, view, facts }: { note: BoxesNote; view: BoxesView; facts: WiringFacts }) {
  const { words, say, studio } = facts;
  const { moves, editable } = studio.wiring;
  const said = words.wiring.box.note;
  if (note.kind === 'swapped') {
    const count = view.boxes.length;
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
  const { fault, tone, all } = note.fault;
  const { title, line } = words.wiring.fault.said(fault, all ? 'all' : view.boxes.length, say);
  const way = editable ? faultActOf(fault, view, facts) : null;
  return (
    <WiringNote
      tone={tone}
      title={title}
      line={way === null ? line : way.word}
      onPress={way?.act ?? null}
    />
  );
}

/** How many, up to eight: − and + with the inverters between them as pictures. */
function Pictures({ view, facts }: { view: BoxesView; facts: WiringFacts }) {
  const { moves, editable } = facts.studio.wiring;
  const words = facts.words.wiring.box;
  const count = view.boxes.length;
  return (
    <div className="hg-wiring-count" data-steps={editable}>
      {editable ? (
        <IconButton label={words.less} disabled={!view.less} onClick={() => moves.count(count - 1)}>
          <ShellGlyph name="minus" size="md" />
        </IconButton>
      ) : null}
      <div className="hg-wiring-boxes" data-count={count}>
        {view.boxes.map((tile) => (
          <Tile key={tile.box} {...{ tile, facts }} mixed={view.name === null} />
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

/** How many, from nine up: one number on its slider or typed, and every inverter in a list. */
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
  const { studio, words, say } = facts;
  const { moves, editable } = studio.wiring;
  const said = words.wiring;
  const [held, setHeld] = useState<number | null>(null);
  const count = view.boxes.length;
  return (
    <>
      {editable ? (
        <WiringTyped
          facts={facts}
          name={said.box.number}
          shown={said.box.count(held ?? count)}
          typed={slider.typed}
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
      <ul className="hg-wiring-list">
        {view.boxes.map((tile) => (
          <WiringRow
            key={tile.box}
            lead={<InverterArt />}
            title={said.box.name(tile.nth)}
            line={said.box.tile(tile.nth, tile.kw === null ? '' : say.kw(tile.kw), tile.panels)}
            tone={tile.fault?.tone ?? null}
            end={<ShellGlyph name="chevron-right" size="sm" tone="current" />}
            onPress={() => moves.openBox(tile.box)}
          />
        ))}
      </ul>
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
  const { boxes, name, stops, note, more, slider } = view;
  const one = boxes.length === 1;
  const title =
    name === null
      ? words.wiring.bar.mixed(boxes.length, say.kw(view.acKw))
      : inverterName(name, words.wiring, say, boxes.length);
  const most =
    more === true || note !== null ? null : said.note.mostHere(more.most, Math.max(1, more.least));
  return (
    <WiringCard
      facts={facts}
      part="boxes"
      title={title}
      sub={stops === null ? said.load(say.kw(view.panelKw), say.kw(view.acKw)) : said.stops(stops)}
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
      {note === null ? null : <Note {...{ note, view, facts }} />}
      {most === null ? null : <WiringNote tone="info" title={most} line={null} />}
      {slider === null ? <Pictures {...{ view, facts }} /> : <Many {...{ view, facts, slider }} />}
    </WiringCard>
  );
}

/** One of several goes away (`E37`): its panels to the others, or left with none. */
export function StudioWiringRemove({ facts, view }: { facts: WiringFacts; view: RemoveView }) {
  const { studio, words, say } = facts;
  const { moves } = studio.wiring;
  const said = words.wiring.box.away;
  const { nth, panels, after, others, bigger, working } = view;
  const best =
    after !== null
      ? { word: said.shareIt(others), act: () => moves.remove('share') }
      : bigger === null
        ? null
        : {
            word: said.bigger(bigger.kw === null ? bigger.model : say.kw(bigger.kw)),
            act: () => moves.remove('bigger'),
          };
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
            {best === null && !working ? null : (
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
      {after === null && !working ? (
        <WiringNote tone="amber" title={said.noPlace(panels)} line={said.noPower} />
      ) : (
        <WiringNote
          tone="info"
          title={said.share(panels, others)}
          line={after === null ? null : said.after(after, others)}
        />
      )}
    </WiringCard>
  );
}
