'use client';
import type { ObjectShown } from '@raylinea/data/react';
import { useEffect, useMemo } from 'react';
import {
  BoxGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  type Material,
  Shape,
  Vector2,
} from 'three';
import { PartInstances, turnRadiansOf } from './ObjectPartInstances';

/** A round's sides. */
const ROUND_SIDES = 32;
const HALF = 0.5;

/** A unit shape's own size: each plain thing stretches it to its width, height and depth. */
const METRE = 1;
const UNIT = { width: METRE, depth: METRE, height: METRE } as const;

/**
 * The plain shapes: every box and every round one instanced mesh each per look, so a design full
 * of plain things costs a few draw calls (the draw plan's count); a neighbour's block on its
 * outline is its own shape.
 */
export function PlainShapes({
  things,
  glass,
  plain,
}: {
  things: readonly ObjectShown[];
  glass: Material;
  plain: Material;
}) {
  const box = useMemo(() => new BoxGeometry(1, 1, 1).translate(0, HALF, 0), []);
  const round = useMemo(
    () => new CylinderGeometry(HALF, HALF, 1, ROUND_SIDES).translate(0, HALF, 0),
    [],
  );
  useEffect(
    () => () => {
      box.dispose();
      round.dispose();
    },
    [box, round],
  );
  const blocks = things.filter((thing) => thing.outline !== null);
  const sets = (['box', 'round'] as const).flatMap((form) =>
    (['real', 'glass'] as const).map((look) => ({
      key: `${form}:${look}`,
      geometry: form === 'round' ? round : box,
      look,
      things: things
        .filter(
          (thing) => thing.outline === null && (thing.form === 'round') === (form === 'round'),
        )
        .filter((thing) => thing.look === look)
        .map((thing) => ({ ...thing, modelSize: UNIT })),
    })),
  );
  return (
    <group name="plain-things">
      {sets.map((set) =>
        set.things.length === 0 ? null : (
          <PartInstances
            key={set.key}
            part={{
              geometry: set.geometry,
              material: plain,
              motion: null,
              rides: false,
              waves: false,
            }}
            things={set.things}
            glass={set.look === 'glass' ? glass : null}
          />
        ),
      )}
      {blocks.map((thing) => (
        <PlainThing
          key={thing.id}
          thing={thing}
          glass={thing.look === 'glass' ? glass : null}
          plain={plain}
        />
      ))}
    </group>
  );
}

/** A plain box, round or neighbour's block: shade, not looks. */
function PlainThing({
  thing,
  glass,
  plain,
}: {
  thing: ObjectShown;
  glass: Material | null;
  plain: Material;
}) {
  const geometry = useMemo(() => {
    if (thing.outline !== null) {
      const shape = new Shape().setFromPoints(
        thing.outline.map((p) => new Vector2(p.east, p.north)),
      );
      return new ExtrudeGeometry(shape, { depth: thing.height, bevelEnabled: false });
    }
    return thing.form === 'round'
      ? new CylinderGeometry(HALF, HALF, 1, ROUND_SIDES).translate(0, HALF, 0)
      : new BoxGeometry(1, 1, 1).translate(0, HALF, 0);
  }, [thing.outline, thing.height, thing.form]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  if (thing.outline !== null) {
    // The outline lies on the ground's plan: x east, y north, lifted up z; turned to stand on y.
    return (
      <mesh
        geometry={geometry}
        material={glass ?? plain}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, thing.footM, 0]}
        castShadow={thing.casts}
        receiveShadow
      />
    );
  }
  return (
    <mesh
      geometry={geometry}
      material={glass ?? plain}
      position={[thing.at.east, thing.footM, -thing.at.north]}
      rotation={[0, turnRadiansOf(thing.turnDeg), 0]}
      scale={[thing.width, thing.height, thing.depth]}
      castShadow={thing.casts}
      receiveShadow
    />
  );
}
