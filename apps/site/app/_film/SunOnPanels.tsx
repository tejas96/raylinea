import panels from './house-panels.json';
import styles from './sun-on-panels.module.css';

/**
 * The sun of a year on each panel of the `sun` film, in five steps. The steps come from the shadows
 * in the pictures of the longest and the shortest day.
 */
export function SunOnPanels() {
  return (
    <g className={styles.panels}>
      {panels.front.map((points, panel) => (
        <polygon key={points} points={points} data-sun={panels.sun[panel]} />
      ))}
    </g>
  );
}
