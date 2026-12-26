import { words } from '../../i18n/words';
import { site } from '../_brand/site';
import { headerData } from '../_header/header-data';
import { EndCall } from '../_sections/close/EndCall';
import { Plans } from '../_sections/plans/Plans';
import { Questions } from '../_sections/questions/Questions';
import { Facts } from '../_ui/Facts';
import { Intro } from '../_ui/Intro';
import { Section } from '../_ui/Section';
import { PageShell } from './PageShell';

const always = [
  { icon: 'users', tint: 'lead' },
  { icon: 'devices', tint: 'visit' },
  { icon: 'talk', tint: 'proposal' },
  { icon: 'star', tint: 'utility' },
] as const;

export default function Pricing({ locale }: { locale: string }) {
  const { questions, ...text } = words(locale, 'Pricing', 'Pricing', {
    plan: '{plan}',
    price: '{price}',
    link: '{link}',
  });
  const price = words(locale, 'Pricing', 'Price', { amount: '{amount}', size: '{size}' });
  const { demo, paths, words: header } = headerData(locale, 'Pricing');
  return (
    <PageShell locale={locale} page="Pricing">
      <Intro heading={text.heading} line={text.line} />
      <Plans
        words={{ ...text, questions }}
        price={price}
        soon={header.soon}
        action={demo}
        link={new URL(paths.Pricing, site.url).href}
      />
      <Section title={text.every.title} ground="warm">
        <Facts items={text.every.items} marks={always} wide />
      </Section>
      <Questions words={questions} />
      <EndCall title={words(locale, 'Pricing', 'Home').close.title} action={demo} />
    </PageShell>
  );
}
