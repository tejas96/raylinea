import { words } from '../../i18n/words';
import { facts } from '../_brand/facts';
import { stillUrl } from '../_film/films';
import { Banner } from '../_ui/Banner';
import { Facts } from '../_ui/Facts';
import { Intro } from '../_ui/Intro';
import { Section } from '../_ui/Section';
import { PageShell } from './PageShell';

const reasons = [
  { icon: 'layers', tint: 'lead' },
  { icon: 'talk', tint: 'proposal' },
  { icon: 'chart', tint: 'handover' },
] as const;

export default function Company({ locale }: { locale: string }) {
  const text = words(locale, 'Company', 'Company');
  const { contact } = text;
  const lines = [
    [contact.maker, facts.legalName],
    [contact.address, facts.address],
    [contact.phone, facts.phone],
  ].flatMap(([name, value]) => (value ? [`${name}: ${value}`] : []));
  return (
    <PageShell locale={locale} page="Company">
      <Intro heading={text.heading} line={text.line} />
      <Banner wide={stillUrl('layout-more')} tall={stillUrl('layout-more-tall')} />
      <Section title={text.why.title}>
        <Facts items={text.why.items} marks={reasons} />
      </Section>
      <Section title={contact.title} ground="warm">
        <p>
          <a href={`mailto:${facts.email}`} className="text-2xl underline underline-offset-4">
            {facts.email}
          </a>
        </p>
        {lines.length > 0 && <Facts items={lines.join('\n')} />}
      </Section>
    </PageShell>
  );
}
