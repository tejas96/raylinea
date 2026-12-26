import type { Messages } from '../../../i18n/validate';
import { tellMe } from '../../../routing/links';
import { DemoForm, type News } from './DemoForm';
import styles from './demo.module.css';

/** For a thing that is not ready: the visitor leaves a name and one way to answer. */
export function TellMe({ words, news }: { words: Messages['Demo']; news: News }) {
  return (
    <section id={tellMe} className={styles.part}>
      <div className={styles.intro}>
        <h2>{words.news.title}</h2>
        <p>{words.news.line}</p>
      </div>
      <DemoForm words={words} news={news} />
    </section>
  );
}
