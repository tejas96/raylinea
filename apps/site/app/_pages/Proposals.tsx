import { words } from '../../i18n/words';
import { Show } from '../_devices/Show';
import { headerData } from '../_header/header-data';
import { NewsScreen } from '../_screens/NewsScreen';
import { EndCall } from '../_sections/close/EndCall';
import { CustomerLink } from '../_sections/link/CustomerLink';
import { Covers } from '../_sections/papers/Covers';
import { Facts } from '../_ui/Facts';
import { Section } from '../_ui/Section';
import { PageShell } from './PageShell';

const look = [
  { icon: 'star', tint: 'lead' },
  { icon: 'chart', tint: 'handover' },
  { icon: 'receipt', tint: 'utility' },
  { icon: 'talk', tint: 'proposal' },
] as const;
const steps = [{ icon: 'star' }, { icon: 'cube' }, { icon: 'boxes' }, { icon: 'users' }] as const;

export default function Proposals({ locale }: { locale: string }) {
  const text = words(locale, 'Proposals', 'Proposals');
  const home = words(locale, 'Proposals', 'Home');
  const screens = words(locale, 'Proposals', 'Screens');
  const { action } = headerData(locale, 'Proposals');
  return (
    <PageShell locale={locale} page="Proposals">
      <CustomerLink
        words={{ title: text.heading, line: text.line }}
        screen={screens.proposal}
        example={screens.example}
      />
      <Section
        title={text.look.title}
        ground="warm"
        more={<Facts items={text.look.items} marks={look} />}
      >
        <Covers words={text.covers} example={screens.example} />
      </Section>
      <Section title={text.make.title} line={text.make.note} tint="lead">
        <Facts items={text.make.steps} marks={steps} wide />
      </Section>
      <Show words={text.after} tone="handover" example={screens.example} flip>
        <NewsScreen words={screens.news} />
      </Show>
      <EndCall title={home.close.title} action={action} />
    </PageShell>
  );
}
