import { useOwnWidth } from '../../primitives/use-own-width';
import { WayDrawing } from './WayDrawing';
import { WAY_BOXES } from './WayLine.shapes';
import type { RestLineProps } from './WayLine.types';

/** The line where no job stands on it. The words under it say the same, so it is for the eye alone. */
export function RestLine({ of }: RestLineProps) {
  const [room, width] = useOwnWidth();
  const box = WAY_BOXES.phone;
  const isEmpty = of === 'empty';
  return (
    <div ref={room} aria-hidden="true" style={{ height: box.height }}>
      {width === null ? null : (
        <WayDrawing
          box={box}
          width={width}
          at={null}
          plant={isEmpty ? 'ahead' : 'running'}
          isEmpty={isEmpty}
        />
      )}
    </div>
  );
}
