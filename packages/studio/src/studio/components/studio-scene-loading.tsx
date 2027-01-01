'use client';
import dynamic from 'next/dynamic';

/**
 * The studio's scene, loaded after the bars: the 3D library comes a beat after the studio's own
 * parts. Until it comes, a dark stage holds its place, so the head's white marks read from the
 * first frame.
 */
export const StudioScene = dynamic(
  () => import('./StudioScene').then((scene) => scene.StudioScene),
  {
    ssr: false,
    loading: () => <div className="hg-studio-scene-wait" aria-hidden="true" />,
  },
);
