import { Logo } from '../../_brand/Logo';
import { tints } from '../../_ui/tints';
import { sampleBom } from '../papers/sample-bom';
import styles from './sheet.module.css';

/** A sample BOM as a sheet of paper. It is white at night too, as paper is. */
export function BomSheet({ sample }: { sample: string }) {
  return (
    <article className={styles.sheet} data-tone id="bom">
      <header>
        <h3>BOM</h3>
        <span>{sample}</span>
      </header>
      <table lang="en">
        <thead>
          <tr>
            <th scope="col">{sampleBom.item}</th>
            <th scope="col">{sampleBom.quantity}</th>
          </tr>
        </thead>
        {sampleBom.groups.map(({ name, lines }, index) => (
          <tbody key={name} data-tint={tints[index % tints.length]}>
            <tr>
              <th colSpan={2} scope="colgroup">
                {name}
              </th>
            </tr>
            {lines.map(({ item, quantity }) => (
              <tr key={item}>
                <td>{item}</td>
                <td>{quantity}</td>
              </tr>
            ))}
          </tbody>
        ))}
      </table>
      <p className={styles.missing} lang="en">
        <strong>{sampleBom.missing}</strong>
        {sampleBom.missingLine}
      </p>
      <footer>
        <Logo width={92} tone="navy" />
      </footer>
    </article>
  );
}
