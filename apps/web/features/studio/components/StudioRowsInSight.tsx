'use client';
import type { PanelRowShown } from '@raylinea/data/react';
import { useThree } from '@react-three/fiber';
import { memo, useEffect, useRef } from 'react';
import { type Group, type Matrix4, Vector3 } from 'three';
import type { ChromeRoom } from '../hooks/use-chrome-room';
import { rowsInSight } from '../hooks/use-site-reader';
import { sceneAt } from './scene-point';

/**
 * Tells the steel's reader which panel rows a person sees now (`T-M05-005`): a row with a panel in the
 * free part of the screen, between the bars and over the sheet at the foot, the nearest to the eye
 * first. Read as the steel is asked, never kept: the camera may have moved.
 */
export const StudioRowsInSight = memo(function StudioRowsInSight({
  rows,
  free,
}: {
  rows: readonly PanelRowShown[];
  free: ChromeRoom;
}) {
  const group = useRef<Group>(null);
  const get = useThree((state) => state.get);
  useEffect(() => {
    const point = new Vector3();
    /** How far the nearest of a row's panels in sight stands from the eye; `null` with none in sight. */
    const farOf = (row: PanelRowShown, world: Matrix4): number | null => {
      const { camera, size } = get();
      let least: number | null = null;
      for (const { at } of row.model.panels) {
        point.set(...sceneAt(at.east, at.north, at.up)).applyMatrix4(world);
        const far = point.distanceTo(camera.position);
        if (least !== null && far >= least) continue;
        point.project(camera);
        const x = ((point.x + 1) / 2) * size.width;
        const y = ((1 - point.y) / 2) * size.height;
        const across = x >= free.start && x <= size.width - free.end;
        const down = y >= free.top && y <= size.height - free.bottom;
        if (across && down && Math.abs(point.z) <= 1) least = far;
      }
      return least;
    };
    rowsInSight.current = (most) =>
      rows
        .flatMap((row) => {
          const far = group.current === null ? null : farOf(row, group.current.matrixWorld);
          return far === null ? [] : [{ id: row.id, far }];
        })
        .sort((a, b) => a.far - b.far)
        .slice(0, most)
        .map(({ id }) => id);
    return () => {
      rowsInSight.current = undefined;
    };
  }, [rows, free, get]);
  return <group ref={group} />;
});
