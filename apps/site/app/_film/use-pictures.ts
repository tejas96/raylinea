import { useEffect, useRef, useState } from 'react';
import { type FilmName, type Form, films, pictureUrl } from './films';

const firstStep = 8;

/** From far apart to close together, so the move works long before every picture is there. */
function loadingOrder(count: number) {
  const order = new Set<number>([0, count - 1]);
  for (let step = firstStep; step >= 1; step /= 2) {
    for (let index = 0; index < count; index += step) order.add(index);
  }
  return [...order];
}

const atOnce = 4;

/** Loads the pictures of a film when `wanted`, and says each time one more can be drawn. */
export function usePictures(film: FilmName, form: Form | undefined, wanted: boolean) {
  const pictures = useRef<(HTMLImageElement | undefined)[]>([]);
  const [ready, setReady] = useState(0);

  useEffect(() => {
    if (!wanted || !form) return;
    let current = true;
    const order = loadingOrder(films[film][form]);
    const loaded: (HTMLImageElement | undefined)[] = [];
    pictures.current = loaded;

    async function loadNext() {
      const index = order.shift();
      if (!current || index === undefined || !form) return;
      const picture = new Image();
      picture.src = pictureUrl(film, form, index);
      try {
        await picture.decode();
        loaded[index] = picture;
        if (current) setReady((count) => count + 1);
      } catch {
        // One picture is missing. Its neighbours stand in for it.
      }
      await loadNext();
    }
    for (let line = 0; line < atOnce; line += 1) void loadNext();
    return () => {
      current = false;
    };
  }, [film, form, wanted]);

  return { pictures, ready };
}
