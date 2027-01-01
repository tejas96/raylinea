import type { TranslatedText } from '@raylinea/contracts';
import type { ExplainerPaging } from '@raylinea/domain';

interface ExplainerBaseProps {
  /** The control's spoken name — "About shading loss". */
  label: TranslatedText;
  /** One short line. */
  title: TranslatedText;
  /** Beside words on a tight line: the control takes only its mark's room there. */
  inset?: boolean;
}

/**
 * An information control that opens a small bubble of TEACHING: how a feature works, why a rule
 * exists, what the product can read. What a person must read before they act — a price, a caveat, an
 * error's fix — stands on the screen and never here.
 *
 * Paging (`pages`, and the pager words a paged ask cannot be written without) is
 * `@raylinea/domain`'s `ExplainerPaging`.
 */
export type ExplainerProps = ExplainerBaseProps & ExplainerPaging<TranslatedText>;
