'use client';
import type { BoxCardView, InputView } from '@raylinea/data/react';
import { Pressable, ShellGlyph } from '@raylinea/ui';
import { DoneButton, WiringCard, type WiringFacts, WiringFailed } from './StudioWiringCard';
import { StringPill, WiringAct, WiringNote } from './StudioWiringParts';
import { inverterName, notSharedSaid } from './wiring-name';

/** An input as it is on the inverter: its strings, each a press, and a + where one more could come. */
function Input({ input, facts, many }: { input: InputView; facts: WiringFacts; many: boolean }) {
  const { moves, editable } = facts.studio.wiring;
  const { string } = facts.words.wiring;
  const name = string.where(null, input.input);
  const { open } = input;
  return (
    <li className="hg-wiring-input" data-free={input.strings.length === 0}>
      <span className="hg-wiring-input-name">
        {many ? (
          <>
            <span aria-hidden="true">{facts.say.number(input.input)}</span>
            <span className="hg-spoken-only">{name}</span>
          </>
        ) : (
          name
        )}
      </span>
      <span className="hg-wiring-holes">
        {input.strings.map((chip) => (
          <Pressable
            key={chip.id}
            className="hg-wiring-hole"
            accessibilityLabel={`${string.name(chip.nth)}, ${string.panels(chip.panels)}`}
            onPress={() => moves.openString(chip.id)}
          >
            <StringPill chip={chip} />
          </Pressable>
        ))}
        {open === null && input.strings.length === 0 ? (
          <span className="hg-wiring-hole-none" aria-hidden="true">
            –
          </span>
        ) : null}
        {open === null || !editable ? null : (
          <Pressable
            className="hg-wiring-hole hg-wiring-hole-open"
            accessibilityLabel={string.room.bring(input.input)}
            onPress={() => moves.openPlace(open)}
          >
            <ShellGlyph name="plus" size="md" tone="current" />
          </Pressable>
        )}
      </span>
    </li>
  );
}

/** From more inputs than this the card is wide and each says its number alone (`E54`): *Done* stays under the finger. */
const ONE_CARD = 6;

/** One inverter (`A4`, `E45`): the panels on it against its size, its inputs as they are on the case, and its acts. */
export function StudioWiringBox({ facts, view }: { facts: WiringFacts; view: BoxCardView }) {
  const { studio, words, say } = facts;
  const { moves, editable, notShared } = studio.wiring;
  const said = words.wiring.box;
  const { box, nth, name, count, fault } = view;
  const alone = count === 1;
  const many = view.inputs.length > ONE_CARD;
  const full = inverterName(name, words.wiring, say);
  const load = said.load(say.kwp(view.panelKw), name.kw === null ? full : say.kw(name.kw));
  const wrong = fault === null ? null : words.wiring.fault.said(fault, count, say);
  return (
    <WiringCard
      facts={facts}
      part="box"
      wide={many}
      title={nth === null ? full : said.name(nth)}
      sub={view.phase === null ? load : said.onPhase(load, view.phase)}
      onClose={moves.close}
      foot={{
        tools: editable ? (
          <>
            <WiringAct
              glyph="arrow-left-right"
              label={said.change}
              onPress={() => moves.openModels(alone ? null : box)}
            />
            <WiringAct
              glyph="move"
              label={said.move}
              onPress={() => moves.openMove({ of: 'box', box })}
            />
            <WiringAct
              glyph="battery"
              label={words.wiring.battery.open}
              onPress={() => moves.openBattery(box)}
            />
            {alone ? (
              <WiringAct glyph="plus" label={said.add} onPress={() => moves.count(2)} />
            ) : (
              <WiringAct glyph="trash" label={said.remove} onPress={() => moves.openRemove(box)} />
            )}
          </>
        ) : null,
        act: <DoneButton facts={facts} />,
      }}
    >
      <ul className="hg-wiring-inputs" data-many={many}>
        {view.inputs.map((input) => (
          <Input key={input.input} {...{ input, facts, many }} />
        ))}
      </ul>
      {notShared === 'failed' ? <WiringFailed facts={facts} /> : null}
      {notShared === 'refused' ? (
        <WiringNote
          tone="amber"
          title={notSharedSaid(notShared, words.wiring)}
          line={said.note.noMoreWhy}
        />
      ) : null}
      {fault === null || wrong === null ? null : (
        <WiringNote
          tone={fault.tone}
          title={wrong.title}
          line={wrong.line}
          onPress={editable ? () => moves.openFault(fault) : null}
        />
      )}
    </WiringCard>
  );
}
