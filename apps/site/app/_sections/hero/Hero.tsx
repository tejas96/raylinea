import { preload } from 'react-dom';
import { languages } from '../../../i18n/catalog';
import { href, pages } from '../../../routing/links';
import { HeroStage } from './HeroStage';
import styles from './hero.module.css';
import { LanguageLinks } from './LanguageLinks';
import language from './language.module.css';
import { StillPicture } from './StillPicture';
import { forms, sceneUrl, tallScreen } from './scene/files';
import { heroWords } from './words';

// Without JavaScript the finished picture shows, with the title over it and no dead buttons.
const withoutScript =
  '[data-appears]{opacity:1!important;visibility:visible!important}[data-needs-script]{display:none!important}';

export function Hero({ locale }: { locale: string }) {
  const words = heroWords(locale);
  const links = languages('Home').map(({ code, label }) => ({
    code,
    label,
    path: href(code, pages.Home),
  }));
  for (const form of forms) {
    const media = form === 'tall' ? tallScreen : `not all and ${tallScreen}`;
    preload(sceneUrl('residential', form, 'day-00.webp'), { as: 'image', media });
  }
  return (
    <div className={styles.stage}>
      <HeroStage locale={locale} words={words} languages={links}>
        <noscript>
          <style>{withoutScript}</style>
          <StillPicture label={words.house.picture} />
          <nav className={language.plain} data-tone aria-label={words.header.language}>
            <LanguageLinks links={links} current={locale} />
          </nav>
        </noscript>
      </HeroStage>
    </div>
  );
}
