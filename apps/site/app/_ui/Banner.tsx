import styles from './banner.module.css';

/** One picture over the whole width. Its words, if it needs any, stand in the part before it. */
export function Banner({ wide, tall }: { wide: string; tall: string }) {
  return (
    <picture className={styles.banner}>
      <source media="(max-width: 860px)" srcSet={tall} />
      <img src={wide} alt="" />
    </picture>
  );
}
