import { ProposalPicture } from '../ProposalPicture';
import type { DesignCoverProps } from './DesignCover.types';
import './DesignCover.css';

/** A design's cover, on the web. */
export function DesignCover({ picture, words, mark }: DesignCoverProps) {
  return (
    <span
      className="hg-design-cover"
      data-picture={picture === null ? undefined : ''}
      data-marked={mark === undefined ? undefined : ''}
    >
      {picture === null ? (
        <span className="hg-design-cover-word">{words.none}</span>
      ) : (
        <ProposalPicture src={picture.url} />
      )}
      {mark === undefined ? null : <span className="hg-design-cover-mark">{mark}</span>}
      {picture?.googleMap ? <span className="hg-design-cover-credit">{words.imagery}</span> : null}
    </span>
  );
}
