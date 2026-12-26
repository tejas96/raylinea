import { words } from '../../i18n/words';
import { tellMe } from '../../routing/links';
import { Show } from '../_devices/Show';
import { headerData } from '../_header/header-data';
import { PlantScreen } from '../_screens/PlantScreen';
import { TellMe } from '../_sections/demo/TellMe';
import { Plants } from '../_sections/plants/Plants';
import { WeakString } from '../_sections/plants/WeakString';
import { BoxTurn } from '../_sections/watch/BoxTurn';
import { ButtonLink } from '../_ui/button';
import { Intro } from '../_ui/Intro';
import { Section } from '../_ui/Section';
import { PageShell } from './PageShell';

export default function Operations({ locale }: { locale: string }) {
  const text = words(locale, 'Operations', 'Operations');
  const screens = words(locale, 'Operations', 'Screens');
  const { words: header } = headerData(locale, 'Operations');
  return (
    <PageShell locale={locale} page="Operations">
      <Intro heading={text.heading} line={text.line} soon={header.soon}>
        <ButtonLink href={`#${tellMe}`} size="large">
          {text.action}
        </ButtonLink>
      </Intro>
      <Plants words={text.earth} example={screens.example} />
      <BoxTurn words={text.box} />
      <Section title={text.string.title} line={text.string.line}>
        <WeakString words={text.string} />
      </Section>
      <Show words={text.care} tone="utility" example={screens.example} later flip>
        <PlantScreen words={screens.plant} />
      </Show>
      <TellMe words={words(locale, 'Operations', 'Demo', { size: '{size}' })} news="monitoring" />
    </PageShell>
  );
}
