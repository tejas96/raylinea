/** What a chart or a figure (`packages/ui`) says of its own read. Its name and its series are its module's. */
import type { Translator } from '../runtime';

const CHART = {
  failed: /*i18n*/ { id: 'The figures did not come' },
  failedHint: /*i18n*/ { id: 'Check your internet, then try again. Nothing is lost.' },
  retry: /*i18n*/ { id: 'Try again' },
} as const;

export function chartWords(t: Translator['t']) {
  return {
    failed: t(CHART.failed),
    failedHint: t(CHART.failedHint),
    retry: t(CHART.retry),
  };
}
