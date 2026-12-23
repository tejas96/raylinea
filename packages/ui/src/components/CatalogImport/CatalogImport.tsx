'use client';

import { importWizardStepIndex } from '@raylinea/domain';
import { useId, useState } from 'react';
import { Banner } from '../Banner';
import { EditorSurface } from '../EditorSurface/EditorSurface';
import { importFileOf } from '../Import/Import.logic';
import type { ImportFormats } from '../Import/Import.types';
import { ImportColumns } from '../Import/ImportColumns';
import { ImportFileStep } from '../Import/ImportFileStep';
import { ImportFoot } from '../Import/ImportFoot';
import { ImportMatching, ImportRunning } from '../Import/ImportWaits';
import { useImportFormats } from '../Import/use-import-formats';
import { Stepper } from '../Stepper';
import { actOf, quietLineOf } from './CatalogImport.steps';
import type { CatalogImportProps } from './CatalogImport.types';
import { columnFieldsOf, columnsOf, readyNowOf, scopeIn } from './CatalogImport.view';
import { ImportHead } from './ImportHead';
import { ImportRows } from './ImportRows';
import { ImportSkeleton } from './ImportSkeleton';
import { ImportStepList } from './ImportStepList';
import './CatalogImport.css';

/** The panel's width at 1536, and the layer width under which the wizard is a sheet. */
const PANEL_WIDTH = 960;
const PANEL_ABOVE = 720;

/**
 * The catalog import wizard on the web: a 960px non-modal side panel over the page
 * that opened it, drawing the 1536 frames, and below the panel's width a sheet drawing the 375
 * frames — full height for the four steps, sized to its content for the two waits. Which width is
 * drawn is `EditorSurface`'s answer, never the window's.
 */
export function CatalogImport(given: CatalogImportProps) {
  // A filter the step cannot show is dropped, so the report never opens empty.
  const props = { ...given, scope: scopeIn(given.scope, given.frame) };
  const { words, frame, job } = props;
  const formats = useImportFormats();
  const titleId = useId();
  const [stepsOpen, setStepsOpen] = useState(false);
  const step = importWizardStepIndex(frame);
  const readyNow = readyNowOf(props);
  // A report still opening draws its line alone, no act (m17-j).
  const act = reportUnread(props) ? null : actOf(props, readyNow);
  const file = job === null ? null : importFileOf(job, words, formats, props.mapping);
  const quiet = quietLineOf(props);
  const wait = frame === 'matching' || frame === 'running';

  return (
    <>
      <EditorSurface
        open={props.open}
        onClose={props.onClose}
        closeLabel={words.close}
        panelAbove={PANEL_ABOVE}
        width={PANEL_WIDTH}
        modal={false}
        density="functional"
        sheetProps={{
          modal: true,
          showClose: false,
          handle: wait,
          size: wait ? 'auto' : 'full',
          bodyScrolls: false,
          labelId: titleId,
          footer: <ImportFoot {...props} act={act} quiet={quiet} wide={false} />,
        }}
        panelProps={{
          title: words.title,
          subtitle: file?.subtitle,
          subtitleFace: 'sans',
          showClose: true,
          meta: (
            <Stepper
              variant="numbered-bars"
              steps={[...words.steps]}
              current={step}
              label={words.stepsLabel}
              words={words.stepper}
            />
          ),
          footer: <ImportFoot {...props} act={act} quiet={quiet} wide />,
        }}
      >
        {({ panel }) => (
          <div
            className="hg-import"
            data-wide={panel ? 'true' : 'false'}
            data-wait={wait ? 'true' : 'false'}
          >
            {panel ? null : (
              <ImportHead
                words={words}
                frame={frame}
                step={step}
                titleId={titleId}
                onClose={props.onClose}
                onBack={props.onBack}
                onSteps={() => setStepsOpen(true)}
              />
            )}
            <div className="hg-import-body" data-frame={frame}>
              {props.notice === null ? null : (
                <Banner
                  kind="state"
                  title={props.notice.title}
                  dismissible={false}
                  density="functional"
                >
                  {props.notice.message}
                </Banner>
              )}
              <ImportStep props={props} wide={panel} formats={formats} readyNow={readyNow} />
            </div>
          </div>
        )}
      </EditorSurface>
      <ImportStepList
        open={props.open && stepsOpen}
        words={words}
        step={step}
        onClose={() => setStepsOpen(false)}
        onBack={() => {
          setStepsOpen(false);
          props.onBack();
        }}
      />
    </>
  );
}

interface ImportStepProps {
  props: CatalogImportProps;
  wide: boolean;
  formats: ImportFormats;
  readyNow: number;
}

/** The frame's body: a step, or one of its waits. */
function ImportStep({ props, wide, formats, readyNow }: ImportStepProps) {
  switch (props.frame) {
    case 'empty':
    case 'reading':
    case 'unreadable':
    case 'file':
      return <ImportFileStep {...props} wide={wide} formats={formats} />;
    case 'columns':
      return (
        <ImportColumns
          words={props.words}
          fields={columnFieldsOf(props.words)}
          columns={columnsOf(props.job, props.mapping)}
          samples={false}
          wide={wide}
          onPlace={props.onPlace}
        />
      );
    case 'matching':
      return <ImportMatching words={props.words} />;
    case 'running':
      return props.job === null ? null : (
        <ImportRunning {...props} job={props.job} formats={formats} />
      );
    case 'preview':
    case 'report':
      // A kept report opening, or its lists not yet read: the report's own loading form (m17-j).
      return props.opening || reportUnread(props) ? (
        <ImportSkeleton {...props} wide={wide} formats={formats} />
      ) : (
        <ImportRows {...props} wide={wide} formats={formats} readyNow={readyNow} />
      );
  }
}

/** The report's lists have not answered yet: none holds a row, and each is still loading. */
function reportUnread(props: CatalogImportProps): boolean {
  const { groups } = props.lists;
  return (
    props.frame === 'report' &&
    groups.length > 0 &&
    groups.every((group) => group.read.kind === 'loading')
  );
}
