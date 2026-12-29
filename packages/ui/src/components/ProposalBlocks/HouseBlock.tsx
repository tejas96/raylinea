import { ProposalPicture } from '../ProposalPicture';
import type { ProposalHouseBlockProps } from './ProposalBlocks.types';

/** The customer's house, with its panels: the whole of it, then two small ones with what they show. */
export function ProposalHouseBlock({ mode, house, small = true, words }: ProposalHouseBlockProps) {
  return (
    <div className="hg-pb-house" data-mode={mode}>
      <ProposalPicture src={house.whole} className="hg-pb-house-whole" />
      {small ? (
        <div className="hg-pb-house-pair">
          <figure>
            <ProposalPicture src={house.top} />
            <figcaption>{words.top}</figcaption>
          </figure>
          <figure>
            <ProposalPicture src={house.close} />
            <figcaption>{words.close}</figcaption>
          </figure>
        </div>
      ) : null}
    </div>
  );
}
