import { useCallback, useEffect, useRef, useState } from 'react';
import { pages, parseSelection } from '../../../routing/links';
import type { Campus, CampusScene } from './CampusScene';
import type { Form, SceneName } from './scene/files';

export type LoadedCampus = Campus & {
  /** Its code comes with the first press on Commercial. */
  Scene: typeof CampusScene;
};

/** Which scene is chosen, and the files of the campus when it is open. */
export function useCampus(form: Form | undefined) {
  const [scene, setScene] = useState<SceneName>('residential');
  const [campus, setCampus] = useState<LoadedCampus>();
  const [failed, setFailed] = useState(false);
  const wasOpen = useRef(false);
  const wanted = scene === 'commercial';

  useEffect(() => {
    if (!wanted || !form) return;
    let current = true;
    Promise.all([
      import('./CampusScene'),
      import('./commercial/commercial').then(({ loadCampus }) => loadCampus(form)),
    ])
      .then(([{ CampusScene: Scene }, data]) => {
        if (!current) return;
        const settled = wasOpen.current;
        wasOpen.current = true;
        setCampus((open) => (open?.form === form ? open : { form, data, Scene, settled }));
      })
      .catch((error: unknown) => {
        if (!current) return;
        console.error(error);
        setFailed(true);
        setScene('residential');
      });
    return () => {
      current = false;
    };
  }, [wanted, form]);

  // A card on another page opens this page with its scene.
  useEffect(() => {
    const asked = parseSelection(pages.Home, new URLSearchParams(location.search)).scene;
    if (asked === 'commercial') setScene(asked);
  }, []);

  const choose = useCallback((next: SceneName) => {
    setFailed(false);
    setScene(next);
  }, []);
  const closed = useCallback(() => {
    wasOpen.current = false;
    setCampus(undefined);
  }, []);
  const broke = useCallback(
    (error: unknown) => {
      console.error(error);
      closed();
      setFailed(true);
      setScene('residential');
    },
    [closed],
  );
  return { scene, campus, failed, loading: wanted && !campus, choose, closed, broke };
}
