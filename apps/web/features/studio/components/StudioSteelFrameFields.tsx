'use client';
import { type FramesScreen, steelLandPicked, steelWindTyping } from '@raylinea/data/react';
import {
  type MeasurementSystem,
  STEEL_LIMIT_TYPED,
  STEEL_NAME_MAX,
  STEEL_SIGNER_NUMBER_MAX,
  type SteelLimits,
} from '@raylinea/domain';
import { datePickerWords, numberFieldWords, type StudioCanvasWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { type CalendarValue, DatePicker, Input, NumberField, Select } from '@raylinea/ui';
import { typedRefused } from '../hooks/use-done-keeps';
import { FrameField, NUMBER_LIMITS, type NumberLimit, type Typing } from './StudioSteelFrameField';
import { FrameLengthInput } from './StudioSteelFrameLength';

/**
 * The fields of a company frame's form: who signed, and every limit its
 * signer named, each a field (`FrameField`).
 */

/** The limits that are lengths: typed in the reader's m or ft, as the steel's own lengths are. */
type LengthLimit = Exclude<NumberLimit, 'tiltDeg' | 'windMs'>;
const isLength = (key: NumberLimit): key is LengthLimit => key !== 'tiltDeg' && key !== 'windMs';
/** Degrees and km/h: whole numbers, each with its unit. */
const UNIT = { tiltDeg: '°', windMs: 'km/h' } as const;
const MOST = {
  tiltDeg: STEEL_LIMIT_TYPED.tiltDeg.max,
  windMs: steelWindTyping.shown(STEEL_LIMIT_TYPED.windMs.max),
} as const;

/** A limit as its field shows it: wind in km/h, the rest as named. */
function shownOf(limits: SteelLimits, key: NumberLimit): number | undefined {
  const value = key === 'windMs' ? limits.windMs : limits[key];
  if (value === null || value === undefined) return undefined;
  return key === 'windMs' ? steelWindTyping.shown(value) : value;
}

/** The limits with one changed; `null` clears it, as its source names none. */
function limitSet(limits: SteelLimits, key: NumberLimit, value: number | null): SteelLimits {
  if (key === 'windMs')
    return { ...limits, windMs: value === null ? null : steelWindTyping.read(value) };
  const { [key]: _was, ...rest } = limits;
  return value === null ? rest : { ...rest, [key]: value };
}

type Land = NonNullable<FramesScreen['land']>;

/** The land as its field holds it: the class it names, or a text that names none, as saved. */
const landPickOf = (ground: string | undefined, land: Land): string =>
  steelLandPicked(ground ?? null, land) ?? ground ?? '';

/**
 * The market's classes to pick from by the code's own names, as the signed paper writes them; none named
 * first; a saved text that is no class stays, last.
 */
function landOptions(ground: string | undefined, land: Land, none: string) {
  const picked = landPickOf(ground, land);
  const known = picked === '' || land.classes.some(({ short }) => short === picked);
  return [
    { value: '', label: none },
    ...land.classes.map(({ short }) => ({ value: short, label: short })),
    ...(known ? [] : [{ value: picked, label: picked }]),
  ];
}

/**
 * The limits the signer named, each a field (never a chip): the four lengths in the reader's m or ft,
 * the tilt and the wind, the land, and whether the edge strip was signed for.
 */
export function LimitFields({
  limits,
  setLimits,
  onWrong,
  typing,
  words,
  units,
  land,
}: {
  limits: SteelLimits;
  setLimits: (change: (now: SteelLimits) => SteelLimits) => void;
  /** A length's field holds a text that is none (`true`), or no longer does. */
  onWrong: (key: NumberLimit, wrong: boolean) => void;
  typing: Typing;
  words: StudioCanvasWords;
  units: MeasurementSystem;
  land: FramesScreen['land'];
}) {
  const t = useTranslate();
  const said = words.steel.follow.frames;
  const setGround = (text: string) =>
    setLimits(({ ground: _was, ...rest }) =>
      text.trim() === '' ? rest : { ...rest, ground: text },
    );
  return (
    <div className="hg-steel-frame-grid">
      {NUMBER_LIMITS.map((key) => {
        const value = shownOf(limits, key);
        const set = (next: number | null) => setLimits((now) => limitSet(now, key, next));
        return (
          <FrameField
            key={key}
            field={key}
            label={said.field(key)}
            typing={typing}
            takesBack={isLength(key)}
          >
            {isLength(key) ? (
              <FrameLengthInput
                label={said.field(key)}
                metres={value}
                range={STEEL_LIMIT_TYPED[key]}
                units={units}
                words={words}
                onSet={set}
                onWrong={(wrong) => onWrong(key, wrong)}
              />
            ) : (
              <NumberField
                label={said.field(key)}
                words={numberFieldWords(t)}
                {...(value === undefined ? {} : { value })}
                min={0}
                max={MOST[key]}
                precision={0}
                unit={UNIT[key]}
                density="functional"
                steppers={false}
                outOfRange="refuse"
                onRefused={typedRefused}
                onCommit={set}
                onClear={() => set(null)}
              />
            )}
          </FrameField>
        );
      })}
      {land === null ? (
        <FrameField
          field="ground"
          label={said.field('ground')}
          typing={typing}
          kept={{ value: limits.ground ?? '', set: setGround }}
        >
          <Input
            label={said.field('ground')}
            value={limits.ground ?? ''}
            maxLength={STEEL_NAME_MAX}
            onChange={setGround}
          />
        </FrameField>
      ) : (
        <div className="hg-steel-frame-field" data-field="ground">
          <Select
            label={said.field('ground')}
            placeholder={said.landNot}
            closeLabel={words.closeCard}
            density="functional"
            value={landPickOf(limits.ground, land)}
            options={landOptions(limits.ground, land, said.landNot)}
            onChange={setGround}
          />
        </div>
      )}
      <div className="hg-steel-frame-field" data-field="edgeStrip">
        <Select
          label={said.field('edgeStrip')}
          placeholder={said.strip(false)}
          closeLabel={words.closeCard}
          density="functional"
          value={limits.edgeStrip === true ? 'yes' : 'no'}
          options={[
            { value: 'no', label: said.strip(false) },
            { value: 'yes', label: said.strip(true) },
          ]}
          onChange={(value) => setLimits((now) => ({ ...now, edgeStrip: value === 'yes' }))}
        />
      </div>
    </div>
  );
}

/** Who signed, their number and the day, as on the engineer's paper: an approver's to type. */
export function SignerFields({
  typing,
  words,
  by,
  setBy,
  number,
  setNumber,
  on,
  setOn,
}: {
  typing: Typing;
  words: StudioCanvasWords;
  by: string;
  setBy: (by: string) => void;
  number: string;
  setNumber: (number: string) => void;
  on: string | null;
  setOn: (on: string | null) => void;
}) {
  const t = useTranslate();
  const { keep } = words.steel.follow.frames;
  const { phone } = typing;
  return (
    <>
      <FrameField
        field="by"
        label={keep.signer}
        typing={typing}
        kept={{ value: by, set: setBy }}
        hint={phone ? keep.signerHint : null}
      >
        <Input label={keep.signer} value={by} onChange={setBy} maxLength={STEEL_NAME_MAX} />
      </FrameField>
      <div className="hg-steel-frame-pair">
        <FrameField
          field="number"
          label={keep.number}
          typing={typing}
          kept={{ value: number, set: setNumber }}
          hint={phone ? keep.numberHint : null}
        >
          <Input
            label={keep.number}
            value={number}
            onChange={setNumber}
            maxLength={STEEL_SIGNER_NUMBER_MAX}
          />
        </FrameField>
        <div className="hg-steel-frame-field" data-field="on">
          <DatePicker
            label={keep.on}
            words={datePickerWords(t)}
            {...(on === null ? {} : { value: on })}
            onChange={(value: CalendarValue) => setOn(typeof value === 'string' ? value : null)}
          />
        </div>
      </div>
    </>
  );
}
