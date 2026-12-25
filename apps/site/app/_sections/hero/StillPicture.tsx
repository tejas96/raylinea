import styles from './hero.module.css';
import { sceneUrl, tallScreen } from './scene/files';

/** The finished house at noon, for a browser that cannot show the scene. */
export function StillPicture({ label }: { label: string }) {
  return (
    <picture className={styles.still}>
      <source media={tallScreen} srcSet={sceneUrl('residential', 'tall', 'still.webp')} />
      <img src={sceneUrl('residential', 'wide', 'still.webp')} alt={label} />
    </picture>
  );
}
