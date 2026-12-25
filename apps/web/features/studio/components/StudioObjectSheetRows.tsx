'use client';
import type { ObjectPicked, ObjectsScreen } from '@raylinea/data/react';
import { type MeasurementSystem, OBJECT_SHAPES } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, SegmentedControl, Switch, useFormat } from '@raylinea/ui';
import { type NumberEntryPick, StudioNumberLine } from './StudioNumberLine';

/**
 * The picked thing's sheet's own rows beside its numbers (`StudioObjectBar`'s `NumberLine`): where
 * a tank stands, its Turn, and the two switches, Casts shadow and Blocks panels.
 */

/**
 * Stands on, for a kind with types (a water tank: roof, steel stand, concrete base; owner
 * 2026-12-05): one tap swaps the model where it stands, one Undo step.
 */
export function TypeLine({
  picked,
  objects,
  words,
}: {
  picked: ObjectPicked;
  objects: ObjectsScreen;
  words: StudioCanvasWords;
}) {
  const { types } = picked;
  if (types === null) return null;
  return (
    <div className="hg-studio-object-type">
      <SegmentedControl
        label={words.objectStandsOn}
        options={types.map((kind) => ({ value: kind, label: words.objectTypeName(kind) }))}
        value={picked.kind}
        onChange={(value) => {
          const kind = types.find((each) => each === value);
          if (kind !== undefined) objects.moves.setType(kind);
        }}
      />
    </div>
  );
}

/**
 * Shape, the POC's Rectangle or Round (owner 2026-12-05): a shape other than the kind's draws a
 * plain block of that shape; its own shape again brings its model back. One Undo step.
 */
export function ShapeLine({
  picked,
  objects,
  words,
}: {
  picked: ObjectPicked;
  objects: ObjectsScreen;
  words: StudioCanvasWords;
}) {
  const { shape } = picked;
  if (shape === null) return null;
  return (
    <div className="hg-studio-object-type">
      <SegmentedControl
        label={words.objectShape}
        options={OBJECT_SHAPES.map((each) => ({ value: each, label: words.objectShapeName(each) }))}
        value={shape}
        onChange={(value) => {
          const next = OBJECT_SHAPES.find((each) => each === value);
          if (next !== undefined) objects.moves.setShape(next);
        }}
      />
    </div>
  );
}

/**
 * The picked thing's Turn row in its sheet (owner 2026-12-05: a thing can be turned,
 * as Reslink's Size sheet turns it): its turn from north, the slider shown with − and +, and the
 * switch to type it, as each number of the sheet is. A slide is held and
 * kept once, one Undo step.
 */

const HALF_TURN_DEG = 180;

export function TurnLine({
  picked,
  objects,
  entry,
  words,
}: {
  picked: ObjectPicked;
  objects: ObjectsScreen;
  entry: NumberEntryPick;
  words: StudioCanvasWords;
}) {
  const format = useFormat();
  const { moves } = objects;
  const ends = { value: picked.turnDeg, min: -HALF_TURN_DEG, max: HALF_TURN_DEG, step: 1 };
  return (
    <StudioNumberLine
      name={words.turn}
      text={(degrees) => `${format.number(degrees)}°`}
      slide={ends}
      typed={{ ...ends, unit: '°', back: (typed) => typed }}
      entry={entry}
      words={words}
      onSlide={moves.slideTurn}
      onKeep={moves.keep}
      onSet={moves.setTurn}
    />
  );
}

/** Casts shadow and Blocks panels: the kind sets them at the start, a person may turn either off. */
export function SheetSwitches({
  picked,
  objects,
  words,
}: {
  picked: ObjectPicked;
  objects: ObjectsScreen;
  words: StudioCanvasWords;
}) {
  const { moves } = objects;
  return (
    <div className="hg-studio-object-switches">
      <Switch
        checked={picked.castsShadow}
        label={words.objectCastsShadow}
        toggleAt="end"
        onChange={(on) => moves.switchTo('castsShadow', on)}
      />
      <Switch
        checked={picked.blocksPanels}
        label={words.objectBlocksPanels}
        toggleAt="end"
        onChange={(on) => moves.switchTo('blocksPanels', on)}
      />
    </div>
  );
}

/**
 * Where the thing stands, and Make it a roof (the POC's Height info and Convert to rooftop
 * platform; owner 2026-12-05): its base and its top over the ground; its outline drawn as a roof in
 * the Roof step, where its height is set, and an engineer checks it can carry panels — never worked
 * out here.
 */
export function StandsLine({
  objects,
  units,
  words,
  onMakeRoof,
}: {
  objects: ObjectsScreen;
  units: MeasurementSystem;
  words: StudioCanvasWords;
  /** Make it a roof, with the focus moved on: the sheet goes with the thing. */
  onMakeRoof: () => void;
}) {
  const format = useFormat();
  const { stands, picked } = objects;
  if (stands === null || picked === null) return null;
  const metres = (value: number) => format.roofHeight(value, units);
  return (
    <div className="hg-studio-object-stands">
      <p className="hg-studio-object-stands-line">
        {words.objectStands(stands.roof !== null, metres(stands.baseM), metres(stands.topM))}
      </p>
      {/* A neighbour's block (its shape the scan's) is not a top to stand panels on. */}
      {picked.shape !== null ? (
        <>
          <Button variant="secondary" size="md" onClick={onMakeRoof}>
            {words.objectMakeRoof}
          </Button>
          <p className="hg-studio-object-stands-why">{words.objectMakeRoofWhy}</p>
        </>
      ) : null}
    </div>
  );
}
