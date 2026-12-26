import { words } from '../../i18n/words';
import { facts } from '../_brand/facts';
import { Letter } from '../_sections/letter/Letter';
import { PageShell } from './PageShell';

export default function Privacy({ locale }: { locale: string }) {
  return (
    <PageShell locale={locale} page="Privacy">
      <Letter words={words(locale, 'Privacy', 'Privacy', { email: facts.email })} />
    </PageShell>
  );
}
