'use client';

import { type PointerEvent, type ReactNode, useRef, useState } from 'react';
import { ChoiceGroup } from '../../_ui/choice-group';
import type { CampusState } from './commercial/commercial';
import { Dock } from './Dock';
import { HeroHeader } from './HeroHeader';
import styles from './hero.module.css';
import type { LanguageLink } from './LanguageLinks';
import marks from './marks.module.css';
import { type Step, steps, titles } from './residential/story';
import { SceneSwitch } from './SceneSwitch';
import { StillPicture } from './StillPicture';
import { useCampus } from './use-campus';
import { useHouse } from './use-house';
import { useHouseParts } from './use-house-parts';
import { usePlay } from './use-play';
import { useScreen } from './use-screen';
import type { HeroWords } from './words';

type Props = {
  locale: string;
  words: HeroWords;
  languages: readonly LanguageLink[];
  children: ReactNode;
};

const keySteps: Record<string, number> = {
  ArrowRight: 0.35,
  ArrowUp: 0.35,
  ArrowLeft: -0.35,
  ArrowDown: -0.35,
};

export function HeroStage({ locale, words, languages, children }: Props) {
  const { refs, parts } = useHouseParts();
  const { form, calm } = useScreen();
  const { scene, campus, failed, loading, choose, closed, broke } = useCampus(form);
  const [campusState, setCampusState] = useState<CampusState>();
  const covered = scene === 'commercial' && campus !== undefined;
  const { house, ready, state, showsStill } = useHouse({
    form,
    calm,
    locale,
    words: words.house,
    parts,
    open: !covered,
  });
  const { play } = usePlay(house, ready);
  // Where the finger took the sun, away from its middle. Without it the sun jumps.
  const grip = useRef<number>(undefined);

  function hold(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0) return;
    const box = event.currentTarget.getBoundingClientRect();
    grip.current = event.clientX - box.left - box.width / 2;
    event.currentTarget.setPointerCapture(event.pointerId);
    house.current?.hold();
  }
  function drag(event: PointerEvent<HTMLButtonElement>) {
    const hero = refs.hero.current;
    if (grip.current === undefined || !hero) return;
    house.current?.moveTo(event.clientX - grip.current - hero.getBoundingClientRect().left);
  }
  function chooseStep(step: Step) {
    if (state.mode === 'opening') play();
    else house.current?.choose(step);
  }

  return (
    <section
      ref={refs.hero}
      className={styles.hero}
      data-tone
      data-live={form !== undefined}
      data-night={state.night}
      data-shown={state.shown}
      data-free={state.mode === 'free'}
      data-still={showsStill}
      data-scene={campus ? 'commercial' : 'residential'}
      data-full={campus && campusState?.full}
    >
      <canvas ref={refs.light} className={styles.canvas} />
      <canvas ref={refs.drawing} className={styles.canvas} />
      {showsStill && <StillPicture label={words.house.picture} />}
      {children}
      <HeroHeader
        locale={locale}
        languages={languages}
        words={words}
        logo={refs.logo}
        named={state.named}
        onScene={choose}
      />

      <div className={styles.words} data-appears inert={covered}>
        <h1 className={styles.titles}>
          {titles.map((title) => (
            <span key={title} data-on={title === state.title} aria-hidden={title !== state.title}>
              {words.titles[title]}
            </span>
          ))}
        </h1>
        <p>{words.line}</p>
      </div>

      <SceneSwitch
        words={words.scenes}
        shown={state.shown}
        scene={scene}
        loading={loading}
        failed={failed}
        onChoose={choose}
      />

      <div className={styles.house} inert={covered}>
        <button
          ref={refs.sun}
          type="button"
          role="slider"
          className={marks.sun}
          aria-label={words.house.time}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={0}
          onPointerDown={hold}
          onPointerMove={drag}
          onLostPointerCapture={() => {
            grip.current = undefined;
          }}
          onKeyDown={(event) => {
            const hours = keySteps[event.key];
            if (hours === undefined) return;
            event.preventDefault();
            house.current?.moveBy(hours);
          }}
        />
        <span ref={refs.hint} className={marks.hint} data-tone aria-hidden="true">
          <span className="rounded-full bg-card shadow-menu">{words.house.drag}</span>
        </span>
        <button
          ref={refs.start}
          type="button"
          className={marks.start}
          data-on={state.canStart}
          aria-label={words.house.start}
          onClick={play}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 4v15M5 12.5l7 7 7-7" />
          </svg>
        </button>
        <span ref={refs.tree} className={`${marks.tag} shadow-menu`} data-tone aria-hidden="true">
          {words.house.tree}
        </span>
        <span
          ref={refs.chimney}
          className={`${marks.tag} shadow-menu`}
          data-tone
          aria-hidden="true"
        >
          {words.house.chimney}
        </span>
        <span ref={refs.loss} className={`${marks.tag} shadow-menu`} data-tone />
        <div className={styles.dock} data-appears data-needs-script>
          <Dock
            title={words.house.power}
            clock={refs.clock}
            power={refs.power}
            design={refs.design}
            emptyDesign={words.house.emptyDesign}
          >
            <ChoiceGroup
              label={words.house.steps}
              value={state.mode === 'opening' ? undefined : state.step}
              choices={steps.map((step) => ({ value: step, label: words.house[step] }))}
              onChoose={chooseStep}
            />
          </Dock>
        </div>
      </div>

      {campus && (
        <campus.Scene
          key={campus.form}
          campus={campus}
          open={scene === 'commercial'}
          calm={calm}
          locale={locale}
          words={words}
          hero={refs.hero}
          onState={setCampusState}
          onClosed={closed}
          onBroken={broke}
        />
      )}
    </section>
  );
}
