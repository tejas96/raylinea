'use client';
import type { SteelFloorView, SteelRoofMoves } from '@raylinea/data/react';
import { FLOOR_COATS, type MeasurementSystem, STEEL_FALL_IN } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, Chip, SegmentedControl, Switch } from '@raylinea/ui';
import { Fragment, type Ref } from 'react';
import { fallHeld } from '../hooks/steel-fall-held';
import { StudioSteelAskNumber } from './StudioSteelAskNumber';
import { namedOf, person, Unusual } from './StudioSteelAskParts';
import { Purlins, Rafters, Ribs } from './StudioSteelAskSheet';
import { StudioSteelPartFoot } from './StudioSteelPartFoot';
import { SteelTapButton } from './StudioSteelTaps';

/** The arrow a fall turns, by 5° a step. */
const WAY_STEP_DEG = 5;
const FULL_TURN = 360;
/** A layer over the slab: tile and screed, coba, soil. */
const LAYER_MOST_MM = 600;
const LAYER_STEP_MM = 5;

interface FloorFacts {
  readonly floor: SteelFloorView;
  readonly moves: SteelRoofMoves;
  readonly words: StudioCanvasWords;
  readonly units: MeasurementSystem;
}

/**
 * What this roof is asked, as the roof table gives it: a slab's fall, marks, layer and slab; else a
 * sheet's purlins and ribs, a seam roof's seams, a tiled roof's rafters — the card's own questions,
 * said here of this roof alone.
 */
function RoofRows(facts: FloorFacts) {
  const { floor, moves, words, units } = facts;
  const said = { ask: { floor: floor.floor, starts: floor.starts }, words, units };
  const own = { ...said, moves: { ...moves, answer: moves.floorSaid } };
  return floor.asks.map((ask) => {
    switch (ask) {
      case 'slab':
        return (
          <Fragment key={ask}>
            <FallRows {...facts} />
            <LayerRow {...facts} />
            <SlabRows {...facts} />
          </Fragment>
        );
      case 'purlins':
        return <Purlins key={ask} {...own} />;
      case 'ribs':
      case 'seams':
        return <Ribs key={ask} {...own} seams={ask === 'seams'} />;
      default:
        return <Rafters key={ask} {...own} />;
    }
  });
}

/** How the floor falls: level until set, then 1 in N toward the drains or an arrow turned (`E32`). */
function FallRows({ floor, moves, words }: FloorFacts) {
  const own = words.steel.roofs.sheets.floor;
  const named = namedOf(words);
  const now = floor.floor;
  const fallTo = now?.fallTo;
  const arrow = fallTo !== undefined && fallTo !== 'drains' ? fallTo : null;
  const set = now?.fallIn !== undefined;
  return (
    <>
      <StudioSteelAskNumber
        {...named(own.fall)}
        value={now?.fallIn?.value ?? floor.fallStart}
        min={STEEL_FALL_IN.min}
        max={STEEL_FALL_IN.max}
        step={10}
        unit=""
        digits={0}
        mark={floor.fallStart}
        shownAs={(n) => (set ? own.fallIn(Math.round(n)) : own.level)}
        onSet={(value) => moves.floorSaid({ fallIn: { value, ...person } })}
      />
      {set ? (
        <>
          <Button
            variant="ghost"
            size="md"
            onClick={() => moves.floorSaid({ fallIn: null, fallTo: null })}
          >
            {own.setLevel}
          </Button>
          <SegmentedControl
            label={own.toward}
            value={arrow === null ? 'drains' : 'arrow'}
            options={[
              { value: 'drains', label: own.towardDrains },
              { value: 'arrow', label: own.towardArrow },
            ]}
            onChange={(value) =>
              moves.floorSaid({ fallTo: value === 'arrow' ? { deg: 0 } : 'drains' })
            }
          />
        </>
      ) : null}
      {arrow === null ? null : (
        <StudioSteelAskNumber
          {...named(own.way)}
          value={arrow.deg}
          min={0}
          max={FULL_TURN - WAY_STEP_DEG}
          step={WAY_STEP_DEG}
          unit="°"
          digits={0}
          shownAs={own.wayFacing}
          onLive={(deg) => fallHeld.set(deg === null ? null : { roof: floor.roof, deg })}
          onSet={(deg) => moves.floorSaid({ fallTo: { deg } })}
        />
      )}
      <SteelTapButton
        tap="drains"
        said={own.drains(now?.drains?.length ?? 0)}
        moves={moves}
        words={words}
      />
      <SteelTapButton
        tap="joints"
        said={own.joints(now?.joints?.length ?? 0)}
        moves={moves}
        words={words}
      />
      <SteelTapButton
        tap="ends"
        said={own.ends(now?.ends?.length ?? 0)}
        moves={moves}
        words={words}
      />
    </>
  );
}

/** The layer on the slab a material has: a garden's soil, tile and screed, a coba; `null` with none. */
function layerOf({ floor, words }: Pick<FloorFacts, 'floor' | 'words'>) {
  const said = words.steel.roofs.sheets;
  const now = floor.floor;
  if (floor.material === 'roof_garden') {
    const value = now?.soilMm?.value ?? floor.starts.soilMm;
    return { name: said.soil, value, fact: 'soilMm' as const };
  }
  if (floor.material === 'tiles_on_rcc') {
    const value = now?.tileMm?.value ?? floor.starts.tileMm;
    return { name: said.tile, value, fact: 'tileMm' as const };
  }
  if (floor.material !== 'brick_terrace') return null;
  return {
    name: said.coba,
    value: now?.cobaMm?.value ?? floor.starts.cobaMm,
    fact: 'cobaMm' as const,
  };
}

/** What lies on the slab, by the roof's material. */
function LayerRow({ floor, moves, words }: FloorFacts) {
  const named = namedOf(words);
  const layer = layerOf({ floor, words });
  if (layer === null) return null;
  return (
    <StudioSteelAskNumber
      {...named(layer.name)}
      value={layer.value}
      min={0}
      max={LAYER_MOST_MM}
      step={LAYER_STEP_MM}
      unit="mm"
      digits={0}
      onSet={(value) => moves.floorSaid({ [layer.fact]: { value, ...person } })}
    />
  );
}

/** The slab: its thickness and what is in it, its coat and who restores it round the blocks. */
function SlabRows({ floor, moves, words }: FloorFacts) {
  const said = words.steel.roofs.sheets;
  const own = said.floor;
  const named = namedOf(words);
  const now = floor.floor;
  const coated = now?.coat === 'paint' || now?.coat === 'waterproof';
  return (
    <>
      <StudioSteelAskNumber
        {...named(said.slab)}
        value={now?.slabMm?.value ?? floor.starts.slabMm}
        min={50}
        max={600}
        step={5}
        unit="mm"
        digits={0}
        onSet={(value) => moves.floorSaid({ slabMm: { value, ...person } })}
      />
      <Unusual when={floor.unusual.slab} words={words} />
      <Switch
        label={said.slabHas}
        checked={now?.slabHas !== undefined}
        onChange={(on) => moves.floorSaid({ slabHas: on ? 'cables' : null })}
      />
      <SegmentedControl
        label={own.coat}
        value={now?.coat ?? ''}
        options={FLOOR_COATS.map((value) => ({ value, label: said.coat(value) }))}
        onChange={(value) => {
          const coat = FLOOR_COATS.find((each) => each === value);
          if (coat !== undefined) moves.floorSaid({ coat });
        }}
      />
      {coated ? (
        <Switch
          label={own.ourScope}
          description={own.coatScope}
          checked={now?.coatScope === 'ours'}
          onChange={(on) => moves.floorSaid({ coatScope: on ? 'ours' : null })}
        />
      ) : null}
    </>
  );
}

/**
 * The floor (`T-M05-005`, `E32`, More → *The floor*): one roof at a time — how it falls and toward
 * what, the slab's thickness and what is in it, its coat and who restores it, the tile and screed, a
 * coba, a garden's soil; the drains, slab joints and house ends it has marked. Each change is one Undo
 * step and the steel is worked out again. A sheet that changes the steel has no ×: *Done* closes it.
 */
export function StudioSteelFloor({
  canUndo,
  onUndo,
  onDone,
  footRef,
  ...facts
}: FloorFacts & {
  canUndo: boolean;
  onUndo: () => void;
  onDone: () => void;
  footRef: Ref<HTMLElement> | null;
}) {
  const { floor, moves, words } = facts;
  const said = words.steel.roofs;
  const own = said.sheets.floor;
  const shown = floor.roofs.find((roof) => roof.id === floor.roof);
  const roofName = shown?.roof == null ? null : said.roofName(shown.roof);
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card hg-steel-sheet"
      data-part="steel-floor"
      aria-label={own.title}
    >
      <div className="hg-panels-page">
        <div className="hg-panels-head">
          <span className="hg-panels-names">
            <span className="hg-panels-title">{own.title}</span>
            {roofName === null ? null : (
              <span className="hg-panels-line">
                {own.of(roofName, said.material(floor.material))}
              </span>
            )}
          </span>
        </div>
        <div className="hg-steel-ask-body">
          {floor.roofs.length > 1 ? (
            <div className="hg-steel-ask-chips">
              {floor.roofs.map((roof) => (
                <Chip
                  key={roof.id}
                  active={roof.id === floor.roof}
                  onClick={() => moves.floorRoof(roof.id)}
                >
                  {roof.roof === null ? said.material(roof.material) : said.roofName(roof.roof)}
                </Chip>
              ))}
            </div>
          ) : null}
          <RoofRows {...facts} />
        </div>
        <StudioSteelPartFoot kind="ask" {...{ canUndo, words, onUndo, onDone }} />
      </div>
    </section>
  );
}
