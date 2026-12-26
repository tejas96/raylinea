import type { Messages } from '../../../i18n/validate';
import type { Action } from '../../../routing/links';
import { ButtonLink } from '../../_ui/button';
import { PartWords } from '../../_ui/Part';
import { PriceRuler } from './PriceRuler';
import styles from './price.module.css';

type Props = {
  words: Messages['Home']['price'];
  price: Messages['Price'];
  action: Action;
  pricing: string;
};

export function Price({ words, price, action, pricing }: Props) {
  return (
    <section className={styles.part}>
      <PartWords words={words}>
        <ButtonLink href={pricing} variant="quiet" size="large">
          {words.action}
        </ButtonLink>
      </PartWords>
      <PriceRuler words={price} action={action} />
    </section>
  );
}
