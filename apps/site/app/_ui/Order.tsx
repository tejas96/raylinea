import styles from './order.module.css';

type Props = {
  steps: readonly { name: string; line?: string }[];
  /** The last step is not open yet, so its number stands in an empty ring. */
  later?: boolean;
  /** Side by side on a wide screen. */
  row?: boolean;
};

/** Steps one after the other. Each has a number in its own colour, and a line leads to the next one. */
export function Order({ steps, later = false, row = false }: Props) {
  return (
    <ol className={styles.steps} data-later={later} data-row={row}>
      {steps.map(({ name, line }) => (
        <li key={name}>
          <strong>{name}</strong>
          {line && <p>{line}</p>}
        </li>
      ))}
    </ol>
  );
}
