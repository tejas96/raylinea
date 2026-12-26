import type { ReactNode } from 'react';
import type { Messages } from '../../../i18n/validate';
import type { Action } from '../../../routing/links';
import { Device } from '../../_devices/Device';
import { ButtonLink } from '../../_ui/button';
import { PartWords } from '../../_ui/Part';
import styles from './screen.module.css';

type Props = {
  words: Messages['Home']['screen'];
  action: Action;
  /** The word that says that the design is not real. */
  example: string;
  children: ReactNode;
};

/** The whole studio on a tablet, early on the page, so a visitor sees the tool and not only houses. */
export function OneScreen({ words, action, example, children }: Props) {
  return (
    <section className={styles.part}>
      <PartWords words={words}>
        <ButtonLink href={action.path} size="large">
          {action.label}
        </ButtonLink>
      </PartWords>
      <div className={styles.picture}>
        <Device kind="tablet" className={styles.tablet}>
          {children}
        </Device>
        <small>{example}</small>
      </div>
    </section>
  );
}
