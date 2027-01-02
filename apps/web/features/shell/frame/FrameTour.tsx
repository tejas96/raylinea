'use client';
import { useAccess } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { Tour } from '@raylinea/ui';

interface FrameTourProps {
  readonly open: boolean;
  readonly onClose: () => void;
  /** Whether this person's menu has the settings: a tour that names them else sends people looking. */
  readonly hasSettings: boolean;
}

/** Five parts of the frame, each with what it is good for to this person. Nobody needs it twice. */
export function FrameTour({ open, onClose, hasSettings }: FrameTourProps) {
  const t = useT();
  const { can } = useAccess();
  return (
    <Tour
      open={open}
      onEnd={onClose}
      next={t('tour.next')}
      skip={t('tour.skip')}
      done={t('tour.done')}
      steps={[
        // On a phone the lines of the menu stand behind one button, so the button is the part to know.
        {
          key: 'menu',
          places: ['menu-button'],
          title: t('tour.menu'),
          text: hasSettings ? t('tour.menuWhat') : t('tour.menuWhatPlain'),
        },
        { key: 'home', places: ['menu-home'], title: t('tour.home'), text: t('tour.homeWhat') },
        { key: 'search', places: ['search'], title: t('tour.search'), text: t('tour.searchWhat') },
        {
          key: 'make',
          places: ['make'],
          title: t('tour.make'),
          text: can('team.manage') ? t('tour.makeWhat') : t('tour.makeWhatTask'),
        },
        { key: 'bell', places: ['acts'], title: t('tour.bell'), text: t('tour.bellWhat') },
      ]}
    />
  );
}
