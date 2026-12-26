import type { Page } from '../../routing/links';
import { Popover, PopoverContent, PopoverTrigger } from '../_ui/popover';
import { Globe } from './Globe';
import header from './header.module.css';
import { type LanguageLink, LanguageLinks } from './LanguageLinks';
import styles from './language.module.css';

type Props = { label: string; links: readonly LanguageLink[]; current: string; page: Page };

/** The globe in the corner of a wide screen. On a phone the languages are inside the menu. */
export function LanguageMenu({ label, links, current, page }: Props) {
  return (
    <Popover>
      <PopoverTrigger
        aria-label={label}
        className={`${styles.button} ${header.mark}`}
        data-appears
        data-header-mark
        data-needs-script
      >
        <Globe />
        <span>
          <Globe />
        </span>
      </PopoverTrigger>
      <PopoverContent data-tone className={styles.panel}>
        <LanguageLinks links={links} current={current} page={page} className={styles.links} />
      </PopoverContent>
    </Popover>
  );
}
