'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { PanelCardView } from '@raylinea/data/react';
import type { KnownHold } from '@raylinea/domain';
import {
  Button,
  IconButton,
  Pressable,
  SegmentedControl,
  ShellGlyph,
  useFormat,
} from '@raylinea/ui';
import { type Ref, useEffect, useRef } from 'react';
import { noFitLine } from './no-fit-line';
import type { CardFacts } from './panels-card-facts';
import { StudioPanelArt } from './StudioPanelArt';
import { StudioPanelsKeep, StudioPanelsRoofs } from './StudioPanelsChange';
import { StudioPanelsHold } from './StudioPanelsHold';
import { StudioPanelsMany } from './StudioPanelsMany';
import { MoreFoot, StudioPanelsMore } from './StudioPanelsMore';
import { CardCover, CardFigures, CardLine, CardLines } from './StudioPanelsSaid';
import { StudioPanelsTiles } from './StudioPanelsTiles';

/** From this many pictures on the card is wide. */
const WIDE_FROM = 3;
/** From this many holds on, each stands under its drawing. */
const MANY_HOLDS = 4;
/** The panel's height on its chip, in CSS pixels. */
const CHIP_ART_PX = 28;

/** Which panel the card lays: a press picks another. */
function PanelChip({ card, moves, words }: CardFacts) {
  const format = useFormat();
  const { panel } = card;
  if (panel === null) return null;
  const { watt } = panel.spec;
  const name = watt === null ? panel.model : format.withUnit(watt, 'W');
  return (
    <Pressable
      className="hg-panels-chip"
      accessibilityLabel={words.panel.changePanel(`${panel.brand} ${name}`)}
      onPress={moves.openPicker}
    >
      <StudioPanelArt spec={panel.spec} tall={CHIP_ART_PX} longestMm={panel.spec.lengthMm ?? 0} />
      <span>{name}</span>
      <ShellGlyph name="chevron" size="sm" tone="current" />
    </Pressable>
  );
}

/** How a flat roof holds its panels: the ways its material allows, each as a small drawing. */
function Holds({ card, moves, words }: CardFacts) {
  const { holds } = card;
  if (holds === null) return null;
  const many = holds.options.length >= MANY_HOLDS;
  const drawn = (hold: KnownHold) => (
    <>
      <StudioPanelsHold hold={hold} />
      {words.panel.hold(hold)}
    </>
  );
  if (holds.flat) {
    // Their place stays theirs: the slider beside them does not move as it brings their roof in.
    return (
      <span className="hg-panels-holds" data-flat="true" data-many={many}>
        <span className="hg-panels-hold-choice">{drawn('flat_on')}</span>
        <span aria-hidden="true">
          {holds.options.map((hold) => (
            <span key={hold} className="hg-panels-hold-choice">
              {drawn(hold)}
            </span>
          ))}
        </span>
      </span>
    );
  }
  return (
    <div
      className="hg-panels-holds"
      role="radiogroup"
      aria-label={words.panel.holdsHow}
      data-many={many}
    >
      {holds.options.map((hold) => (
        <Pressable
          key={hold}
          className="hg-panels-hold-choice"
          accessibilityRole="radio"
          accessibilityState={{ checked: hold === holds.now }}
          onPress={() => moves.pickHold(hold)}
        >
          {drawn(hold)}
        </Pressable>
      ))}
    </div>
  );
}

/** Whichever way fits the most, upright, or along the roof, on sloped roofs. */
function Ways({ card, moves, words }: CardFacts) {
  if (card.ways === null) return null;
  const ways = ['best', 'upright', 'sideways'] as const;
  return (
    <SegmentedControl
      value={card.ways.now ?? ''}
      ariaLabel={words.panel.wayHow}
      options={ways.map((way) => ({ value: way, label: words.panel.way(way) }))}
      onChange={(value) => {
        const way = ways.find((one) => one === value);
        if (way !== undefined) moves.pickWay(way);
      }}
    />
  );
}

/** A roof that takes no panel: its reason, and the way to change it where the material is wrong. */
function TakesNone({ card, words, onRoof }: CardFacts & { onRoof: (roof: string) => void }) {
  return card.none.map((roof) => (
    <div key={roof.roof} className="hg-panels-takes-none">
      <ShellGlyph name="minus-circle" size="md" tone="current" />
      <span>{words.panel.takesNone(roof.name, roof.why, roof.material, roof.named)}</span>
      <Button variant="ghost" size="sm" onClick={() => onRoof(roof.roof)}>
        {words.panel.changeRoof}
      </Button>
    </div>
  ));
}

const titleOf = ({ change }: PanelCardView, words: CardFacts['words']): TranslatedText =>
  change === null ? words.panel.cardTitle : words.panel.changeTitle(change.what);

function CardHead({ card, words, view, onView, moves, phone }: CardFacts) {
  const format = useFormat();
  const { made } = card;
  const flat = view === 'top';
  const slope = made?.slopeDeg ?? null;
  return (
    <div className="hg-panels-head">
      <span className="hg-panels-names">
        <span className="hg-panels-title" tabIndex={-1}>
          {card.status === 'placing' ? words.panel.placing : titleOf(card, words)}
        </span>
        {made === null ? null : (
          <span className="hg-panels-line">
            {words.panel.made({
              ...made,
              slope: slope === null ? null : `${format.number(slope)}°`,
            })}
          </span>
        )}
      </span>
      {phone ? null : <StudioPanelsRoofs {...{ card, moves, words }} />}
      {/* The tools step aside for the card: it carries the one way to see the offer in 3D. */}
      <IconButton
        label={flat ? words.threeDView : words.topView}
        variant="ghost"
        onClick={() => onView(flat ? '3d' : 'top')}
      >
        <ShellGlyph name={flat ? 'box' : 'grid'} size="md" />
      </IconButton>
      <IconButton label={words.closeCard} variant="ghost" onClick={moves.close}>
        <ShellGlyph name="close" size="md" />
      </IconButton>
    </div>
  );
}

/**
 * The yes: how many panels it places. It rests until the layout is there and while every row stays, and says
 * no more than it does.
 */
function PlaceButton({ card, moves, words }: CardFacts) {
  const waits = card.status !== 'laid' || card.count === 0 || card.change?.rests != null;
  const from = card.change?.from ?? 0;
  const label: TranslatedText =
    from > 0 && !waits
      ? words.panel.changeFrom(from, card.count)
      : words.panel.place(waits ? 0 : card.count);
  return (
    <Button variant="primary" size="md" disabled={waits} onClick={moves.place}>
      {label}
    </Button>
  );
}

/** The one line beside what the panels make: why the yes rests, before what is only good to know. */
function FirstLine({ card, moves, words, phone, units }: CardFacts) {
  const format = useFormat();
  const rests = card.change?.rests ?? null;
  const none = card.noneFits;
  const noneSaid =
    none === null
      ? null
      : none.why === null
        ? words.panel.noneThisWay
        : noFitLine(none.why, words.panel, format, units);
  const why = noneSaid ?? (rests === null ? null : words.panel.layoutRests(rests));
  if (why !== null)
    return (
      <span className="hg-panels-said-line">
        <ShellGlyph name="info" size="sm" tone="secondary" />
        <span className="hg-panels-line">{why}</span>
      </span>
    );
  if (card.lines.length === 0) return null;
  return <CardLine {...{ card, moves, words: words.panel, phone, units }} />;
}

/** The offer: its head, its pictures, how the roof holds it, and how many. */
function OfferPage({
  tucked,
  onRoof,
  ...facts
}: CardFacts & { tucked: boolean; onRoof: (roof: string) => void }) {
  const { card, moves, words, phone } = facts;
  return (
    <>
      <CardHead {...facts} />
      {phone ? <StudioPanelsRoofs {...{ card, moves, words }} fill /> : null}
      {tucked ? null : (
        <>
          <TakesNone {...facts} onRoof={onRoof} />
          <StudioPanelsTiles card={card} moves={moves} words={words.panel} phone={phone} />
        </>
      )}
      <div className="hg-panels-row">
        {tucked ? null : (
          <div className="hg-panels-how">
            <PanelChip {...facts} />
            <Holds {...facts} />
            <Ways {...facts} />
          </div>
        )}
        <StudioPanelsMany card={card} moves={moves} words={words.panel} />
      </div>
    </>
  );
}

/**
 * The card's foot, the same on both its pages: what the panels make and what that does for the
 * customer, the one line that must be known first, and the yes.
 */
function CardFoot({ lines, tucked, ...facts }: CardFacts & { lines: boolean; tucked: boolean }) {
  const { card, moves, words, phone, units } = facts;
  const said = { card, moves, words: words.panel, phone, units };
  const line = lines || tucked ? null : <FirstLine {...facts} />;
  // A phone has no room for what they do for the customer beside More room, nor beside the rows' switch,
  // where it stands with what they make; no screen has it for the words beside the switch, so they stand
  // over it and the card keeps its height.
  const keeps = !lines && card.change?.keeps != null;
  const over = phone || keeps;
  const makes = (
    <span className="hg-panels-makes">
      <CardFigures {...said} />
      {phone && !keeps ? null : <CardCover {...said} />}
    </span>
  );
  return (
    <>
      {over ? (
        <span className="hg-panels-said">
          {makes}
          {line}
        </span>
      ) : null}
      <div className="hg-panels-foot">
        {over ? (
          (card.more === null || lines) && !keeps ? (
            <span className="hg-panels-said">
              <CardCover {...said} />
            </span>
          ) : null
        ) : (
          <span className="hg-panels-said">
            {makes}
            {line}
          </span>
        )}
        <span className="hg-panels-acts">
          {lines ? null : <StudioPanelsKeep {...{ card, moves, words, phone }} />}
          {card.more === null || lines ? null : (
            <Pressable className="hg-panels-link" onPress={() => moves.showMore(true)}>
              <ShellGlyph name="plus" size="sm" tone="current" />
              {words.panel.moreRoom}
            </Pressable>
          )}
          <PlaceButton {...facts} />
        </span>
      </div>
    </>
  );
}

/** How many pictures stand side by side on the card. */
const widest = (card: PanelCardView, makes: boolean): number =>
  makes ? (card.more?.tiles.length ?? 0) : Math.max(card.pictures.length, card.sides.length);

/** The page's title takes the focus as one page gives way to the other. */
function usePageFocus(page: PanelCardView['page'] | 'lines') {
  const part = useRef<HTMLDivElement>(null);
  const shown = useRef(page);
  useEffect(() => {
    if (shown.current === page) return;
    shown.current = page;
    part.current?.querySelector<HTMLElement>('.hg-panels-title')?.focus();
  }, [page]);
  return part;
}

/**
 * *Place panels like this?* — one finished layout on the roof, the other
 * ways as pictures of the same roof, how the roof holds them, how many, and one yes. Nothing is
 * placed or saved before it.
 */
export function StudioPanelsCard({
  footRef,
  onRoof,
  ...facts
}: CardFacts & {
  readonly footRef: Ref<HTMLElement> | null;
  /** Into the Roof step, with this roof open. */
  readonly onRoof: (roof: string) => void;
}) {
  const { card, moves, words, phone } = facts;
  const lines = card.linesOpen && card.lines.length > 0;
  // On a phone the keys stand under the card: the pictures step aside while a number is typed.
  const tucked = phone && card.typing && !lines;
  const more = card.page === 'more' ? card.more : null;
  const makes = more !== null;
  const part = usePageFocus(lines ? 'lines' : makes ? 'more' : 'offer');
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card"
      data-part="card"
      data-narrow={lines || widest(card, makes) < WIDE_FROM}
      aria-label={titleOf(card, words)}
    >
      <div ref={part} className="hg-panels-page">
        {lines ? (
          <CardLines
            {...{ card, moves, words: words.panel, units: facts.units }}
            close={words.closeCard}
          />
        ) : makes ? (
          <StudioPanelsMore {...facts} more={more} />
        ) : (
          <OfferPage {...facts} tucked={tucked} onRoof={onRoof} />
        )}
        {makes ? (
          <MoreFoot {...facts} more={more} lines={lines} />
        ) : (
          <CardFoot {...facts} lines={lines} tucked={tucked} />
        )}
      </div>
    </section>
  );
}
