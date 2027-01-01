'use client';
import type { DesignDetail } from '@raylinea/contracts';
import { useMovedPlaceAsk } from '@raylinea/data/react';
import { movedPlaceWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { Banner, BannerAction, Button, type FocusAfter, Modal, SheetActions } from '@raylinea/ui';

/**
 * The product moved the site after a roof was drawn on it. The drawing stands where it was, so the
 * person is told as the design opens; Site details holds the two answers.
 */
export function MovedPlaceAsk({ detail, onSite }: { detail: DesignDetail; onSite: () => void }) {
  const words = movedPlaceWords(useTranslate());
  const { asking, later } = useMovedPlaceAsk(detail);
  return (
    <Modal
      open={asking}
      onClose={later}
      closeLabel={words.later}
      size="sm"
      density="functional"
      title={words.title}
      description={words.line}
      showClose={false}
      footer={
        <SheetActions>
          <Button size="lg" onClick={onSite}>
            {words.openSite}
          </Button>
          <Button variant="ghost" size="lg" onClick={later}>
            {words.later}
          </Button>
        </SheetActions>
      }
    />
  );
}

/** The two answers, over the form: the pin goes to the new place, or the site stays. */
export function MovedPlaceAnswer({
  saving,
  onUse,
  onKeep,
  focusAfter,
}: {
  saving: boolean;
  onUse: () => void;
  onKeep: () => void;
  focusAfter: FocusAfter;
}) {
  const words = movedPlaceWords(useTranslate());
  return (
    <Banner
      kind="review-needed"
      title={words.title}
      action={
        <>
          <BannerAction onClick={saving ? undefined : onUse} focusAfter={focusAfter}>
            {words.use}
          </BannerAction>
          <BannerAction onClick={saving ? undefined : onKeep} focusAfter={focusAfter}>
            {words.keep}
          </BannerAction>
        </>
      }
    >
      {words.line}
    </Banner>
  );
}
