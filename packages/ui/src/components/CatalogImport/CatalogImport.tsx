'use client';

import { importWizardStepIndex } from '@raylinea/domain';
import { useState } from 'react';
import { Banner } from '../Banner';
import { ConfirmDialog } from '../ConfirmDialog';
import { importFileOf } from '../Import/Import.logic';
import type { ImportFormats } from '../Import/Import.types';
import { ImportColumns } from '../Import/ImportColumns';
import { ImportFileStep } from '../Import/ImportFileStep';
import { ImportFoot } from '../Import/ImportFoot';
import { ImportMatching, ImportRunning } from '../Import/ImportWaits';
import { useImportFormats } from '../Import/use-import-formats';
import { SidePanel, useSidePanelWide } from '../SidePanel';
import { Stepper } from '../Stepper';
import { actOf, quietLineOf } from './CatalogImport.steps';
import type { CatalogImportProps } from './CatalogImport.types';
import { columnFieldsOf, columnsOf, readyNowOf, scopeIn } from './CatalogImport.view';
import { ImportRows } from './ImportRows';
import { ImportSkeleton } from './ImportSkeleton';
import { ImportStepList } from './ImportStepList';
import { ImportWhere } from './ImportWhere';
import './CatalogImport.css';

/** The catalog import wizard, in a side panel beside the page that opened it. */
export function CatalogImport(given: CatalogImportProps) {
  // A filter the step cannot show is dropped, so the report never opens empty.
  const props = { ...given, scope: scopeIn(given.scope, given.frame) };
  const { words, frame, job } = props;
  const formats = useImportFormats();
  const wide = useSidePanelWide();
  const [stepsOpen, setStepsOpen] = useState(false);
  const [asking, setAsking] = useState(false);
  const close = () => (props.unsent ? setAsking(true) : props.onClose());
  const step = importWizardStepIndex(frame);
  const readyNow = readyNowOf(props);
  // A report still opening draws its line alone, no act (m17-j).
  const act = reportUnread(props) ? null : actOf(props, readyNow);
  const file = job === null ? null : importFileOf(job, words, formats, props.mapping);
  const quiet = quietLineOf(props);

  return (
    <>
      <SidePanel
        open={props.open}
        onClose={close}
        closeLabel={words.close}
        title={words.title}
        subtitle={file?.subtitle}
        meta={
          wide ? (
            <Stepper
              variant="numbered-bars"
              steps={[...words.steps]}
              current={step}
              label={words.stepsLabel}
              words={words.stepper}
            />
          ) : (
            <ImportWhere
              words={words}
              frame={frame}
              onBack={props.onBack}
              onSteps={() => setStepsOpen(true)}
            />
          )
        }
        footer={<ImportFoot {...props} onClose={close} act={act} quiet={quiet} wide={wide} />}
      >
        <div className="hg-import" data-wide={wide}>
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
          <ImportStep props={props} wide={wide} formats={formats} readyNow={readyNow} />
        </div>
      </SidePanel>
      <ImportStepList
        open={props.open && stepsOpen && !wide}
        words={words}
        frame={frame}
        onClose={() => setStepsOpen(false)}
        onBack={() => {
          setStepsOpen(false);
          props.onBack();
        }}
      />
      <ConfirmDialog
        open={props.open && asking}
        {...words.discard}
        onConfirm={() => {
          setAsking(false);
          props.onClose();
        }}
        onCancel={() => setAsking(false)}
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
