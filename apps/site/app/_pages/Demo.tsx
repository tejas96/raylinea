import { words } from '../../i18n/words';
import { DemoForm } from '../_sections/demo/DemoForm';
import styles from '../_sections/demo/demo.module.css';
import { Order } from '../_ui/Order';
import { PageShell } from './PageShell';

export default function Demo({ locale }: { locale: string }) {
  const text = words(locale, 'Demo', 'Demo', { size: '{size}' });
  const { title, ...next } = text.next;
  return (
    <PageShell locale={locale} page="Demo">
      <section className={styles.part}>
        <div className={styles.intro}>
          <h1>{text.heading}</h1>
          <p>{text.line}</p>
          <div className={styles.next}>
            <h2>{title}</h2>
            <Order steps={Object.values(next).map((name) => ({ name }))} />
          </div>
        </div>
        <DemoForm words={text} />
      </section>
    </PageShell>
  );
}
