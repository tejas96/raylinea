'use client';
import type { SteadyStudio } from '@raylinea/data/react';
import { FLOOR_CHOICES } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import type { useFormat } from '@raylinea/ui';
import { StudioSiteChips } from './StudioSiteChips';

/**
 * The bar's message on the site's data (part g, board group 6), as the bar draws
 * any message: its tone, line, chips or act. A reader who may only view gets the words.
 */
export function siteBarMessage(
  studio: SteadyStudio,
  words: StudioCanvasWords,
  format: ReturnType<typeof useFormat>,
  editor: boolean,
) {
  const { site } = studio;
  const say = site.say;
  if (say === null) return null;
  const data = site.read.kind === 'ready' ? site.read.value : null;
  const dataOn = data?.dataOn ?? null;
  const month = dataOn === null ? null : format.monthYear(dataOn);
  const line = words.siteSay(say, month, editor);
  switch (say.kind) {
    case 'floors':
      return {
        tag: 'site-floors',
        tone: 'info' as const,
        line,
        chips: (
          <StudioSiteChips
            name={words.siteFloorsName}
            chips={FLOOR_CHOICES.map((floors) => ({
              key: String(floors),
              label: words.siteFloor(floors),
              onPress: () => site.setFloors(floors),
            }))}
          />
        ),
        fades: false,
      };
    case 'not_answered':
      return {
        tag: 'site-not-answered',
        tone: 'warning' as const,
        line,
        act: { label: words.tryAgain, onPress: site.retry },
      };
    default:
      // Where the heights came from, or that newer data moved them: said once, nothing to press.
      return { tag: `site-${say.kind}-${dataOn ?? ''}`, tone: 'info' as const, line };
  }
}
