import type { Messages } from '../../../i18n/validate';
import type { Action } from '../../../routing/links';
import { Device } from '../../_devices/Device';
import { ProposalScreen } from '../../_screens/ProposalScreen';
import { ButtonLink } from '../../_ui/button';
import { PartWords } from '../../_ui/Part';
import styles from './link.module.css';

type Props = {
  words: { title: string; line: string; note?: string };
  screen: Messages['Screens']['proposal'];
  /** The word that says this plan is not real. */
  example: string;
  /** Without it the part is the first one of its own page. */
  action?: Action;
};

/** The customer's phone in front of a sunny wall. The visitor can accept the plan on it. */
export function CustomerLink({ words, screen, example, action }: Props) {
  return (
    <section className={styles.part} data-tone>
      <PartWords words={words} size="big" first={!action}>
        {action && (
          <ButtonLink href={action.path} size="large">
            {action.label}
          </ButtonLink>
        )}
      </PartWords>
      <Device kind="phone" className={styles.phone} first={!action}>
        <ProposalScreen words={screen} />
      </Device>
      <small className={styles.example}>{example}</small>
    </section>
  );
}
