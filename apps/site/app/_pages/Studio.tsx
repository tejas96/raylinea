import { words } from '../../i18n/words';
import { Duo } from '../_devices/Duo';
import { headerData } from '../_header/header-data';
import { ProposalScreen } from '../_screens/ProposalScreen';
import { StudioScreen } from '../_screens/StudioScreen';
import { EndCall } from '../_sections/close/EndCall';
import { Steps } from '../_sections/steps/Steps';
import { Facts } from '../_ui/Facts';
import { Intro } from '../_ui/Intro';
import { Section } from '../_ui/Section';
import { PageShell } from './PageShell';

const tools = [
  { icon: 'cube' },
  { icon: 'sun', tint: 'utility' },
  { icon: 'scan', tint: 'visit' },
  { icon: 'road', tint: 'installation' },
  { icon: 'ruler' },
  { icon: 'undo', tint: 'visit' },
  { icon: 'save', tint: 'handover' },
  { icon: 'swap', tint: 'utility' },
  { icon: 'devices' },
  { icon: 'talk', tint: 'proposal' },
] as const;

export default function Studio({ locale }: { locale: string }) {
  const text = words(locale, 'Studio', 'Studio', { step: '{step}' });
  const screens = words(locale, 'Studio', 'Screens');
  const { action } = headerData(locale, 'Studio');
  return (
    <PageShell locale={locale} page="Studio">
      <Intro heading={text.heading} line={text.line} />
      <Duo
        example={screens.example}
        end
        first
        tablet={<StudioScreen words={screens.studio} names={text.names} />}
        phone={<ProposalScreen words={screens.proposal} />}
      />
      <Steps words={text} />
      <Section title={text.every.title} ground="warm" tint="lead">
        <Facts items={text.every.items} marks={tools} wide />
      </Section>
      <EndCall title={text.close.title} action={action} />
    </PageShell>
  );
}
