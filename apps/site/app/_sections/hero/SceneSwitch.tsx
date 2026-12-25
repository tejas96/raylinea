'use client';

import { Toggle } from '@animate-ui/react/primitives/base-ui/toggle';
import { motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { iconUrl, type SceneName, sceneNames } from './scene/files';
import styles from './switch.module.css';
import type { HeroWords } from './words';

type Props = {
  words: HeroWords['scenes'];
  shown: boolean;
  scene: SceneName;
  loading: boolean;
  failed: boolean;
  onChoose: (scene: SceneName) => void;
};

const grow = { type: 'spring', stiffness: 260, damping: 30 } as const;
const readingTime = 2200;
const firstReadingTime = 3300;

/** Which round pictures say their name now. */
function useOpenNames(shown: boolean) {
  const [open, setOpen] = useState<readonly SceneName[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const say = useCallback((names: readonly SceneName[], time?: number) => {
    clearTimeout(timer.current);
    setOpen(names);
    if (time) timer.current = setTimeout(() => setOpen([]), time);
  }, []);

  // Both names show once, so people learn what the pictures are.
  useEffect(() => {
    if (shown) say(sceneNames, firstReadingTime);
    return () => clearTimeout(timer.current);
  }, [shown, say]);
  return { open, say };
}

export function SceneSwitch({ words, shown, scene, loading, failed, onChoose }: Props) {
  const { open, say } = useOpenNames(shown);
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset is for a form, and nothing is sent here.
    <div
      className={styles.switch}
      data-tone
      role="group"
      aria-label={words.label}
      data-appears
      data-needs-script
    >
      {sceneNames.map((name) => (
        <Toggle
          key={name}
          pressed={scene === name}
          aria-label={words[name]}
          aria-busy={loading && scene === name}
          className={styles.scene}
          onClick={() => {
            say([name], readingTime);
            onChoose(name);
          }}
          onPointerEnter={(event) => event.pointerType === 'mouse' && say([name])}
          onPointerLeave={(event) => event.pointerType === 'mouse' && say([])}
          onFocus={(event) => event.currentTarget.matches(':focus-visible') && say([name])}
          onBlur={() => say([])}
        >
          {/* biome-ignore lint/performance/noImgElement: the site is plain files, so nothing resizes a picture. */}
          <img src={iconUrl(name)} alt="" width={30} height={30} data-scene-icon={name} />
          <motion.span
            initial={false}
            animate={{
              width: open.includes(name) ? 'auto' : 0,
              opacity: open.includes(name) ? 1 : 0,
            }}
            transition={grow}
          >
            <span className={styles.name}>{words[name]}</span>
          </motion.span>
        </Toggle>
      ))}
      <p role="status" className={styles.message}>
        {failed ? words.failed : ''}
      </p>
    </div>
  );
}
