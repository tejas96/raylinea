import styles from './language.module.css';

export function Globe() {
  return (
    <svg viewBox="0 0 24 24" className={styles.globe} aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3c5 5.2 5 12.8 0 18-5-5.2-5-12.8 0-18Z" />
    </svg>
  );
}
