'use client';
import {
  type House3dFiles,
  type House3dSun,
  type ProposalPageFactsRead,
  useHouse3dSun,
} from '@raylinea/data/react';
import { type CustomerProposalWords, sliderWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { Button, IconButton, ShellGlyph, Slider, Text, useFormat } from '@raylinea/ui';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useOwnSize } from '../../../lib/use-own-size';
import { useDeviceClass } from '../hooks/use-device-class';
import { type House3dOpened, useHouse3dModel } from '../hooks/use-house-3d-model';
import { DrawnOrTold } from './DrawnOrTold';

type Words = CustomerProposalWords['house3d'];

/** The sun of the day as one line, from sunrise to sunset, and the hour it stands at. */
function SunLine({ sun, words }: { sun: House3dSun; words: Words }) {
  const format = useFormat();
  const t = useTranslate();
  if (sun.line === null) return null;
  const { minutes, stepMinutes, at, hhmm } = sun.line;
  const time = format.time(hhmm);
  return (
    <div className="hg-house3d-sun">
      <ShellGlyph name="sun" size="md" tone="current" />
      <Slider
        label={words.time}
        labelSpokenOnly
        words={sliderWords(t)}
        steppers={false}
        min={0}
        max={minutes}
        step={stepMinutes}
        value={at}
        format={() => time}
        onInput={sun.move}
      />
      <b>{time}</b>
    </div>
  );
}

/** The house has not come, or cannot: the picture of it stands behind, and the way out is always there. */
function Waits({ opened, words }: { opened: House3dOpened; words: Words }) {
  const failed = opened.kind === 'failed' ? opened : null;
  return (
    <div className="hg-house3d-waits" role="status">
      <Text color={failed === null ? 'secondary' : 'primary'}>
        {failed === null ? words.loading : words.failed(failed.offline)}
      </Text>
      {failed === null ? null : (
        <Button variant="secondary" onClick={failed.again}>
          {words.again}
        </Button>
      )}
    </div>
  );
}

export interface House3dProps {
  files: House3dFiles;
  /** The proposal's own: the picture of the house stands in its place until it comes. */
  facts: ProposalPageFactsRead;
  /** `23.4`; `null` where the proposal has no size. */
  size: string | null;
  words: CustomerProposalWords;
  onClose: () => void;
  /** Told each time it could not be shown. */
  onFailed: () => void;
}

/** The customer's own house over the whole screen: they turn it, and move the sun of today over it. */
export function House3d({ files, facts, size, words: said, onClose, onFailed }: House3dProps) {
  const words = said.house3d;
  const picture = facts.house?.whole;
  const page = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLElement>(null);
  const [card, cardSize] = useOwnSize<HTMLDivElement>();
  const [drawn, setDrawn] = useState(false);
  const mouse = useDeviceClass() === 'desktop';
  const { opened, lost } = useHouse3dModel(files);
  const ready = opened.kind === 'ready' ? opened : null;
  const sun = useHouse3dSun(ready?.model.facts ?? null);
  useLayoutEffect(() => {
    const at = page.current;
    at?.showModal();
    // Not its first control: Safari rings what a finger's tap put the focus on, and that is the whole picture here.
    at?.focus({ preventScroll: true });
    // Closed before it goes: the focus goes back to where it came from only then.
    return () => at?.close();
  }, []);
  const failed = opened.kind === 'failed';
  useEffect(() => {
    if (failed) onFailed();
  }, [failed, onFailed]);
  const away = () => {
    setDrawn(false);
    lost();
  };
  const Stage = ready?.House3dStage;
  return (
    <dialog
      ref={page}
      className="hg-house3d"
      tabIndex={-1}
      aria-label={words.title}
      onClose={() => {
        // One that has left the page, or was opened again in the same turn, is not closed by hand.
        if (page.current !== null && !page.current.open) onClose();
      }}
    >
      {picture === undefined ? null : (
        // biome-ignore lint/performance/noImgElement: a stored picture behind a short-lived address.
        <img className="hg-house3d-picture" src={picture} alt="" data-gone={drawn || undefined} />
      )}
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: with a keyboard alone the house is turned from here */}
      <section ref={stage} className="hg-house3d-stage" aria-label={words.stage} tabIndex={0}>
        {ready && sun && Stage ? (
          <DrawnOrTold onFailed={away}>
            <Stage
              model={ready.model}
              light={sun.light}
              foot={cardSize?.height ?? 0}
              stage={stage}
              onDrawn={() => setDrawn(true)}
              onLost={away}
            />
          </DrawnOrTold>
        ) : null}
      </section>
      <div ref={card} className="hg-house3d-card">
        <div className="hg-house3d-head">
          <h2>{words.title}</h2>
          <IconButton label={words.close} variant="ghost" onClick={onClose}>
            <ShellGlyph name="close" />
          </IconButton>
        </div>
        {size === null || files.panels === 0 ? null : (
          <Text color="secondary">{words.said(files.panels, size)}</Text>
        )}
        {sun === null ? (
          <Waits opened={opened} words={words} />
        ) : (
          <SunLine sun={sun} words={words} />
        )}
        <div className="hg-house3d-foot">
          {ready === null ? null : (
            <Text variant="body-sm" color="secondary">
              {words.how(mouse, sun?.line != null)}
            </Text>
          )}
          {facts.house3d?.googleMap ? (
            <small className="hg-cust-credit">{said.house.imagery}</small>
          ) : null}
        </div>
      </div>
    </dialog>
  );
}
