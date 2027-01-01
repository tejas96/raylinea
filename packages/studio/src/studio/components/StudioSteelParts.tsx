'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { SteelPartsView, SteelPrice, SteelWalkPartLine } from '@raylinea/data/react';
import type { MeasurementSystem, SteelPartLine } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, IconButton, ShellGlyph, useFormat } from '@raylinea/ui';
import type { Ref } from 'react';
import { stockLength } from './steel-bar-length';

type PartsWords = StudioCanvasWords['steel']['parts'];
type Format = ReturnType<typeof useFormat>;

/** The concrete is written to a hundredth; an area and the grout's litres to a tenth. */
const HUNDREDTHS = 2;
const TENTHS = 1;
const PERCENT = 100;

/**
 * A line's count in the reader's format, its unit beside it where it has one. A
 * length, an area and a volume follow the m/ft switch — one family of units on the screen — the grout
 * in litres either way.
 */
function countOf(
  line: SteelPartLine,
  format: Format,
  words: PartsWords,
  units: MeasurementSystem,
): string {
  if (line.count === null) return words.notTyped;
  switch (line.unit) {
    case null:
      return format.number(line.count);
    case 'm':
      return format.steelLength(line.count, units);
    case 'm²':
      return format.area(line.count, units, TENTHS);
    case 'm³':
      return format.volume(line.count, units, HUNDREDTHS);
    case 'L':
      return format.withUnit(line.count, line.unit, { maximumFractionDigits: TENTHS });
  }
}

/** One line of a list of parts: its name, its size after it, its count at the end. */
export function PartLine({
  name,
  size,
  count,
  said = false,
}: {
  name: string;
  size: string | null;
  count: string;
  /** The count is words: who gives it. */
  said?: boolean;
}) {
  return (
    <li className="hg-steel-part">
      <span className="hg-steel-part-name">
        {name}
        {size === null ? null : <span className="hg-steel-part-size">{size}</span>}
      </span>
      <span className="hg-steel-part-count" data-said={said}>
        {count}
      </span>
    </li>
  );
}

/** A part of the steel as its line: How it is built's too. */
export function PartRow({
  line,
  words,
  units,
}: {
  line: SteelPartLine;
  words: PartsWords;
  units: MeasurementSystem;
}) {
  const count = countOf(line, useFormat(), words, units);
  return (
    <PartLine
      name={words.part(line.part)}
      size={line.size}
      count={count}
      said={line.count === null}
    />
  );
}

/** A walkway's part in the reader's format: kilos whole, a length as the steel's, the rest counted. */
function walkFigure(line: SteelWalkPartLine, format: Format, units: MeasurementSystem): string {
  if (line.unit === 'kg') return format.withUnit(Math.round(line.count), 'kg');
  if (line.unit === 'm') return format.steelLength(line.count, units);
  return format.number(line.count);
}

/** Each walkway's own parts, by its number: only what it has. */
function PartsWalks({
  walks,
  words,
  units,
}: {
  walks: SteelPartsView['walks'];
  words: PartsWords;
  units: MeasurementSystem;
}) {
  const format = useFormat();
  if (walks.length === 0) return null;
  return (
    <section className="hg-steel-parts-group" aria-label={words.walks}>
      <h3 className="hg-steel-more-head">{words.walks}</h3>
      {walks.map(({ number, lines }) => (
        <ul key={number} className="hg-steel-parts" aria-label={words.walk(number)}>
          <li className="hg-steel-part">
            <b className="hg-steel-part-name">{words.walk(number)}</b>
          </li>
          {lines.map((line) => (
            <PartLine
              key={line.part}
              name={words.walkPart(line.part)}
              size={line.size}
              count={walkFigure(line, format, units)}
            />
          ))}
        </ul>
      ))}
    </section>
  );
}

/** One figure: big, with what it is under it. */
function Figure({
  value,
  said,
  more = null,
}: {
  value: string;
  said: string;
  more?: string | null;
}) {
  return (
    <span className="hg-steel-figure">
      <b>{value}</b>
      <span>{said}</span>
      {more === null ? null : <span>{more}</span>}
    </span>
  );
}

/** The price of the whole bars, for a reader who may see it; or why it is not here. */
function PriceFigure({
  price,
  aluminiumKg,
  words,
  again,
}: {
  price: SteelPrice;
  /** The aluminium bars, which are in no price: the price names them. */
  aluminiumKg: number;
  words: PartsWords;
  again: TranslatedText;
}) {
  const format = useFormat();
  const aluminium = Math.round(aluminiumKg);
  switch (price.kind) {
    case 'priced':
      // Each to the smallest coin (paise for INR) only where it has some, never rounded: a whole sum
      // reads "₹95,990", not ".00". The rate is a figure of its own, in the words under the sum, not a
      // column beside it.
      return (
        <Figure
          value={format.moneyPlain(price.amount)}
          said={words.price(format.withUnit(price.kg, 'kg'), format.moneyPlain(price.ratePerKg))}
          more={aluminium > 0 ? words.notPriced(format.withUnit(aluminium, 'kg')) : null}
        />
      );
    case 'asking':
      return (
        <span className="hg-steel-figure" aria-busy="true">
          <span className="hg-panel-bone" />
          <span className="hg-panel-bone" data-short="true" />
        </span>
      );
    case 'no_rate':
      return (
        <span className="hg-steel-figure" data-quiet="true">
          <ShellGlyph name="rupee" size="md" tone="current" />
          <span className="hg-steel-figure-said">
            <b className="hg-steel-figure-word">{words.addPrice}</b>
            <span>{words.addPriceWhere}</span>
          </span>
        </span>
      );
    case 'offline':
      return (
        <span className="hg-steel-figure" data-quiet="true" role="status">
          <ShellGlyph name="cloud-off" size="md" tone="current" />
          <span>{words.offline}</span>
          {price.retry === null ? null : (
            <Button variant="ghost" size="sm" onClick={price.retry}>
              {again}
            </Button>
          )}
        </span>
      );
    case 'failed':
      return (
        <span className="hg-steel-figure" data-quiet="true" role="status">
          <span>{words.failed}</span>
          <Button variant="ghost" size="sm" onClick={price.retry}>
            {again}
          </Button>
        </span>
      );
  }
}

/**
 * The figures at the top: kilos, whole bars, what is left over, and the price where it may show. Steel of
 * brackets alone has no bar to weigh, cut or price: its list stands with no figures over it.
 */
function Figures({
  parts,
  words,
  units,
  again,
  unweighed,
}: {
  parts: SteelPartsView;
  words: PartsWords;
  units: MeasurementSystem;
  again: TranslatedText;
  /** Said under the kilos: what they leave out. */
  unweighed: StudioCanvasWords['steel']['unweighed'];
}) {
  const format = useFormat();
  const bar = stockLength(format, parts.barM, units);
  if (parts.bars === 0 && parts.kg === 0 && parts.unweighed === null) return null;
  return (
    <div className="hg-steel-figures" data-priced={parts.price !== null}>
      <Figure
        value={format.withUnit(Math.round(parts.kg), 'kg')}
        said={words.inFrames}
        more={parts.unweighed === null ? null : unweighed[parts.unweighed]}
      />
      <Figure value={format.number(parts.bars)} said={words.barsOf(parts.bars, bar)} />
      <Figure
        value={`${format.number(Math.round(parts.leftOver * PERCENT))} %`}
        said={words.leftOver}
      />
      {parts.price === null ? null : (
        <PriceFigure
          price={parts.price}
          aluminiumKg={parts.aluminiumKg}
          words={words}
          again={again}
        />
      )}
    </div>
  );
}

/**
 * Parts: the kilos, the whole bars to buy and what is left over, every
 * part by its group with its size and count, and the civil quantities. The price
 * stands only for a reader with the right to see it; with no connection every count stays and only the
 * price says so. × closes it.
 */
export function StudioSteelParts({
  parts,
  words,
  units,
  onClose,
  footRef,
}: {
  /** `null` while the parts are counted. */
  parts: SteelPartsView | null;
  words: StudioCanvasWords;
  units: MeasurementSystem;
  onClose: () => void;
  footRef: Ref<HTMLElement> | null;
}) {
  const own = words.steel.parts;
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card hg-steel-sheet"
      data-part="steel-parts"
      aria-label={own.title}
    >
      {/* The title, × and the totals stay in sight: only the list under them scrolls. */}
      <div className="hg-panels-page hg-steel-parts-top">
        <div className="hg-panels-head">
          <span className="hg-panels-names">
            <span className="hg-panels-title">{own.title}</span>
          </span>
          <IconButton label={words.closeCard} variant="ghost" onClick={onClose}>
            <ShellGlyph name="close" size="md" />
          </IconButton>
        </div>
        {parts === null ? (
          <div className="hg-steel-figures" aria-busy="true">
            <span className="hg-panels-line">{own.making}</span>
          </div>
        ) : (
          <Figures
            parts={parts}
            words={own}
            units={units}
            again={words.steel.retry}
            unweighed={words.steel.unweighed}
          />
        )}
      </div>
      {parts === null ? null : (
        <div className="hg-panels-page hg-steel-parts-list">
          {/* Rows an engineer draws: named, with no kilos and no price of theirs counted. */}
          {parts.byEngineer.length === 0 ? null : (
            <p className="hg-panels-line" role="note">
              {own.byEngineer(parts.byEngineer)}
            </p>
          )}
          {parts.groups.map(({ group, lines }) => (
            <section
              key={group}
              className="hg-steel-parts-group"
              aria-label={own.group(group, parts.aluminiumKg > 0)}
            >
              <h3 className="hg-steel-more-head">{own.group(group, parts.aluminiumKg > 0)}</h3>
              <ul className="hg-steel-parts">
                {lines.map((line) => (
                  <PartRow
                    key={`${line.part}|${line.size ?? ''}`}
                    {...{ line, units, words: own }}
                  />
                ))}
              </ul>
            </section>
          ))}
          <PartsWalks walks={parts.walks} words={own} units={units} />
        </div>
      )}
      {/* Pinned at the sheet's foot under the list that scrolls: a person who opens Parts reads it. */}
      <p className="hg-panels-line hg-steel-disclaimer">{own.disclaimer}</p>
    </section>
  );
}
