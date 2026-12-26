import { preload } from 'react-dom';
import { headerData } from '../../_header/header-data';
import { LanguageLinks } from '../../_header/LanguageLinks';
import language from '../../_header/language.module.css';
import { HeroStage } from './HeroStage';
import styles from './hero.module.css';
import { StillPicture } from './StillPicture';
import { forms, sceneUrl, tallScreen } from './scene/files';
import { heroWords } from './words';

// Without JavaScript the finished picture shows, with the title over it and no dead buttons.
const withoutScript =
  '[data-appears]{opacity:1!important;visibility:visible!important}[data-needs-script]{display:none!important}';

export function Hero({ locale }: { locale: string }) {
  const words = heroWords(locale);
  const header = headerData(locale, 'Home');
  for (const form of forms) {
    const media = form === 'tall' ? tallScreen : `not all and ${tallScreen}`;
    preload(sceneUrl('residential', form, 'day-00.webp'), { as: 'image', media });
  }
  return (
    <div className={styles.stage}>
      <HeroStage locale={locale} words={words} header={header}>
        <noscript>
          <style>{withoutScript}</style>
          <StillPicture label={words.house.picture} />
          <nav className={language.plain} data-tone aria-label={header.words.language}>
            <LanguageLinks
              links={header.languages}
              current={locale}
              page="Home"
              className={language.links}
            />
          </nav>
        </noscript>
      </HeroStage>
    </div>
  );
}
