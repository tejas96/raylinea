import { QRCode } from '../QRCode';
import { SCAN_SIDE } from './ProposalBlocks.facts';
import type { ProposalScanBlockProps } from './ProposalBlocks.types';

/** On paper, the code that opens the customer's own house in 3D; on a draft, the place it will have. */
export function ProposalScanBlock({ link, words }: ProposalScanBlockProps) {
  return (
    <div className="hg-pb-scan">
      {link === null ? (
        <span className="hg-pb-scan-place" style={{ width: SCAN_SIDE, height: SCAN_SIDE }} />
      ) : (
        <QRCode value={link} size={SCAN_SIDE} showValue={false} {...words.code} />
      )}
      <p>
        <strong>{words.title}</strong>
        <span>{link === null ? words.draft : words.line}</span>
      </p>
    </div>
  );
}
