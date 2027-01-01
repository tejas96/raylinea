'use client';
import type { EnergyFigures, EnergyWindow, LossOpen } from '@raylinea/data/react';
import type { LossShown } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, Pressable, ShellGlyph, useFormat } from '@raylinea/ui';
import type { CSSProperties, ReactNode } from 'react';
import { type NumberEntryPick, StudioNumberLine } from './StudioNumberLine';

type Moves = NonNullable<EnergyWindow['moves']>;

/** What is left after a loss, and the piece it takes, as shares of what the list starts at. */
interface Bar {
  readonly kept: number;
  readonly lost: number;
}

function LossBar({ kept, lost, tone }: Bar & { tone: 'start' | 'left' | 'get' }) {
  return (
    <span
      className="hg-energy-loss-bar"
      data-tone={tone}
      style={{ '--kept': kept, '--lost': lost } as CSSProperties}
      aria-hidden
    />
  );
}

/** One line at either end of the list: what it starts from, or what the design gives. */
function EndRow({ name, kwh, bar }: { name: ReactNode; kwh: string; bar: ReactNode }) {
  return (
    <li className="hg-energy-loss" data-end="true">
      <span className="hg-energy-loss-name">{name}</span>
      {bar}
      <b>{kwh}</b>
    </li>
  );
}

/** The open loss: its slider, who says it, and the way back to the usual value. */
function LossEdit({
  open,
  moves,
  words,
  entry,
}: {
  open: LossOpen;
  moves: Moves;
  words: StudioCanvasWords;
  entry: NumberEntryPick;
}) {
  const format = useFormat();
  const { energy: said, panel } = words;
  const { name, percent, unset, slide } = open;
  const text = (value: number) =>
    panel.sunShare(format.number(value, { maximumFractionDigits: 1 }));
  return (
    <div className="hg-energy-edit">
      <StudioNumberLine
        name={said.loss(name)}
        text={text}
        slide={{ value: percent, min: 0, max: slide.most, step: slide.step }}
        typed={{
          of: 'figure',
          ...{ value: percent, min: 0, max: 100, step: slide.step, unit: '%' },
          back: (typed) => typed,
        }}
        {...{ entry, words }}
        onSlide={(value) => moves.slide(name, value, percent)}
        onKeep={moves.keep}
        onEnd={moves.letGo}
        onSet={(value) => moves.set(name, value)}
      />
      <p>
        <span>{said.from(open.from)}</span>
        {unset === null ? null : (
          <Button variant="ghost" size="sm" onClick={() => moves.reset(name)}>
            {said.back(text(unset))}
          </Button>
        )}
      </p>
    </div>
  );
}

/** One loss: its name, the piece it takes, its kWh and its share of what was left before it. */
function LossRow({
  line,
  bar,
  open,
  moves,
  words,
  entry,
}: {
  line: LossShown;
  bar: Bar;
  open: LossOpen | null;
  moves: Moves | null;
  words: StudioCanvasWords;
  entry: NumberEntryPick;
}) {
  const format = useFormat();
  const { energy: said, panel } = words;
  const name = said.loss(line.name);
  const { set } = line;
  const opened = open !== null && open.name === line.name ? open : null;
  const share = panel.sunShare(format.number(line.percent, { maximumFractionDigits: 1 }));
  const row = (
    <>
      <span className="hg-energy-loss-name">
        {name}
        {moves === null || set === null ? null : <ShellGlyph name="chevron" size="sm" />}
      </span>
      <LossBar {...bar} tone="left" />
      <span className="hg-energy-loss-kwh">{format.number(line.kwh === 0 ? 0 : -line.kwh)}</span>
      <small>{share}</small>
    </>
  );
  return (
    <li data-open={opened !== null}>
      {moves === null || set === null ? (
        <span className="hg-energy-loss">{row}</span>
      ) : (
        <Pressable
          className="hg-energy-loss"
          accessibilityState={{ expanded: opened !== null }}
          onPress={() => moves.openLoss(opened === null ? set : null)}
        >
          {row}
        </Pressable>
      )}
      {opened === null || moves === null ? null : (
        <LossEdit {...{ moves, words, entry }} open={opened} />
      )}
    </li>
  );
}

/**
 * Where the sun's energy goes: from what the list starts from, one loss after the other, to what a person gets.
 * The lines add up. The four that no part of the design tells open on their slider.
 */
export function StudioEnergyLosses({
  energy,
  shown,
  words,
  entry,
  panels,
}: {
  energy: EnergyWindow;
  shown: EnergyFigures;
  words: StudioCanvasWords;
  entry: NumberEntryPick;
  panels: number;
}) {
  const format = useFormat();
  const { energy: said } = words;
  // An estimate for the district says so over the list, and that the sun is not known with it.
  const { startKwh, lines, kwh, sun, guessed } = shown;
  const usual = said.usual(shown.usual);
  const share = (of: number) => (startKwh === 0 ? 0 : of / startKwh);
  return (
    <>
      <h3 id="hg-energy-goes">{said.goes}</h3>
      {sun === null && !guessed ? <p className="hg-energy-why">{said.bareWhy}</p> : null}
      <ol className="hg-energy-losses" aria-labelledby="hg-energy-goes">
        <EndRow
          name={sun === null ? said.bare : said.sun(panels)}
          kwh={format.number(startKwh)}
          bar={<LossBar kept={1} lost={0} tone="start" />}
        />
        {lines.map((line) => (
          <LossRow
            key={line.name}
            bar={{ kept: share(line.leftKwh), lost: share(Math.max(0, line.kwh)) }}
            {...{ line, words, entry, open: energy.open, moves: energy.moves }}
          />
        ))}
        <EndRow
          name={said.get}
          kwh={format.number(kwh)}
          bar={<LossBar kept={share(kwh)} lost={0} tone="get" />}
        />
      </ol>
      {usual === null ? null : <p className="hg-energy-why">{usual}</p>}
      {shown.limitUnknown ? <p className="hg-energy-why">{said.limitUnknown}</p> : null}
    </>
  );
}
