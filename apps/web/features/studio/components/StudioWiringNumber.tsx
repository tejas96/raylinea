'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { NumberView } from '@raylinea/data/react';
import { sliderWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { Button, Slider } from '@raylinea/ui';
import { useState } from 'react';
import { StudioDone } from './StudioDone';
import { WiringCard, type WiringFacts } from './StudioWiringCard';
import { WiringNote } from './StudioWiringParts';
import { WiringTyped } from './StudioWiringTyped';
import { inverterName } from './wiring-name';

/** A value of this number as it reads. */
function textOf({ number }: NumberView, { say }: WiringFacts) {
  switch (number.of) {
    case 'cold':
      return say.celsius;
    case 'export':
      return say.kw;
    case 'inside':
      return say.metres;
    case 'fact':
      return say.amps;
  }
}

/** What the number does, in one line. */
function doesOf(view: NumberView, held: number | null, facts: WiringFacts): TranslatedText | null {
  const words = facts.words.wiring.place.number;
  const { number, span, to, value } = view;
  if (number.of === 'export') return words.goesOut((held ?? value) >= to);
  if (number.of === 'inside') return words.insideWhy;
  if (number.of === 'fact') return words.sheet;
  return span === null ? null : words.fit(span);
}

/** *Put it back* once it is not ours, and the way on: a guess is used, and degrees nobody said are taken. */
function NumberActs({ facts, view }: { facts: WiringFacts; view: NumberView }) {
  const { words, studio } = facts;
  const { moves } = studio.wiring;
  const { number, value, ours, open } = view;
  const { place } = words.wiring;
  const guess = open && number.of === 'fact';
  const takes = () => {
    moves.setNumber(value);
    moves.close();
  };
  return (
    <>
      {ours !== null && value !== ours ? (
        <Button variant="ghost" size="md" onClick={moves.numberBack}>
          {place.back}
        </Button>
      ) : null}
      {/* One button before and after a number is typed: its press keeps the number, and then says it no more. */}
      <StudioDone
        label={guess ? place.number.useGuess : words.steel.done}
        onDone={open ? (guess ? moves.close : takes) : moves.rest}
      />
    </>
  );
}

/** The number typed is far from ours, and what that does: said, never put back by itself. */
function FarNote({
  facts: { words, say },
  number,
  far,
}: {
  facts: WiringFacts;
  number: NumberView['number'];
  far: number;
}) {
  const said = words.wiring.place.number;
  return number.of === 'cold' ? (
    <WiringNote tone="amber" title={said.dawnWarm(say.celsius(far))} line={said.dawnWarmWhy} />
  ) : (
    <WiringNote tone="amber" title={said.farGuess(say.amps(far))} line={said.farGuessWhy} />
  );
}

/**
 * One number of the wiring (`E63`): its slider first with our value ticked, a switch to type it, what it does
 * in one line, and *Put it back* once it is not ours. One the datasheet leaves out has our guess (`E16`), and
 * where no weather station is near, *Done* takes the degrees that show.
 */
export function StudioWiringNumber({ facts, view }: { facts: WiringFacts; view: NumberView }) {
  const t = useTranslate();
  const { studio, words, say } = facts;
  const { moves } = studio.wiring;
  const said = words.wiring.place.number;
  const { number, value, from, to, step, ours, typed, name, air, open, far, under } = view;
  const [held, setHeld] = useState<number | null>(null);
  const text = textOf(view, facts);
  const title = said[number.of];
  const does = doesOf(view, held, facts);
  const km = number.of === 'cold' && air?.from === 'far_station' ? (air.station?.km ?? null) : null;
  const guess = number.of === 'fact' && open;
  return (
    <WiringCard
      facts={facts}
      part="number"
      title={title}
      sub={name === null ? null : inverterName(name, words.wiring, say)}
      onClose={moves.close}
      foot={{
        hint: guess ? said.engineer : null,
        act: <NumberActs {...{ facts, view }} />,
      }}
    >
      <WiringTyped
        facts={facts}
        name={title}
        shown={text(held ?? value)}
        typed={typed}
        why={under === null ? null : said.dawnUnder(say.celsius(under))}
        onSet={moves.setNumber}
      >
        <Slider
          value={held ?? value}
          min={Math.min(from, value)}
          max={Math.max(to, value)}
          step={step}
          label={title}
          labelSpokenOnly
          {...(ours === null ? {} : { mark: ours })}
          format={text}
          words={sliderWords(t)}
          onInput={setHeld}
          onCommit={(next) => {
            setHeld(null);
            if (next !== value) moves.setNumber(next);
          }}
          onEnd={() => setHeld(null)}
        />
      </WiringTyped>
      {does === null ? null : <span className="hg-panels-line">{does}</span>}
      {far === null ? null : <FarNote {...{ facts, number, far }} />}
      {km === null ? null : <WiringNote tone="info" title={said.station(say.km(km))} line={null} />}
      {guess && ours !== null ? (
        <WiringNote tone="info" title={said.guess(say.amps(ours))} line={null} />
      ) : null}
    </WiringCard>
  );
}
