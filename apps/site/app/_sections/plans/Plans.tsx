'use client';

import type { Messages } from '../../../i18n/validate';
import type { Action } from '../../../routing/links';
import { type PlanId, plans, planTints, rupees, sizeText } from '../../_brand/plans';
import { PriceRuler, type Time } from '../price/PriceRuler';
import styles from './plans.module.css';

type Props = {
  words: Messages['Pricing'];
  price: Messages['Price'];
  soon: string;
  action: Action;
  /** The whole address of this page, for a message to a partner. */
  link: string;
};

const order = [...plans.map(({ id }) => id), 'enterprise'] as const;

/** The ruler finds the plan, and the four plans below it say what is in each one. */
export function Plans({ words, price, soon, action, link }: Props) {
  function priceOf(id: PlanId, time: Time) {
    const plan = plans.find((paid) => paid.id === id);
    if (!plan) return price.talk;
    return `${rupees(plan[time])} ${time === 'month' ? price.aMonth : price.aYear}`;
  }
  function messageOf(id: PlanId, time: Time) {
    return words.sendText
      .replace('{plan}', price.plans[id])
      .replace('{price}', priceOf(id, time))
      .replace('{link}', link);
  }

  return (
    <div className={styles.plans}>
      <PriceRuler
        words={price}
        action={action}
        send={(open, time) => ({
          label: words.send,
          path: `https://wa.me/?text=${encodeURIComponent(messageOf(open, time))}`,
        })}
      >
        {(open, time) => (
          <ol className={styles.list}>
            {order.map((id) => {
              const plan = plans.find((paid) => paid.id === id);
              const { items, soon: later } = words.plans[id];
              return (
                <li key={id} data-open={id === open} data-tint={planTints[id]}>
                  <h2>{price.plans[id]}</h2>
                  <p>{priceOf(id, time)}</p>
                  <ul>
                    {plan && <li>{price.upTo.replace('{size}', sizeText(plan.upToKw))}</li>}
                    {items.split('\n').map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                    {later
                      .split('\n')
                      // A message cannot be blank, so "-" says that nothing comes later.
                      .filter((item) => item !== '-')
                      .map((item) => (
                        <li key={item} data-soon>
                          {item} <small>{soon}</small>
                        </li>
                      ))}
                  </ul>
                </li>
              );
            })}
          </ol>
        )}
      </PriceRuler>
      <p className={styles.export}>
        {words.export} <small>{soon}</small>
      </p>
    </div>
  );
}
