import { type RefObject, useEffect, useRef, useState } from 'react';
import type { HouseMemory, HouseParts, HouseState, HouseWords } from './residential/house-page';
import type { Residential } from './residential/residential';
import { noon } from './residential/story';
import type { Form } from './scene/files';

const start: HouseState = {
  mode: 'opening',
  named: false,
  shown: false,
  night: true,
  canStart: false,
  step: 'scan',
  title: 'start',
};
/** What shows with the still picture: a title for noon, the header and the scene buttons. */
const still: HouseState = { ...start, named: true, shown: true, night: false, title: 'proposal' };

/** `covered` still loads, and the still picture shows for now: it takes long, or the screen turned. */
type Status = 'loading' | 'covered' | 'ready' | 'broken';
const patience = 12_000;

type Options = {
  form: Form | undefined;
  calm: boolean;
  locale: string;
  words: HouseWords;
  parts: () => HouseParts;
  /** False while another scene covers the house. */
  open: boolean;
};

export function useHouse({ form, calm, locale, words, parts, open }: Options) {
  const house = useRef<Residential>(undefined);
  const memory = useRef<HouseMemory>(undefined);
  const isOpen = useRef(open);
  const [state, setState] = useState(start);
  const [status, setStatus] = useState<Status>('loading');
  // The browser can take the graphics away and give them back. Then the scene is made again.
  const [life, setLife] = useState(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: words and parts belong to one page, and a new life starts the scene again.
  useEffect(() => {
    if (!form) return;
    const page = new AbortController();
    const attempt = new AbortController();
    const kit = parts();
    let late: ReturnType<typeof setTimeout>;
    // A hidden tab loads slowly, so its time does not count.
    function wait() {
      late = setTimeout(() => {
        if (document.hidden) {
          wait();
          return;
        }
        // The finished house shows from now on, so the scene goes on from there without its opening.
        memory.current ??= { hour: noon, step: 'wiring' };
        setStatus((now) => (now === 'loading' ? 'covered' : now));
      }, patience);
    }
    wait();

    function stop() {
      clearTimeout(late);
      memory.current = house.current?.memory() ?? memory.current;
      house.current = undefined;
      attempt.abort();
    }
    function fail(error: unknown) {
      if (attempt.signal.aborted) return;
      console.error(error);
      stop();
      setStatus('broken');
    }
    kit.light.addEventListener(
      'webglcontextlost',
      (event) => {
        event.preventDefault();
        fail(new Error('The browser took the graphics away'));
      },
      { signal: page.signal },
    );
    kit.light.addEventListener('webglcontextrestored', () => setLife((count) => count + 1), {
      signal: page.signal,
    });

    import('./residential/residential')
      .then(({ createResidential }) =>
        createResidential({
          form,
          calm,
          locale,
          words,
          parts: kit,
          memory: () => memory.current,
          signal: attempt.signal,
          onState: setState,
          onBroken: fail,
        }),
      )
      .then((made) => {
        if (!made || attempt.signal.aborted) return;
        clearTimeout(late);
        house.current = made;
        made.run(isOpen.current);
        setStatus('ready');
      })
      .catch(fail);

    return () => {
      page.abort();
      stop();
      setStatus(memory.current ? 'covered' : 'loading');
    };
  }, [form, calm, locale, life]);

  useEffect(() => {
    isOpen.current = open;
    house.current?.run(open);
  }, [open]);

  const showsStill = status === 'broken' || status === 'covered' || (calm && status === 'loading');
  return {
    house: house as RefObject<Residential | undefined>,
    ready: status === 'ready',
    showsStill,
    state: showsStill ? still : state,
  };
}
