'use client';
import type { BomCard, BomSizesOffered, SteelOwnSize } from '@raylinea/data/react';
import { type StepInHand, WIRING_CABLE_MAX_MM2 } from '@raylinea/domain';
import { numberFieldWords, type StudioCanvasWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { Button, NumberField, SegmentedControl, Select, ShellGlyph } from '@raylinea/ui';
import { useState } from 'react';
import { typedRefused } from '../hooks/use-done-keeps';
import type { FieldFacts } from './StudioBomOrder';
import { OwnSize } from './StudioSteelOwnSize';
import { Working } from './StudioSteelTile';

type Cable = Extract<BomSizesOffered, { readonly of: 'cable' }>;
type Bar = Extract<BomSizesOffered, { readonly of: 'bar' }>;

/** The choice that opens a field to type in, beside the ones the market has. */
const OTHER = 'other';

const keyOf = ({ mm2, metal }: Cable['now']) => `${metal}|${mm2}`;

/** A cable: the size of the drawings with the ones next to it, or any other. */
function CableSizes({ sizes, words, say, act }: FieldFacts & { sizes: Cable }) {
  const t = useTranslate();
  const { card, mm2 } = words.change;
  const { offers, now } = sizes;
  const [typing, setTyping] = useState(false);
  const mixed = offers.some(({ metal }) => metal !== now.metal);
  const offered = offers.some((offer) => keyOf(offer) === keyOf(now));
  const value = typing || !offered ? OTHER : keyOf(now);
  return (
    <>
      <SegmentedControl
        fill
        label={card.size}
        value={value}
        options={[
          ...offers.map((offer) => ({
            value: keyOf(offer),
            label: mm2(offer.mm2, mixed ? offer.metal : null, say),
          })),
          { value: OTHER, label: card.other },
        ]}
        onChange={(picked) => {
          const to = offers.find((offer) => keyOf(offer) === picked);
          setTyping(to === undefined);
          if (to !== undefined) act({ do: 'size', to });
        }}
      />
      {value === OTHER ? (
        <NumberField
          ariaLabel={card.size}
          value={now.mm2}
          min={0.5}
          outOfRange="refuse"
          onRefused={typedRefused}
          max={WIRING_CABLE_MAX_MM2}
          precision={1}
          steppers={false}
          unit="mm²"
          words={numberFieldWords(t)}
          onCommit={(typed) => act({ do: 'size', to: { mm2: typed, metal: now.metal } })}
        />
      ) : null}
    </>
  );
}

/** A steel bar: the market's sections of its shape, or one from a maker's table; and the metal it is bought in. */
function BarSizes({
  sizes,
  line,
  words,
  hand,
  closeLabel,
  act,
  onOwn,
}: FieldFacts & {
  sizes: Bar;
  hand: StudioCanvasWords['steel']['hand'];
  closeLabel: StudioCanvasWords['closeCard'];
  onOwn: (typed: SteelOwnSize) => boolean;
}) {
  const { card } = words.change;
  const { shape, offers, now } = sizes;
  const [typing, setTyping] = useState(false);
  // A maker's own profile, or a bar of aluminium, has no other size in the market's tables.
  if (shape === null || !sizes.steel) return null;
  const metal = line.change?.metal ?? 'steel';
  const value = (typing ? undefined : offers.find(({ name }) => name === now)?.key) ?? OTHER;
  return (
    <>
      <Select
        label={card.size}
        placeholder={card.size}
        closeLabel={closeLabel}
        value={value}
        options={[
          ...offers.map(({ key, name }) => ({ value: key, label: name })),
          { value: OTHER, label: card.other },
        ]}
        onChange={(picked) => {
          const to = offers.find(({ key }) => key === picked);
          setTyping(to === undefined);
          if (to !== undefined) act({ do: 'size', to: { section: to.size } });
        }}
      />
      {value === OTHER ? (
        <OwnSize
          shape={shape}
          words={hand}
          onUse={(typed) => {
            const used = onOwn(typed);
            if (used) setTyping(false);
            return used;
          }}
        />
      ) : null}
      <SegmentedControl
        fill
        label={card.metal}
        value={metal}
        options={[
          { value: 'steel', label: card.steel },
          { value: 'aluminium', label: card.aluminium },
        ]}
        onChange={(to) => act({ do: 'metal', to: to === 'aluminium' ? to : 'steel' })}
      />
    </>
  );
}

/** What the drawings show and this line does not, and where the two are made one again. */
function Differs({
  card,
  counting,
  words,
  onDraw,
  toStep,
}: Pick<FieldFacts, 'words'> & {
  card: BomCard;
  counting: boolean;
  onDraw: () => void;
  toStep: (step: StepInHand) => void;
}) {
  const { card: said } = words.change;
  const { labels } = card.line;
  if (counting) {
    return (
      <p className="hg-bom-wait" role="status">
        <Working now />
        {words.counting}
      </p>
    );
  }
  const size = labels.find((label) => label.kind === 'size');
  const metal = labels.some((label) => label.kind === 'metal');
  if (size === undefined && !metal) return null;
  const step = card.sizes?.of === 'cable' ? 'wiring' : 'structure';
  return (
    <div className="hg-bom-differ">
      <ShellGlyph name="alert-triangle" size="md" tone="current" />
      <div>
        {size === undefined ? null : (
          <p>
            {said.shown(size.drawn)} {step === 'wiring' ? said.follow : null}
          </p>
        )}
        {metal ? <p>{said.metalWhy}</p> : null}
        {size === undefined || metal ? null : (
          <Button
            variant="secondary"
            size="md"
            onClick={card.canDraw ? onDraw : () => toStep(step)}
          >
            {card.canDraw ? said.draw : said.changeIn(step)}
          </Button>
        )}
      </div>
    </div>
  );
}

/** The size a line is bought in, whatever the drawings show; it says so where they differ. */
export function BomSizeFields({
  card,
  counting,
  canvas,
  onOwn,
  onDraw,
  toStep,
  ...facts
}: FieldFacts & {
  card: BomCard;
  counting: boolean;
  canvas: StudioCanvasWords;
  onOwn: (typed: SteelOwnSize) => boolean;
  onDraw: () => void;
  toStep: (step: StepInHand) => void;
}) {
  const { sizes } = card;
  if (sizes === null) return null;
  return (
    <div className="hg-bom-field">
      {sizes.of === 'cable' ? (
        <CableSizes {...facts} sizes={sizes} />
      ) : (
        <BarSizes
          {...{ ...facts, sizes, onOwn }}
          hand={canvas.steel.hand}
          closeLabel={canvas.closeCard}
        />
      )}
      <Differs {...{ card, counting, onDraw, toStep }} words={facts.words} />
    </div>
  );
}
