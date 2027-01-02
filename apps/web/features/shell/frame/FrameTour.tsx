'use client';
import { useT } from '@raylinea/i18n/react';
import { Tour } from '@raylinea/ui';

/** Five parts of the frame, each with what it is good for. Nobody needs it twice. */
export function FrameTour({ open, onEnd }: { open: boolean; onEnd: () => void }) {
  const t = useT();
  return (
    <Tour
      open={open}
      onEnd={onEnd}
      next={t('tour.next')}
      skip={t('tour.skip')}
      done={t('tour.done')}
      steps={[
        // On a phone the lines of the menu stand behind one button, so the button is the part to know.
        { key: 'menu', places: ['menu-button'], title: t('tour.menu'), text: t('tour.menuWhat') },
        {
          key: 'home',
          places: ['menu-home'],
          title: t('tour.home'),
          text: t('tour.homeWhat'),
        },
        {
          key: 'tasks',
          places: ['menu-tasks'],
          title: t('tour.tasks'),
          text: t('tour.tasksWhat'),
        },
        { key: 'search', places: ['search'], title: t('tour.search'), text: t('tour.searchWhat') },
        { key: 'make', places: ['make'], title: t('tour.make'), text: t('tour.makeWhat') },
        { key: 'bell', places: ['acts'], title: t('tour.bell'), text: t('tour.bellWhat') },
      ]}
    />
  );
}
