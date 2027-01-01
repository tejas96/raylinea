import type { CSSProperties } from 'react';
import { PACES, SCENE_BOX, SCENES, type SceneLayer } from './EmptyScene.shapes';
import type { EmptySceneProps } from './EmptyScene.types';
import { SceneMarks } from './SceneMarks';

/**
 * The scene, drawn in the quiet text colour so it follows light and dark. Each layer
 * moves in once and rests (`EmptyScene.css`); under reduced motion the duration tokens fall to 1ms,
 * so it shows at rest at once.
 */
export function EmptyScene({ name, size = 'regular' }: EmptySceneProps) {
  return (
    <svg
      className="rl-empty-scene"
      data-size={size}
      viewBox={`0 0 ${SCENE_BOX.width} ${SCENE_BOX.height}`}
      aria-hidden="true"
      focusable="false"
    >
      {SCENES[name].map((layer) => (
        <g
          key={`${layer.pace}-${layer.step}`}
          className="rl-empty-scene-layer"
          data-faint={layer.faint === true ? 'true' : undefined}
          style={paceOf(layer)}
        >
          <SceneMarks marks={layer.marks} />
        </g>
      ))}
    </svg>
  );
}

/** The layer's start, length, curve and turn, handed to the one entry keyframe. */
function paceOf(layer: SceneLayer): CSSProperties {
  const pace = PACES[layer.pace];
  return {
    '--rl-scene-from-x': `${pace.from.x}px`,
    '--rl-scene-from-y': `${pace.from.y}px`,
    '--rl-scene-duration': `var(--dur-${pace.duration})`,
    '--rl-scene-easing': `var(--ease-${pace.easing})`,
    '--rl-scene-step': `${layer.step}`,
  } as CSSProperties;
}
