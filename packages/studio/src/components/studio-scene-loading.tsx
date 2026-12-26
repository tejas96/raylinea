'use client';
import { type ComponentProps, lazy, Suspense } from 'react';

const Scene = lazy(() => import('./StudioScene').then((scene) => ({ default: scene.StudioScene })));

/**
 * The studio's scene, loaded after the bars: the 3D library comes a beat after the studio's own
 * parts. Until it comes, a dark stage holds its place, so the head's white marks read from the
 * first frame. It is never drawn on a server: a design is read in the browser first.
 */
export function StudioScene(props: ComponentProps<typeof Scene>) {
  return (
    <Suspense fallback={<div className="hg-studio-scene-wait" aria-hidden="true" />}>
      <Scene {...props} />
    </Suspense>
  );
}
