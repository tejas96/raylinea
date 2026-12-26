import type { PlanId } from '../../_brand/plans';
import { noon, pictureAt, stillUrl } from '../../_film/films';
import styles from './price.module.css';

const buildings: Record<PlanId, string> = {
  starter: pictureAt('sun', 'wide', noon),
  growth: stillUrl('size-hall'),
  pro: stillUrl('layout-more'),
  enterprise: stillUrl('ground-above'),
};

/** What a plan is large enough for: a house, a hall, a campus or a field. */
export function Building({ plan }: { plan: PlanId }) {
  return (
    <div className={styles.building} aria-hidden="true">
      {(Object.keys(buildings) as PlanId[]).map((name) => (
        // biome-ignore lint/performance/noImgElement: the site is plain files, so nothing resizes a picture.
        <img
          key={name}
          src={buildings[name]}
          alt=""
          loading={name === plan ? 'eager' : 'lazy'}
          data-on={name === plan}
        />
      ))}
    </div>
  );
}
