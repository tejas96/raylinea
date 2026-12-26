import type { Action } from '../../../routing/links';
import { ButtonLink } from '../../_ui/button';
import styles from './end-call.module.css';

type Props = { title: string; action: Action };

/** The last words of a page, with the one next step. */
export function EndCall({ title, action }: Props) {
  return (
    <section className={styles.call}>
      <h2>{title}</h2>
      <ButtonLink href={action.path} size="large">
        {action.label}
      </ButtonLink>
    </section>
  );
}
