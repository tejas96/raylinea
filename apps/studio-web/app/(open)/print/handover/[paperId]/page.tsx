import { PrintHandoverScreen, paperPage, paperPageMetadata } from '@raylinea/studio/studio/print';
import '@raylinea/theme/print.css';

export const metadata = paperPageMetadata;

/** Route entry for /print/handover/<paperId>?grant=… — routing only. */
export default paperPage(PrintHandoverScreen);
