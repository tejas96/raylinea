'use client';
import type { EnergyFigures, EnergyWindow, ResultScreen } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, Checkbox, IconButton, ShellGlyph, useFormat } from '@raylinea/ui';
import type { Ref } from 'react';
import { useLossFocus } from '../hooks/use-loss-focus';
import { StudioEnergyLosses } from './StudioEnergyLosses';
import { StudioEnergyMonths } from './StudioEnergyMonths';
import { type FootUndo, StudioFootUndo } from './StudioFootUndo';
import type { NumberEntryPick } from './StudioNumberLine';
import { YearFigure } from './StudioResultFigures';
import { Working } from './StudioSteelTile';

interface Facts {
  readonly energy: EnergyWindow;
  readonly shown: EnergyFigures;
  readonly words: StudioCanvasWords;
}

/** The year, large, with how big the design is. */
function EnergyHead({
  energy: { year, inverterKw },
  shown,
  size,
  words,
}: Facts & { size: ResultScreen['size'] }) {
  const format = useFormat();
  const { energy: said, result } = words;
  return (
    <div className="hg-energy-first">
      <p className="hg-energy-year" aria-live="polite">
        <b>{format.number(shown.kwh)}</b>
        <span>
          <span>
            {said.first}
            {year.kind === 'known' && year.coming ? <Working /> : null}
          </span>
          <small>{said.eachKw(format.number(shown.kwhPerKw))}</small>
        </span>
      </p>
      <p className="hg-energy-size">
        <span>{said.size(format.withUnit(size.kwp, 'kWp'), result.panels(size.panels))}</span>
        {inverterKw === null ? null : (
          <small>{said.inverter(format.withUnit(inverterKw, 'kW'))}</small>
        )}
      </p>
    </div>
  );
}

/** What stands behind the number: each figure large, its name, and how it is meant. */
function EnergyNumbers({ shown, words }: Pick<Facts, 'shown' | 'words'>) {
  const format = useFormat();
  const { figures: said } = words.energy;
  const percent = (value: number, digits: number) =>
    words.panel.sunShare(format.number(value, { maximumFractionDigits: digits }));
  const { sun, last } = shown;
  const figures = [
    ...(sun === null
      ? []
      : [
          { value: format.number(sun.kwhM2), name: said.sun, why: said.sunWhy(sun.years) },
          { value: percent(sun.performancePercent, 0), name: said.ratio, why: said.ratioWhy },
        ]),
    ...(sun === null || sun.ninetyKwh === null
      ? []
      : [
          {
            value: format.number(sun.ninetyKwh),
            name: said.ninety,
            why: said.ninetyWhy(format.number(shown.kwh)),
          },
        ]),
    { value: percent(shown.loadPercent, 1), name: said.load, why: said.loadWhy },
    ...(last === null
      ? []
      : [
          {
            value: format.number(last.kwh),
            name: said.last(last.year),
            why: said.lastWhy(percent(last.fallPercent, 2), last.from),
          },
        ]),
  ];
  return (
    <ul className="hg-energy-numbers">
      {figures.map(({ value, name, why }) => (
        <li key={name}>
          <b>{value}</b>
          <span>{name}</span>
          <small>{why}</small>
        </li>
      ))}
    </ul>
  );
}

/**
 * This design's own losses for every new one, and whether new designs start with others now; what was not read
 * or not saved says so, with a button to try again.
 */
function EnergyEveryDesign({ energy: { every }, words }: Pick<Facts, 'energy' | 'words'>) {
  if (every === null) return null;
  const { energy: said, tryAgain } = words;
  const trouble = (text: string, again: () => void) => (
    <span role="status">
      {text}
      <Button variant="ghost" size="sm" onClick={again}>
        {tryAgain}
      </Button>
    </span>
  );
  if (every.kind === 'failed') {
    return <div className="hg-energy-every">{trouble(said.everyUnread, every.retry)}</div>;
  }
  if (every.kind !== 'ready') return null;
  const { stands, failed, set, again } = every.value;
  return (
    <div className="hg-energy-every">
      <Checkbox label={said.every} checked={stands === 'these'} onChange={set} />
      {failed ? trouble(said.everyFailed, again) : null}
      {stands === 'others' && !failed ? <span>{said.others}</span> : null}
    </div>
  );
}

/** Where the sun's energy goes, and whether new designs lose the same. */
function EnergyGoes({
  size,
  entry,
  ...facts
}: Facts & { size: ResultScreen['size']; entry: NumberEntryPick }) {
  const within = useLossFocus();
  return (
    <div className="hg-energy-goes" ref={within}>
      <StudioEnergyLosses {...facts} entry={entry} panels={size.panels} />
      <EnergyEveryDesign {...facts} />
    </div>
  );
}

/**
 * The energy of a year: the number that every step shows, its months, and where the rest of the sun's energy
 * goes. It covers the house, so the camera keeps its view under it.
 */
export function StudioEnergyWindow({
  energy,
  result,
  tools,
  words,
  phone,
  entry,
  footRef,
}: {
  energy: EnergyWindow;
  result: Pick<ResultScreen, 'moves' | 'size'>;
  tools: FootUndo | null;
  words: StudioCanvasWords;
  phone: boolean;
  entry: NumberEntryPick;
  footRef: Ref<HTMLElement> | null;
}) {
  const { energy: said } = words;
  const { size } = result;
  const { shown, year } = energy;
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card hg-energy"
      data-part="energy"
      aria-label={said.title}
    >
      <div className="hg-panels-head hg-energy-head">
        <h2>{said.title}</h2>
        {tools === null ? null : <StudioFootUndo undo={tools} />}
        <IconButton label={words.closeCard} variant="ghost" onClick={result.moves.leave}>
          <ShellGlyph name="close" size="md" />
        </IconButton>
      </div>
      <div className="hg-energy-body">
        {shown === null ? (
          <YearFigure year={year} words={words} />
        ) : (
          <>
            <EnergyHead {...{ energy, shown, size, words }} />
            {shown.guessed ? <p className="hg-energy-why">{said.guessed}</p> : null}
            <div className="hg-energy-two">
              {shown.months === null ? null : (
                <StudioEnergyMonths months={shown.months} title={said.months} phone={phone} />
              )}
              <EnergyGoes {...{ energy, shown, words, entry, size }} />
            </div>
            <EnergyNumbers {...{ shown, words }} />
          </>
        )}
      </div>
      {year.kind === 'known' && !year.coming ? <p className="hg-energy-same">{said.same}</p> : null}
    </section>
  );
}
