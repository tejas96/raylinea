'use client';

import { Slider } from '@base-ui/react/slider';
import { type ReactNode, useState } from 'react';
import type { Messages } from '../../../i18n/validate';
import { type Action, demoPath } from '../../../routing/links';
import {
  monthOfYear,
  type PaidPlan,
  type PlanId,
  planFor,
  planTints,
  rupees,
  sizeText,
  stops,
} from '../../_brand/plans';
import { ButtonLink } from '../../_ui/button';
import { ChoiceGroup } from '../../_ui/choice-group';
import { Building } from './Building';
import styles from './price.module.css';

type Props = {
  words: Messages['Price'];
  /** The demo page, and what its button says. */
  action: Action;
  /** A second action beside the demo, for the plan that is on the ruler now. */
  send?: (plan: PlanId, time: Time) => Action;
  /** What stands below the ruler and follows it. */
  children?: (plan: PlanId, time: Time) => ReactNode;
};
export type Time = keyof Pick<PaidPlan, 'month' | 'year'>;

const firstStop = 3;
const last = stops.length - 1;
/** Where one plan ends and the next one starts. */
const borders = stops.flatMap(({ kw }, index) =>
  planFor(kw)?.upToKw === kw ? [{ kw, place: index / last }] : [],
);
const whole = 100;

export function PriceRuler({ words, action, send, children }: Props) {
  const [stop, setStop] = useState(firstStop);
  const [time, setTime] = useState<Time>('year');
  const kw = stops[stop]?.kw ?? 0;
  const plan = planFor(kw);
  const id = plan?.id ?? 'enterprise';
  const size = plan ? sizeText(kw) : words.sizes.beyond;
  const sent = send?.(id, time);
  const demo = demoPath(action.path, 'price', kw);

  return (
    <div className={styles.ruler} data-wide={Boolean(children)} data-tint={planTints[id]}>
      <Building plan={id} />
      <div className={styles.controls}>
        <div className={styles.price} aria-live="polite">
          <p className={styles.plan}>{words.plans[id]}</p>
          {plan ? (
            <>
              <p className={styles.amount}>
                <strong>{rupees(plan[time])}</strong>{' '}
                {time === 'month' ? words.aMonth : words.aYear}
              </p>
              <p>
                {time === 'year'
                  ? words.yearLine.replace('{amount}', rupees(monthOfYear(plan)))
                  : words.upTo.replace('{size}', sizeText(plan.upToKw))}
              </p>
            </>
          ) : (
            <>
              <p className={styles.amount}>
                <strong>{words.talk}</strong>
              </p>
              <p>{words.talkLine}</p>
            </>
          )}
        </div>

        <Slider.Root value={stop} min={0} max={last} onValueChange={(value) => setStop(value)}>
          <div className={styles.size}>
            <Slider.Label>{words.size}</Slider.Label>
            <output>{size}</output>
          </div>
          <Slider.Control className={styles.control}>
            <Slider.Track className={styles.track}>
              <Slider.Indicator className={styles.filled} />
              <Slider.Thumb className={styles.thumb} getAriaValueText={() => size} />
            </Slider.Track>
          </Slider.Control>
          <div className={styles.borders} aria-hidden="true">
            {borders.map((border) => (
              <span
                key={border.kw}
                data-passed={kw > border.kw}
                style={{ left: `${border.place * whole}%` }}
              >
                {sizeText(border.kw)}
              </span>
            ))}
          </div>
        </Slider.Root>

        <div className={styles.foot}>
          <ChoiceGroup
            label={words.time}
            value={time}
            choices={[
              { value: 'month', label: words.month },
              { value: 'year', label: words.year },
            ]}
            onChoose={setTime}
          />
          <div className={styles.actions}>
            {sent && (
              <ButtonLink href={sent.path} variant="quiet" size="large">
                {sent.label}
              </ButtonLink>
            )}
            <ButtonLink href={demo} size="large">
              {plan ? action.label : words.talk}
            </ButtonLink>
          </div>
        </div>
        <p className={styles.tax}>{words.tax}</p>
      </div>
      {children?.(id, time)}
    </div>
  );
}
