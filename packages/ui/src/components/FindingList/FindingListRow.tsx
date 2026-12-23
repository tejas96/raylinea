import type { TranslatedText } from '@raylinea/contracts';
import { Pressable } from '../../primitives/Pressable';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { Button } from '../Button/Button';
import { renderPending } from '../PendingAction';
import type { StatusTone } from '../StatusMark';
import { StatusMark } from '../StatusMark';
import type { Finding, FindingListWords, FindingStatus } from './FindingList.types';
import { jumpWords, statusOf } from './FindingList.verdict';
import { FINDING_MARK_GLYPH, findingJump, findingStatusLabel } from './FindingListRow.logic';

/** The three statuses in the StatusMark vocabulary. Ready is a pass, not an absence. */
export const FINDING_TONE: Record<FindingStatus, StatusTone> = {
  blocking: 'danger',
  attention: 'warning',
  ready: 'success',
};

/** The row's own mark. The status pill beside it therefore needs no second glyph. */
function Mark({ status }: { status: FindingStatus }) {
  return (
    <span aria-hidden="true" className="hg-finding-mark" data-status={status}>
      <ShellGlyph name={FINDING_MARK_GLYPH[status]} size="xs" tone="current" />
    </span>
  );
}

interface FindingListRowProps {
  finding: Finding;
  words: FindingListWords;
  onJump?: (finding: Finding) => void;
  jumpLabel?: TranslatedText;
}

/** One finding: the mark, the check, its meaning in plain language, and the act that fixes it. */
export function FindingListRow({ finding, words, onJump, jumpLabel }: FindingListRowProps) {
  const status = statusOf(finding);
  const jump = findingJump(finding, onJump);
  const jumpName = jumpWords(finding, words, jumpLabel);
  const pending = renderPending(finding.pending, { size: 12 });
  return (
    <li className="hg-finding-row">
      <Mark status={status} />
      <div className="hg-finding-body">
        <div className="hg-finding-head">
          <span className="hg-finding-title">{finding.title}</span>
          <StatusMark
            tone={FINDING_TONE[status]}
            label={findingStatusLabel(finding, status, words)}
            mark={false}
            className="hg-finding-status"
          />
        </div>
        {/* The meaning in plain language, always — a check name is not a sentence. */}
        {finding.meaning === undefined ? null : (
          <p className="hg-finding-meaning">{finding.meaning}</p>
        )}
        {finding.family === undefined ? null : (
          <p className="hg-finding-family">{finding.family}</p>
        )}
        {pending}
        {jump === undefined && finding.fix === undefined ? null : (
          <div className="hg-finding-acts">
            {jump === undefined ? null : (
              <Button
                variant="secondary"
                size="md"
                onClick={jump}
                iconRight={<ShellGlyph name="arrow-right" size="dense" tone="current" />}
              >
                {jumpName}
              </Button>
            )}
            {/* The second, inline one-tap fix — the "Auto-string now". Optional by design:
                most findings have no such act, and inventing one promises a fix that isn't there. */}
            {finding.fix === undefined ? null : (
              <Pressable className="hg-finding-fix" onPress={finding.fix.onFix}>
                {finding.fix.label}
              </Pressable>
            )}
          </div>
        )}
      </div>
    </li>
  );
}
