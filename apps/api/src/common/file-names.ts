import { PAPER_LANGUAGE } from '@raylinea/domain';
import { createTranslator, fileNameWords } from '@raylinea/i18n';

/** What our own documents are saved as: in the one language of the papers, whoever saves them. */
export const fileNames = async () => fileNameWords((await createTranslator(PAPER_LANGUAGE)).t);
