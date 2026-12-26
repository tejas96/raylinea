import type { Messages } from '../../i18n/validate';
import { StatusBar } from '../_devices/Device';
import type { Tint } from '../_ui/tints';
import styles from './news.module.css';

/** What a sales person sees after a proposal went out: each thing that happened, newest at the end. */
export function NewsScreen({ words }: { words: Messages['Screens']['news'] }) {
  const news: readonly { tint: Tint; title: string; line: string; action?: string; big?: true }[] =
    [
      { tint: 'lead', title: words.sent, line: words.sentLine },
      { tint: 'utility', title: words.question, line: words.questionLine, action: words.call },
      { tint: 'visit', title: words.version, line: words.versionLine },
      { tint: 'handover', title: words.yes, line: words.yesLine, big: true },
      { tint: 'installation', title: words.start, line: words.startLine },
    ];
  return (
    <div className={styles.screen} role="img" aria-label={words.label}>
      <StatusBar />
      <p className={styles.title}>
        {words.title}
        <span data-tint="handover">{words.state}</span>
      </p>
      <ol>
        {news.map(({ tint, title, line, action, big }) => (
          <li key={title + tint} data-tint={tint} data-big={big}>
            <strong>{title}</strong>
            {line}
            {action && <b>{action}</b>}
          </li>
        ))}
      </ol>
      <p className={styles.job}>{words.job}</p>
    </div>
  );
}
