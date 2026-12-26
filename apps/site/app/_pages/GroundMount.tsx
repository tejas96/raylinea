import { words } from '../../i18n/words';
import { tellMe } from '../../routing/links';
import { headerData } from '../_header/header-data';
import { TellMe } from '../_sections/demo/TellMe';
import { GroundPicture } from '../_sections/plants/GroundPicture';
import { ButtonLink } from '../_ui/button';
import { Facts } from '../_ui/Facts';
import { Intro } from '../_ui/Intro';
import { PageShell } from './PageShell';

export default function GroundMount({ locale }: { locale: string }) {
  const text = words(locale, 'GroundMount', 'GroundMount');
  const { words: header } = headerData(locale, 'GroundMount');
  return (
    <PageShell locale={locale} page="GroundMount">
      <Intro heading={text.heading} line={text.line} soon={header.soon}>
        <ButtonLink href={`#${tellMe}`} size="large">
          {text.action}
        </ButtonLink>
      </Intro>
      <GroundPicture label={text.picture}>
        <Facts items={text.items} later />
      </GroundPicture>
      <TellMe words={words(locale, 'GroundMount', 'Demo', { size: '{size}' })} news="groundMount" />
    </PageShell>
  );
}
