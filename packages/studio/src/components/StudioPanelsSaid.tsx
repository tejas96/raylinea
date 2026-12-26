'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { PanelCardView, PanelsMoves } from '@raylinea/data/react';
import { FIGURE_SLOT, type MeasurementSystem, type PanelLineSaid } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, IconButton, Pressable, ShellGlyph, useFormat } from '@raylinea/ui';

export interface SaidFacts {
  readonly card: PanelCardView;
  readonly moves: PanelsMoves;
  readonly words: StudioCanvasWords['panel'];
  readonly phone: boolean;
  readonly units: MeasurementSystem;
}

/** "7 kWp, about 9,900 kWh a year". */
export function CardFigures({ card, words }: Pick<SaidFacts, 'card' | 'words'>) {
  const format = useFormat();
  if (card.status !== 'laid') {
    return (
      <span className="hg-panels-figures">
        <span className="hg-panel-bone" />
      </span>
    );
  }
  const kwh = card.kwh === null ? null : format.number(card.kwh);
  const [before = '', after = ''] = words.figures(kwh, card.energyComing).split(FIGURE_SLOT);
  return (
    <span className="hg-panels-figures" aria-live="polite">
      {before}
      <b>{format.withUnit(card.kwp, 'kWp')}</b>
      {after}
    </span>
  );
}

/** What the panels do for the customer, in one quiet line; `null` where nothing is known of the need. */
export function CardCover({ card, words }: Pick<SaidFacts, 'card' | 'words'>) {
  const format = useFormat();
  const { covers, togetherKwp } = card;
  if (card.status !== 'laid') return <span className="hg-panel-bone" data-short="true" />;
  if (covers === null) return null;
  const line =
    covers.kind === 'bill'
      ? words.coversBill(
          covers.percent,
          format.money(covers.bill.amount, { fractionDigits: 0 }),
          covers.tariff === null ? null : format.money(covers.tariff),
        )
      : covers.kind === 'load'
        ? words.load(format.number(covers.kw), covers.over)
        : words.wholeRoof;
  const whole = togetherKwp === null || covers.kind === 'roof';
  return (
    <span className="hg-panels-line">
      {whole ? line : words.together(format.withUnit(togetherKwp, 'kWp'), line)}
    </span>
  );
}

/** A line's words, with the market's own figures. */
export function useLineWords({ words, units }: Pick<SaidFacts, 'words' | 'units'>) {
  const format = useFormat();
  const { cellsFrom } = format.pack.panels.netMetering;
  const date = cellsFrom === null ? null : format.date(cellsFrom);
  const figures = {
    number: (value: number) => format.number(value),
    metres: (value: number) => format.roofLength(value, units, false),
    date,
  };
  return (line: PanelLineSaid, short: boolean) => words.line(line, figures, short);
}

/** The roof whose parapet is to be checked, opened on its height; the card waits meanwhile. */
const seeParapet = (
  { roofs }: Extract<PanelLineSaid, { kind: 'check_wall' }>,
  { changeAt }: PanelsMoves,
): void => {
  const [roof] = roofs;
  if (roof !== undefined) changeAt({ roof, number: 'parapet_height' });
};

/** The roof whose height is in doubt, opened: its sheet says how to put it right; the card waits meanwhile. */
const seeHeight = (
  { roofs }: Extract<PanelLineSaid, { kind: 'check_height' }>,
  { changeAt }: PanelsMoves,
): void => {
  const [roof] = roofs;
  if (roof !== undefined) changeAt({ roof });
};

/** The card's one line: the most serious, and how many more wait behind it. */
export function CardLine({ card, moves, words, phone, units }: SaidFacts) {
  const wordsOf = useLineWords({ words, units });
  const [line, ...others] = card.lines;
  if (line === undefined) return null;
  return (
    <span className="hg-panels-said-line">
      {line.kind === 'way_up' ? (
        <Pressable className="hg-panels-link" onPress={moves.openWayUp}>
          <ShellGlyph name="person-standing" size="sm" tone="current" />
          {wordsOf(line, phone)}
        </Pressable>
      ) : (
        <span className="hg-panels-warn">
          <ShellGlyph name="alert-triangle" size="sm" tone="current" />
          <span>{wordsOf(line, phone)}</span>
        </span>
      )}
      {line.kind === 'open_edge' ? (
        <Pressable className="hg-panels-link" onPress={moves.railOffer}>
          {words.addRail}
        </Pressable>
      ) : null}
      {line.kind === 'check_wall' ? (
        <Pressable className="hg-panels-link" onPress={() => seeParapet(line, moves)}>
          {words.setWall}
        </Pressable>
      ) : null}
      {line.kind === 'check_height' ? (
        <Pressable className="hg-panels-link" onPress={() => seeHeight(line, moves)}>
          {words.seeHeight}
        </Pressable>
      ) : null}
      {others.length === 0 ? null : (
        <Pressable
          className="hg-panels-more"
          accessibilityLabel={words.moreLines(others.length)}
          onPress={() => moves.showLines(true)}
        >
          +{others.length}
        </Pressable>
      )}
    </span>
  );
}

/** Every line of the card, in the pictures' place: each with its own act. */
export function CardLines({
  card,
  moves,
  words,
  units,
  close,
}: Omit<SaidFacts, 'phone'> & { close: TranslatedText }) {
  const wordsOf = useLineWords({ words, units });
  return (
    <>
      <div className="hg-panels-head">
        <IconButton label={words.backToCard} variant="ghost" onClick={() => moves.showLines(false)}>
          <ShellGlyph name="chevron-left" size="md" />
        </IconButton>
        <span className="hg-panels-names">
          <span className="hg-panels-title" tabIndex={-1}>
            {words.linesTitle(card.lines.length)}
          </span>
        </span>
        <IconButton label={close} variant="ghost" onClick={moves.close}>
          <ShellGlyph name="close" size="md" />
        </IconButton>
      </div>
      <ul className="hg-panels-know">
        {card.lines.map((line) => (
          <li key={wordsOf(line, false)}>
            <span className="hg-panels-warn">
              <ShellGlyph
                name={line.kind === 'way_up' ? 'person-standing' : 'alert-triangle'}
                size="sm"
                tone="current"
              />
              <span>
                {line.kind === 'way_up' ? words.wayUpWhy(card.noWayUp) : wordsOf(line, false)}
              </span>
            </span>
            {line.kind === 'way_up' ? (
              <Button variant="secondary" size="sm" onClick={moves.openWayUp}>
                {words.wayUpShow}
              </Button>
            ) : null}
            {line.kind === 'open_edge' ? (
              <Button variant="secondary" size="sm" onClick={moves.railOffer}>
                {words.addRail}
              </Button>
            ) : null}
            {line.kind === 'check_wall' ? (
              <Button variant="secondary" size="sm" onClick={() => seeParapet(line, moves)}>
                {words.setWall}
              </Button>
            ) : null}
            {line.kind === 'check_height' ? (
              <Button variant="secondary" size="sm" onClick={() => seeHeight(line, moves)}>
                {words.seeHeight}
              </Button>
            ) : null}
          </li>
        ))}
      </ul>
    </>
  );
}
