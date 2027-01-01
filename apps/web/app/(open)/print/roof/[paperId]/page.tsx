import { PrintRoofScreen, paperPage, paperPageMetadata } from '@raylinea/studio/studio/print';
import '@raylinea/theme/print.css';

export const metadata = paperPageMetadata;

/** Route entry for /print/roof/<paperId>?grant=… — routing only. */
export default paperPage(PrintRoofScreen);
