import { words } from '../../i18n/words';
import { headerData } from '../_header/header-data';
import { EndCall } from '../_sections/close/EndCall';
import { ComingPapers } from '../_sections/papers/ComingPapers';
import { PaperRow } from '../_sections/papers/PaperRow';
import { BomSheet } from '../_sections/sheet/BomSheet';
import { Facts } from '../_ui/Facts';
import { Intro } from '../_ui/Intro';
import { Section } from '../_ui/Section';
import { PageShell } from './PageShell';

const changes = [
  { icon: 'pencil' },
  { icon: 'swap' },
  { icon: 'plus' },
  { icon: 'boxes' },
] as const;
const ready = [
  { icon: 'list' },
  { icon: 'legs' },
  { icon: 'doc' },
  { icon: 'link' },
  { icon: 'receipt' },
  { icon: 'folder' },
] as const;

export default function Papers({ locale }: { locale: string }) {
  const text = words(locale, 'Papers', 'Papers');
  const header = headerData(locale, 'Papers');
  return (
    <PageShell locale={locale} page="Papers">
      <Intro heading={text.heading} line={text.line} />
      <PaperRow words={text.row} />
      <Section
        title={text.bom.title}
        line={text.bom.line}
        ground="warm"
        tint="lead"
        more={
          <>
            <h3 className="mb-2 font-medium text-2xl">{text.change.title}</h3>
            <Facts items={text.change.items} marks={changes} />
          </>
        }
      >
        <BomSheet sample={text.bom.sample} />
      </Section>
      <Section title={text.today.title} tint="handover">
        <Facts items={text.today.items} marks={ready} wide />
      </Section>
      <ComingPapers words={text.soon} soon={text.row.soon} sign={text.sign} />
      <EndCall title={words(locale, 'Papers', 'Home').close.title} action={header.action} />
    </PageShell>
  );
}
