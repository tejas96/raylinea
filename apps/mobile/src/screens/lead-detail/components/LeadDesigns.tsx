import type { LeadDesignsSection } from '@raylinea/data/react';
import { leadDesignActFailure, leadDesignsWords } from '@raylinea/i18n';
import { type LeadDesignsPanel, leadDesignsPanelOf } from '@raylinea/ui';
import { useProposalFormats } from '../../shared/use-proposal-formats';

/**
 * The Designs section as `LeadSections` draws it on the phone: the lead's design
 * cards and their acts, in the reader's words and on the company's clock.
 */
export function useLeadDesignsPanel(section: LeadDesignsSection): LeadDesignsPanel {
  const { t, formats } = useProposalFormats();
  return leadDesignsPanelOf(
    section,
    leadDesignsWords(t, { ago: formats.ago, number: formats.number, readerId: section.readerId }),
    (failure) => leadDesignActFailure(t, failure),
  );
}
