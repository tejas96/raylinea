'use client';
import { useNotificationCentre } from '@raylinea/data/react';
import {
  CARD,
  centreActToast,
  centreFilterWords,
  centreHeadWords,
  centreHorizonLine,
  centreListWords,
  NOTIFICATION_CENTRE,
  SHELL,
  showOlderLabel,
  toastHostWords,
} from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { theme } from '@raylinea/theme';
import {
  Button,
  DetailPanel,
  NotificationFilterBar,
  NotificationHead,
  NotificationList,
  ToastHost,
  useFormat,
  useToasts,
} from '@raylinea/ui';
import { useRouter } from 'next/navigation';
import { useRef } from 'react';

interface NotificationCentreProps {
  onClose: () => void;
  /** Opens the leads list from the empty centre; absent when this person has no leads list. */
  onGoToLeads?: () => void;
}

/**
 * The notification centre on the web: a panel under the header, beside the page,
 * never over it — no backdrop, no scroll lock (brief decision 1). It is mounted only while
 * open, so the list is read only when someone looks; the bell's count is read apart.
 */
export function NotificationCentre({ onClose, onGoToLeads }: NotificationCentreProps) {
  const t = useTranslate();
  const format = useFormat();
  const centre = useNotificationCentre(format.pack.timeZone);
  const toasts = useToasts();
  const router = useRouter();
  /* A closed toast hands the keyboard back to the notifications it spoke about. */
  const list = useRef<HTMLDivElement>(null);
  const say = (toast: ReturnType<typeof centreActToast>) => {
    if (toast !== null) toasts.push(toast);
  };

  return (
    <>
      <DetailPanel
        title={t(NOTIFICATION_CENTRE.title)}
        onClose={onClose}
        closeLabel={t(SHELL.close)}
        modal={false}
        density="expressive"
        width={theme.layout['form-max']}
        top="var(--hg-shell-centre-top)"
        read={centre.read}
        loadingLabel={t(CARD.loading)}
        errorTitle={t(NOTIFICATION_CENTRE.errorTitle)}
        errorMessage={t(NOTIFICATION_CENTRE.errorMessage)}
        retryLabel={t(NOTIFICATION_CENTRE.tryAgain)}
        emptyTitle={t(NOTIFICATION_CENTRE.emptyTitle)}
        emptyMessage={t(NOTIFICATION_CENTRE.emptyMessage)}
        emptyScene="settle"
        emptyAction={
          onGoToLeads === undefined ? null : (
            <Button variant="secondary" size="sm" onClick={onGoToLeads}>
              {t(NOTIFICATION_CENTRE.goToLeads)}
            </Button>
          )
        }
        meta={
          centre.showsFilters ? (
            <NotificationFilterBar
              {...centreFilterWords(t)}
              unreadOn={centre.unreadOn}
              onUnread={centre.setUnreadOn}
              openGroup={centre.openGroup}
              onGroup={centre.setOpenGroup}
            />
          ) : null
        }
      >
        <div ref={list} tabIndex={-1} className="hg-focus-target">
          <NotificationHead
            {...centreHeadWords(t, centre.head)}
            onMarkAll={async () => say(centreActToast(t, await centre.markAllRead()))}
            marking={centre.markingAll}
          />
          <NotificationList
            days={centreListWords(t, centre.view.days, format)}
            onOpen={async (item) => {
              if (!(await centre.markRead(item))) say(centreActToast(t, { kind: 'read-failed' }));
              // A notification points at its record: open it where it has a screen.
              const address = centre.addressOf(item);
              if (address === null) return;
              onClose();
              router.push(`/${address}`);
            }}
            olderLabel={centre.view.olderRemain ? showOlderLabel(t, centre.filtered) : undefined}
            onShowOlder={centre.showOlder}
            loadingOlder={centre.loadingOlder}
            olderFailed={centre.olderFailed ? t(NOTIFICATION_CENTRE.olderFailed) : undefined}
            horizon={centreHorizonLine(t)}
          />
        </div>
      </DetailPanel>
      <ToastHost
        toasts={toasts.toasts}
        onDismiss={toasts.dismiss}
        {...toastHostWords(t)}
        focusAfter={list}
        position="bottom-right"
      />
    </>
  );
}
