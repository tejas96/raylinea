'use client';
import type { SteadyStudio } from '@raylinea/data/react';
import type { FocusParts, PictureChoice, StepInHand } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { IconButton, ShellGlyph, useFormat } from '@raylinea/ui';
import { memo, type ReactNode, type Ref } from 'react';
import { DrawHint } from './StudioBarPills';
import { StudioCompass, type StudioCompassHandle } from './StudioCompass';
import { useFilePick } from './StudioFilePick';
import { StudioLengthBox } from './StudioLengthBox';
import { LidarHeadStart, LidarHint, LidarLooks, lidarShown } from './StudioLidar';
import { StudioLidarRows } from './StudioLidarRows';
import type { ChipLineUp } from './StudioLineUpTag';
import { MeasureHint } from './StudioMeasurePill';
import { useMoving } from './StudioMoving';
import { StudioObjectLength, StudioRowDistance } from './StudioObjectLength';
import { StudioPictureCards } from './StudioPictureCards';
import { StudioPictureChip } from './StudioPictureChip';
import { pictureDataOf } from './StudioPictureData';
import { StudioPlanRow } from './StudioPlanRow';
import { StudioSaveLine, StudioSaveMark } from './StudioSaveMark';
import { StudioSizeCard } from './StudioSizeCard';
import { StudioSteelHeadLines } from './StudioSteelHeadLines';
import { StudioStepLine } from './StudioStepLine';
import { StudioStepSwitcher } from './StudioStepSwitcher';
import { StudioSunBearing } from './StudioSunBearing';
import { StudioUnitsSwitch } from './StudioUnitsSwitch';

/**
 * The head's middle: the steps, while no job keeps them aside. While another person edits, the place
 * stays: their roof is drawn on it. A change still on its way keeps the person here, or leaving would
 * lose it.
 */
function HeadSteps({
  studio,
  parts,
  words,
  onBack,
  onSite,
  phone,
}: {
  studio: SteadyStudio;
  parts: FocusParts;
  words: StudioCanvasWords;
  onBack: () => void;
  onSite: (() => void) | null;
  phone: boolean;
}) {
  const { saving } = studio;
  const shown = parts.stepSwitcher === 'shown';
  return (
    <div className="hg-studio-head-part hg-studio-head-steps" data-hidden={!shown} inert={!shown}>
      <StudioStepSwitcher
        rail={studio.rail}
        words={words}
        // The way back to the site stays while the page opens or another person holds the turn:
        // only a person who may not change the design is led out (`DesignScreen` passes `null`).
        onSite={onSite}
        siteWaits={saving.kind !== 'saved'}
        onLeave={onBack}
        onStep={studio.moves.toStep}
        numbered={!phone}
      />
    </div>
  );
}

/** Whoever typed a rate has a say in it, whoever holds the design's turn. */
const EDITOR = { kind: 'editor' } as const;

/**
 * The head's end: the place that grows. A new option of the whole design stands here, before the
 * save mark and the compass, which keep the last two places. Room at the end, a ⋯ included: five on
 * a laptop, four on a tablet or a phone held sideways, one on an upright phone; the options past it
 * wait behind one ⋯ in their rank's order, and when they all fit there is no ⋯. A tool that changes
 * the model belongs to the tool columns, a step's main act to the foot. Metres or feet stand
 * first, as a small switch.
 */
function HeadEnd({
  studio,
  parts,
  words,
  onBack,
  compass,
  onWhole,
}: {
  studio: SteadyStudio;
  parts: FocusParts;
  words: StudioCanvasWords;
  onBack: () => void;
  compass: Ref<StudioCompassHandle>;
  /** Every roof in view again; `null` while another camera stands in the studio's place. */
  onWhole: (() => void) | null;
}) {
  const { editing, saving, moves, result } = studio;
  // A rate is saved beside the design, also by a person who may not change that.
  const beside =
    result.saving !== 'saved' && (saving.kind === 'saved' || editing.kind === 'view-only');
  const marked = parts.stepSwitcher !== 'hidden';
  const stepsShown = parts.stepSwitcher === 'shown';
  return (
    <div className="hg-studio-head-end">
      {/* Metres or feet step aside with the steps: a save that needs the person keeps its mark alone. */}
      <div className="hg-studio-head-part" data-hidden={!stepsShown} inert={!stepsShown}>
        <StudioUnitsSwitch
          className="hg-studio-units"
          units={studio.units}
          words={words}
          onUnits={moves.chooseUnits}
        />
      </div>
      <div className="hg-studio-head-part" data-hidden={!marked} inert={!marked}>
        <StudioSaveMark
          editing={beside ? EDITOR : editing}
          saving={beside ? { kind: result.saving } : saving}
          words={words}
          onRetry={beside ? result.moves.sendAgain : moves.retry}
          onLeave={onBack}
        />
      </div>
      <StudioCompass
        handle={compass}
        words={words}
        off={parts.compass === 'hidden'}
        onWhole={onWhole}
      />
    </div>
  );
}

/**
 * The canvas's head, straight on the map with no box: the picture at the start, the steps in the
 * middle, the save mark and the compass at the end, over a soft shade that keeps them readable on
 * any roof; the line on the screen's top edge says how far the design has come. Focus mode sets the
 * steps aside — a save that needs the person keeps its mark — and steps the picture down to its thumb.
 */
export const StudioCanvasHead = memo(function StudioCanvasHead({
  headRef,
  compass,
  onWhole,
  studio,
  parts,
  words,
  onBack,
  onSite,
  phone,
  foot,
}: {
  headRef: Ref<HTMLDivElement>;
  /** The compass in the head's right corner, which the camera turns. */
  compass: Ref<StudioCompassHandle>;
  /** Every roof in view again; `null` while another camera stands in the studio's place. */
  onWhole: (() => void) | null;
  studio: SteadyStudio;
  parts: FocusParts;
  words: StudioCanvasWords;
  /** Out of the studio: the step before the roof for a reader who cannot open Site details. */
  onBack: () => void;
  /** Back to Site details; `null` for a reader who cannot change the design. */
  onSite: (() => void) | null;
  /** A phone-width screen: the size card holds Place roof while the keyboard is up. */
  phone: boolean;
  /** On a phone, the canvas's foot, where the picture panel opens; `null` on a wide screen. */
  foot: HTMLElement | null;
}) {
  return (
    <>
      <span className="hg-studio-head-shade" aria-hidden="true" />
      <StudioStepLine rail={studio.rail} />
      <div ref={headRef} className="hg-studio-canvas-head">
        {lidarShown(studio) ? (
          <div className="hg-lidar-head-start">
            <LidarHeadStart studio={studio} words={words} />
          </div>
        ) : null}
        {parts.closeThreeD === 'shown' ? (
          // The 3D view's ×, as LiDAR's: back to the top view, where the pencil draws.
          <div className="hg-lidar-head-start">
            <span className="hg-lidar-round">
              <IconButton label={words.closeThreeD} onClick={() => studio.moves.see('top')}>
                <ShellGlyph name="close" size="md" />
              </IconButton>
            </span>
          </div>
        ) : null}
        <HeadPicture studio={studio} parts={parts} words={words} foot={foot} />
        {lidarShown(studio) ? <LidarLooks studio={studio} words={words} phone={phone} /> : null}
        <HeadSteps
          studio={studio}
          parts={parts}
          words={words}
          onBack={onBack}
          onSite={onSite}
          phone={phone}
        />
        <HeadEnd studio={studio} parts={parts} words={words} {...{ onBack, compass, onWhole }} />
        <DrawHint studio={studio} words={words} />
        {/* Under the head, laid out together so none covers another: the hint in the middle, where
            the sun stands and LiDAR's card stacked at the end — on a phone, under the hint. */}
        <div className="hg-studio-under-head" data-phone={phone}>
          {/* First in every step: with no connection a person must know that the work may go on. The
              Structure step holds it with its own lines. */}
          {studio.step === 'structure' ? null : (
            <StudioSaveLine editing={studio.editing} saving={studio.saving} words={words} />
          )}
          <MeasureHint studio={studio} words={words} />
          {studio.step === 'structure' ? (
            <StudioSteelHeadLines studio={studio} words={words} phone={phone} />
          ) : null}
          <LidarHint studio={studio} words={words} />
          {studio.lineUp.sheet.open && studio.lineUp.sheet.match === null ? (
            <p className="hg-studio-glass hg-studio-hint" role="status">
              {words.lineUpHint}
            </p>
          ) : null}
          <div className="hg-studio-under-end">
            {/* Under the compass first (board frame 13): where the sun stands, then LiDAR's card. */}
            <StudioSunBearing words={words} />
            <StudioLidarRows studio={studio} words={words} atFoot={false} footRef={null} />
          </div>
        </div>
        <HeadLengthBox studio={studio} words={words} />
        <StudioPictureCards studio={studio} words={words} />
        {studio.sizeCard !== null ? (
          <StudioSizeCard
            card={studio.sizeCard}
            studio={studio}
            units={studio.units}
            words={words}
            phone={phone}
          />
        ) : null}
      </div>
    </>
  );
});

/** The length's box while a length is in hand, from the move as it is now (`StudioMoving`). */
function HeadLengthBox({ studio, words }: { studio: SteadyStudio; words: StudioCanvasWords }) {
  const { sizing } = useMoving();
  const box: Readonly<Record<StepInHand, () => ReactNode>> = {
    roof: () =>
      sizing === null ? null : (
        <StudioLengthBox sizing={sizing} studio={studio} units={studio.units} words={words} />
      ),
    // The Objects step's gap box stands where the roof's length box does.
    objects: () => <StudioObjectLength studio={studio} words={words} />,
    panels: () => <StudioRowDistance studio={studio} words={words} />,
    structure: () => null,
    wiring: () => null,
    result: () => null,
  };
  return box[studio.step]();
}

/** The picture button, or its thumb alone while a job is in hand. */
function HeadPicture({
  studio,
  parts,
  words,
  foot,
}: {
  studio: SteadyStudio;
  parts: FocusParts;
  words: StudioCanvasWords;
  foot: HTMLElement | null;
}) {
  const format = useFormat();
  const pickFile = useFilePick();
  const { picture, editing, moves, document, job } = studio;
  const editable = editing.kind === 'editor';
  // Your picture that did not load stays the one picked: its row then takes a new file.
  const noneShown = picture.kind === 'none' && !ownLost(picture);
  const shown: PictureChoice = noneShown ? 'none' : (document?.picture ?? 'sky');
  // The sky picture's row names it, shown or not.
  const { skyFacts } = studio;
  const drawnOn = document?.drawnOn?.takenOn ?? null;
  return (
    <StudioPictureChip
      thumbOnly={parts.pictureChip === 'thumb'}
      hidden={parts.pictureChip === 'hidden'}
      picture={picture}
      shown={shown}
      // The first length stretches the picture: its sharpness is the picture as drawn.
      sharpness={
        skyFacts === null
          ? null
          : format.fineLength(skyFacts.metresPerPixel * (document?.pictureScale ?? 1), studio.units)
      }
      takenOn={skyFacts?.takenOn == null ? null : format.monthYear(skyFacts.takenOn)}
      // The straight-down picture is in true metres: the first length never stretches it.
      shownSharpness={
        picture.kind !== 'sky'
          ? null
          : format.fineLength(
              picture.metresPerPixel *
                (studio.site.straightDown ? 1 : (document?.pictureScale ?? 1)),
              studio.units,
            )
      }
      drawnOn={drawnOn === null ? null : format.monthYear(drawnOn)}
      words={words}
      canPick={editable && job === 'looking'}
      open={studio.picturesOpen}
      onOpen={moves.showPictures}
      onPick={moves.pickPicture}
      ownLine={ownLineOf(picture, words, format, studio.units)}
      onPickFile={pickFile}
      ownLaid={studio.document?.ownPicture != null}
      onRemoveOwn={studio.ownMoves.removePicture}
      planRow={<StudioPlanRow plan={studio.own.plan} studio={studio} words={words} />}
      {...pictureDataOf(studio, words, format)}
      foot={foot}
      lineUp={chipLineUpOf(studio.lineUp, words)}
    />
  );
}

/** Your picture is the one picked, and its read failed. */
const ownLost = (picture: SteadyStudio['picture']) =>
  picture.kind === 'none' && picture.reason === 'own_not_answered';

/** The line-up's word on the chip; a tap opens the sheet where the reader may adjust it. */
function chipLineUpOf(lineUp: SteadyStudio['lineUp'], words: StudioCanvasWords): ChipLineUp | null {
  const { status } = lineUp;
  // Lined up, by the studio or by hand, the tag says nothing new: it shows only while it is needed.
  if (status === null || !lineUp.tagShown) return null;
  return {
    status,
    word: words.lineUpStatus(status),
    label: words.lineUpChipLabel(status),
    onAdjust: lineUp.canAdjust ? () => lineUp.moves.open(status === 'not_lined_up') : null,
  };
}

/** Your picture's line on the chip: a photo's day, or a drone map's sharpness and day. */
function ownLineOf(
  picture: SteadyStudio['picture'],
  words: StudioCanvasWords,
  format: ReturnType<typeof useFormat>,
  units: SteadyStudio['units'],
): string | null {
  if (ownLost(picture)) return words.ownLost;
  if (picture.kind !== 'own') return null;
  const date = picture.takenOn === null ? null : format.date(picture.takenOn);
  if (picture.pictureKind === 'photo' || picture.metresPerPixel === null) return date;
  const sharpness = format.fineLength(picture.metresPerPixel, units);
  if (!picture.placeRead) return words.ownDronePlaceless(sharpness);
  return date === null ? sharpness : `${sharpness} · ${date}`;
}
