'use client';

import { type PointerEvent, type RefObject, useEffect, useRef, useState } from 'react';
import { Button } from '../../_ui/button';
import { ChoiceGroup } from '../../_ui/choice-group';
import styles from './campus.module.css';
import type { CampusData } from './commercial/campus-data';
import {
  type CampusParts,
  type CampusState,
  type Commercial,
  createCommercial,
} from './commercial/commercial';
import { views } from './commercial/story';
import { Dock } from './Dock';
import hero from './hero.module.css';
import marks from './marks.module.css';
import { type Form, sceneUrl } from './scene/files';
import type { HeroWords } from './words';

export type Campus = {
  form: Form;
  data: CampusData;
  /** Opened again after a turn of the screen: the story does not play a second time. */
  settled: boolean;
};

type Props = {
  campus: Campus;
  open: boolean;
  calm: boolean;
  locale: string;
  words: HeroWords;
  hero: RefObject<HTMLElement | null>;
  onState: (state: CampusState) => void;
  onClosed: () => void;
  onBroken: (error: unknown) => void;
};

const keyMoves: Record<string, number> = {
  ArrowRight: 0.05,
  ArrowUp: 0.05,
  ArrowLeft: -0.05,
  ArrowDown: -0.05,
};
/** A finger that moves less than this is a tap, and one that moves down is a scroll. */
const dragStart = 6;

function find<T extends Element>(root: Element, name: string, type: new () => T): T {
  const part = root.querySelector(`[data-campus="${name}"]`);
  if (!(part instanceof type)) throw new Error(`The campus has no ${name}`);
  return part;
}

function campusParts(page: HTMLElement, scene: HTMLElement): CampusParts {
  return {
    hero: page,
    scene,
    icon: page.querySelector<HTMLElement>('[data-scene-icon="commercial"]') ?? scene,
    logo: page.querySelector<HTMLElement>('[data-header-logo]') ?? undefined,
    pictures: [...scene.querySelectorAll('img')],
    panels: find(scene, 'panels', HTMLCanvasElement),
    drawing: find(scene, 'drawing', HTMLCanvasElement),
    handle: find(scene, 'handle', HTMLButtonElement),
    hint: find(scene, 'hint', HTMLElement),
    label: find(scene, 'label', HTMLElement),
    power: find(scene, 'power', HTMLElement),
    design: find(scene, 'design', HTMLElement),
  };
}

export function CampusScene(props: Props) {
  const { campus, open, calm, locale, words, hero: page } = props;
  const { data, form, settled } = campus;
  const scene = useRef<HTMLDivElement>(null);
  const engine = useRef<Commercial>(undefined);
  const pressed = useRef<{ x: number; dragging: boolean }>(undefined);
  const [state, setState] = useState<CampusState>();
  const { onState, onClosed, onBroken } = props;
  const text = words.campus;

  useEffect(() => {
    if (!scene.current || !page.current) return;
    try {
      const made = createCommercial(data, {
        form,
        locale,
        calm,
        settled,
        words: text,
        parts: campusParts(page.current, scene.current),
        onState(next) {
          setState(next);
          onState(next);
        },
        onClosed,
        onBroken,
      });
      engine.current = made;
      made.open();
      return () => made.dispose();
    } catch (error) {
      onBroken(error);
    }
  }, [data, form, locale, calm, settled, text, page, onState, onClosed, onBroken]);

  useEffect(() => {
    if (open) engine.current?.open();
    else engine.current?.close();
  }, [open]);

  const dragTo = (event: PointerEvent<HTMLElement>) => {
    const left = event.currentTarget.getBoundingClientRect().left;
    engine.current?.dragTo(event.clientX - left);
  };
  function take(event: PointerEvent<HTMLElement>) {
    if (!engine.current?.canMove() || !event.isPrimary || event.button !== 0) return;
    const dragging = event.pointerType === 'mouse';
    pressed.current = { x: event.clientX, dragging };
    event.currentTarget.setPointerCapture(event.pointerId);
    engine.current.hold(true);
    if (dragging) dragTo(event);
  }
  function move(event: PointerEvent<HTMLElement>) {
    const press = pressed.current;
    if (!press) return;
    if (Math.abs(event.clientX - press.x) > dragStart) press.dragging = true;
    if (press.dragging) dragTo(event);
  }
  function leave(event: PointerEvent<HTMLElement>) {
    if (event.type === 'pointerup' && pressed.current) dragTo(event);
    pressed.current = undefined;
    engine.current?.hold(false);
  }

  const copy = (
    <div className={hero.words}>
      <p className={`${hero.title} page-title`}>{words.titles.campus}</p>
      <p>{words.line}</p>
    </div>
  );
  const picture = (name: 'built' | 'scan') => sceneUrl('commercial', form, `${name}.webp`);

  return (
    <div
      ref={scene}
      className={styles.scene}
      data-tone
      data-free={state?.free}
      data-scanning={state?.scanning}
      data-line={state?.lineShown}
      style={{ '--sky': `rgb(${data.skyColor.join(' ')})` } as React.CSSProperties}
      inert={!open}
    >
      <div
        className={styles.halves}
        onPointerDown={take}
        onPointerMove={move}
        onPointerUp={leave}
        onPointerCancel={leave}
        onLostPointerCapture={leave}
      >
        <div className={styles.waiting} aria-hidden="true">
          {/* biome-ignore lint/performance/noImgElement: the scene sets the size of the picture. */}
          <img src={picture('scan')} alt="" />
          {copy}
        </div>
        <div className={styles.built}>
          {/* biome-ignore lint/performance/noImgElement: the scene sets the size of the picture. */}
          <img src={picture('built')} alt={text.picture} />
          <div className={hero.words}>
            <h1 className={hero.title}>{words.titles.campus}</h1>
            <p>{words.line}</p>
          </div>
        </div>
        <div className={styles.scan} aria-hidden="true">
          {/* biome-ignore lint/performance/noImgElement: the scene sets the size of the picture. */}
          <img src={picture('scan')} alt="" />
          <canvas data-campus="panels" className={hero.canvas} />
          {copy}
        </div>
        <canvas data-campus="drawing" className={hero.canvas} />
        <span
          data-tone
          data-campus="label"
          className={`${marks.tag} ${styles.label} shadow-menu`}
        />
        <div className={styles.line}>
          <button
            data-campus="handle"
            type="button"
            role="slider"
            className={`${styles.handle} bg-card shadow-card`}
            aria-label={text.line}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={0}
            onKeyDown={(event) => {
              const part = keyMoves[event.key];
              if (part === undefined) return;
              event.preventDefault();
              engine.current?.moveBy(part);
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9 6l-6 6 6 6M15 6l6 6-6 6" />
            </svg>
          </button>
          <span data-campus="hint" className={styles.hint} aria-hidden="true">
            <span className="rounded-full bg-card shadow-menu">{text.drag}</span>
          </span>
        </div>
      </div>
      <div className={hero.dock}>
        <Dock
          title={text.power}
          power={(part) => part?.setAttribute('data-campus', 'power')}
          design={(part) => part?.setAttribute('data-campus', 'design')}
          emptyDesign={text.emptyDesign}
        >
          <ChoiceGroup
            label={text.views}
            value={state?.view}
            choices={views.map((view) => ({ value: view, label: text[view] }))}
            onChoose={(view) => engine.current?.show(view)}
          />
          {/* With calm motion there is no film to play again. */}
          {!calm && (
            <Button
              variant="ghost"
              size="icon"
              aria-label={text.again}
              onClick={() => engine.current?.playAgain()}
            >
              <svg
                viewBox="0 0 24 24"
                className="fill-none stroke-current stroke-2"
                aria-hidden="true"
              >
                <path
                  d="M4 5v5h5M4.6 10a8 8 0 1 1-.6 4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </Button>
          )}
        </Dock>
      </div>
    </div>
  );
}
