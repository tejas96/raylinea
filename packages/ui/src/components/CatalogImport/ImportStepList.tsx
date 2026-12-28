import { importWizardGoesBack, importWizardStepIndex } from '@raylinea/domain';
import { Text } from '../../primitives/Text/Text';
import { Dialog } from '../Dialog';
import { StepList } from '../Stepper';
import type { CatalogImportProps } from './CatalogImport.types';

type ImportStepListProps = Pick<
  CatalogImportProps,
  'open' | 'words' | 'frame' | 'onClose' | 'onBack'
>;

/**
 * *Where you are*, which the narrow panel's location line opens: every step with its state in a
 * word, and the line saying the report opens after the run. It offers what *Back* does, the one step
 * before this one, and no other: the wizard returns one step at a time.
 */
export function ImportStepList({ open, words, frame, onClose, onBack }: ImportStepListProps) {
  const step = importWizardStepIndex(frame);
  const reachable = importWizardGoesBack(frame) ? step - 1 : null;
  return (
    <Dialog open={open} onClose={onClose} closeLabel={words.close} title={words.whereYouAre}>
      <StepList
        steps={words.steps.map((label, index) => ({ label, reachable: index === reachable }))}
        current={step}
        reachability="entered"
        label={words.stepsLabel}
        words={words.stepper}
        onStepClick={(index) => (index === reachable ? onBack() : onClose())}
      />
      <Text variant="caption" color="secondary" align="center">
        {words.reportAfterRun}
      </Text>
    </Dialog>
  );
}
