import { words } from '../../i18n/words';
import { Duo } from '../_devices/Duo';
import { Show } from '../_devices/Show';
import { headerData } from '../_header/header-data';
import { BoardScreen } from '../_screens/BoardScreen';
import { DayScreen } from '../_screens/DayScreen';
import { LeadsScreen } from '../_screens/LeadsScreen';
import { NewsScreen } from '../_screens/NewsScreen';
import { SiteScreen } from '../_screens/SiteScreen';
import { EndCall } from '../_sections/close/EndCall';
import { JobSteps } from '../_sections/job/Job';
import { Facts } from '../_ui/Facts';
import { Intro } from '../_ui/Intro';
import { Section } from '../_ui/Section';
import { PageShell } from './PageShell';

const roles = [
  { icon: 'chart', tint: 'handover' },
  { icon: 'link', tint: 'lead' },
  { icon: 'camera', tint: 'visit' },
  { icon: 'tool', tint: 'installation' },
] as const;

export default function Crm({ locale }: { locale: string }) {
  const text = words(locale, 'Crm', 'Crm');
  const home = words(locale, 'Crm', 'Home');
  const screens = words(locale, 'Crm', 'Screens');
  const { action } = headerData(locale, 'Crm');
  return (
    <PageShell locale={locale} page="Crm">
      <Intro heading={text.heading} line={text.line} />
      <Duo
        example={screens.example}
        first
        ground="cool"
        tablet={<BoardScreen words={screens.board} steps={home.job.steps} />}
        phone={<NewsScreen words={screens.news} />}
      />
      <JobSteps words={home.job} />
      <Show words={text.lead} tone="lead" example={screens.example}>
        <LeadsScreen words={screens.leads} />
      </Show>
      <Show words={text.day} tone="visit" example={screens.example} flip>
        <DayScreen words={screens.day} steps={home.job.steps} />
      </Show>
      <Show
        words={{ ...text.project, line: text.watch }}
        tone="installation"
        example={screens.example}
      >
        <SiteScreen words={screens.site} />
      </Show>
      <Section title={text.roles.title} ground="warm">
        <Facts items={text.roles.items} marks={roles} wide />
      </Section>
      <EndCall title={home.close.title} action={action} />
    </PageShell>
  );
}
