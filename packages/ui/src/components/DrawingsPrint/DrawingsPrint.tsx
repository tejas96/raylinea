import { usePageSize } from '../../utils/page-size';
import { DesignDrawing } from '../DesignDrawing';
import type { DrawingsPrintProps } from './DrawingsPrint.types';

/** A set of drawings as it prints: every sheet at its true size on a page of its own, A3 lying. */
export function DrawingsPrint({ sheets, logoUrl, pictures, nameOf }: DrawingsPrintProps) {
  usePageSize({ paper: 'a3', orientation: 'landscape' });
  return (
    <div className="hg-pp-print hg-drawings-print">
      {sheets.map((sheet) => (
        <div className="hg-pp-sheet" key={`${sheet.code} ${sheet.part}`}>
          <DesignDrawing {...{ sheet, logoUrl, pictures }} label={nameOf(sheet)} />
        </div>
      ))}
    </div>
  );
}
