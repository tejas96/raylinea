import { importWizardGoesBack, importWizardStepIndex } from '@raylinea/domain';
import { Pressable } from '../../primitives/Pressable';
import { Text } from '../../primitives/Text/Text';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { Button } from '../Button';
import { Stepper } from '../Stepper';
import type { CatalogImportProps } from './CatalogImport.types';

type ImportWhereProps = Pick<CatalogImportProps, 'words' | 'frame' | 'onBack'> & {
  onSteps: () => void;
};

/**
 * Where the wizard stands, on a narrow panel: the location line, which opens the step list, *Back*
 * from step 2, and the thin four-part step bar.
 */
export function ImportWhere({ words, frame, onBack, onSteps }: ImportWhereProps) {
  const step = importWizardStepIndex(frame);
  return (
    <div className="hg-import-where">
      <div className="hg-import-where-row">
        <Pressable
          className="hg-import-location"
          accessibilityLabel={words.locationLabel(step)}
          onPress={onSteps}
        >
          <Text as="span" variant="caption" color="secondary">
            {words.location(step)}
          </Text>
          <span className="hg-import-location-chevron">
            <ShellGlyph name="chevron" size="xs" tone="current" />
          </span>
        </Pressable>
        {importWizardGoesBack(frame) ? (
          <Button variant="ghost" size="sm" onClick={onBack}>
            {words.back}
          </Button>
        ) : null}
      </div>
      <Stepper
        variant="bars"
        steps={[...words.steps]}
        current={step}
        label={words.stepsLabel}
        words={words.stepper}
      />
    </div>
  );
}
