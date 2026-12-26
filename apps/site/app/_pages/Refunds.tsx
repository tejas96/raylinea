import { words } from '../../i18n/words';
import { facts } from '../_brand/facts';
import { Letter } from '../_sections/letter/Letter';
import { PageShell } from './PageShell';

export default function Refunds({ locale }: { locale: string }) {
  return (
    <PageShell locale={locale} page="Refunds">
      <Letter words={words(locale, 'Refunds', 'Refunds', { email: facts.email })} />
    </PageShell>
  );
}
