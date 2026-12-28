import type { TranslatedText } from '@raylinea/contracts';
import type { ShownLine } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { proposalBuilderLabels } from './proposal-builder-screen';
import { studioBomWords } from './studio-bom';
import type { BomFigures } from './studio-bom-spec';
import { studioSteelWords } from './studio-steel';

/** What a proposal says in its own language of the design it stands on, as the server writes it. */
export interface ProposalDesignWords {
  /** *Also for you*: the name an extra has in the BOM, a person's own as they typed it. */
  readonly extra: (extra: Pick<ShownLine, 'name' | 'words'>) => TranslatedText;
  /** `25-year warranty`. */
  readonly warranty: (years: number) => string;
}

/** `say`: the figures of the document's language, and the names its market has. */
export function proposalDesignWords(t: Translator['t'], say: BomFigures): ProposalDesignWords {
  const bom = studioBomWords(t, studioSteelWords(t));
  return {
    extra: (extra) => bom.name(extra, say),
    warranty: proposalBuilderLabels(t).warrantyYears,
  };
}
