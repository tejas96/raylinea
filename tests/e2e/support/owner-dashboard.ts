import { type createTranslator, ownerDashboardWords } from '@raylinea/i18n';

/**
 * The owner dashboard's words a phone flow waits for (`mobile/shell.yaml`): the
 * forecast's own title, which stands whether the card holds its gap — no proposal prices the
 * pipeline yet — or its figure.
 */
export function ownerDashboardFlowWords(
  t: Awaited<ReturnType<typeof createTranslator>>,
): Record<string, string> {
  return { FORECAST: ownerDashboardWords(t.t).forecastTitle };
}
