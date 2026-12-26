import { words } from '../../i18n/words';
import { demoPath } from '../../routing/links';
import { Duo } from '../_devices/Duo';
import { Footer } from '../_footer/Footer';
import { headerData } from '../_header/header-data';
import { FloatingBar } from '../_header/PageHeader';
import { BoardScreen } from '../_screens/BoardScreen';
import { DayScreen } from '../_screens/DayScreen';
import { StudioScreen } from '../_screens/StudioScreen';
import { Bom } from '../_sections/bom/Bom';
import { Close } from '../_sections/close/Close';
import { Hero } from '../_sections/hero/Hero';
import { Job } from '../_sections/job/Job';
import { Layouts } from '../_sections/layouts/Layouts';
import { CustomerLink } from '../_sections/link/CustomerLink';
import { Power } from '../_sections/power/Power';
import { Price } from '../_sections/price/Price';
import { Questions } from '../_sections/questions/Questions';
import { Roof } from '../_sections/roof/Roof';
import { OneScreen } from '../_sections/screen/OneScreen';
import { Seasons } from '../_sections/seasons/Seasons';
import { Steel } from '../_sections/steel/Steel';
import { Watch } from '../_sections/watch/Watch';
import { SkipLink } from '../_ui/SkipLink';

export default function Home({ locale }: { locale: string }) {
  const text = words(locale, 'Home', 'Home');
  const price = words(locale, 'Home', 'Price', { amount: '{amount}', size: '{size}' });
  const screens = words(locale, 'Home', 'Screens');
  const header = headerData(locale, 'Home');
  const { action, paths } = header;
  return (
    <>
      {/* It jumps to the title of the hero, because the menu is inside the hero. */}
      <SkipLink locale={locale} />
      <main>
        <Hero locale={locale} />
        {/* The bar of the hero goes away with it, so this one takes its place. */}
        <div>
          <FloatingBar data={header} />
          <Roof words={text.roof} action={paths.Studio} />
          <OneScreen words={text.screen} action={action} example={screens.example}>
            <StudioScreen
              words={screens.studio}
              names={words(locale, 'Home', 'Studio', { step: '{step}' }).names}
            />
          </OneScreen>
          <Seasons words={text.seasons} />
          <Layouts words={text.layouts} action={demoPath(paths.Demo, 'roof')} />
          <Steel words={text.steel} />
          <Power words={text.power} />
          <Bom words={text.bom} action={`${paths.Papers}#bom`} />
          <CustomerLink
            words={text.link}
            screen={screens.proposal}
            example={screens.example}
            action={{ label: text.link.action, path: paths.Proposals }}
          />
          <Job words={text.job} action={paths.Crm}>
            <Duo
              example={screens.example}
              ground="cool"
              tablet={<BoardScreen words={screens.board} steps={text.job.steps} />}
              phone={<DayScreen words={screens.day} steps={text.job.steps} />}
            />
          </Job>
          <Price words={text.price} price={price} action={header.demo} pricing={paths.Pricing} />
          <Watch words={text.watch} soon={header.words.soon} action={paths.Operations} />
          <Questions words={text.questions} />
          <Close words={text.close} action={action} />
        </div>
      </main>
      <Footer header={header} />
    </>
  );
}
