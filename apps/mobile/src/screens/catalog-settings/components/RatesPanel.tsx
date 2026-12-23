import { useCatalogRates } from '@raylinea/data/react';
import {
  catalogRatesWords,
  catalogVersionWords,
  PRICE_BOOK,
  priceBookProblemOf,
  priceBookStripWords,
  versionRatesOf,
  versionRowWords,
} from '@raylinea/i18n';
import { useI18n } from '@raylinea/i18n/react';
import {
  CatalogRates,
  CatalogVersion,
  EditorSurface,
  useCatalogFormats,
  type useToasts,
} from '@raylinea/ui';
import { RateSheet } from './RateSheet';
import { SheetFoot } from './SheetFoot';
import { VersionsSheet } from './VersionsSheet';

/**
 * The Rates panel on the phone (s-versions, s-version-new): the version in
 * force grouped by how each rate is charged, the versions in a sheet, and a new version written
 * whole in a full sheet. What it draws is `useCatalogRates`'s, the web's too.
 */
export function RatesPanel({
  administers,
  toasts,
}: {
  administers: boolean;
  toasts: ReturnType<typeof useToasts>;
}) {
  const { t } = useI18n();
  const formats = useCatalogFormats();
  const rates = useCatalogRates(administers, (number) =>
    toasts.push({ tone: 'success', title: t(PRICE_BOOK.saved, { number }) }),
  );
  const { draft, next, inForce } = rates;
  const head = inForce?.version ?? null;

  return (
    <>
      <CatalogRates
        words={catalogRatesWords(t)}
        read={rates.book}
        strip={{
          ...priceBookStripWords(
            t,
            head && inForce
              ? {
                  number: head.number,
                  margin: formats.margin(inForce.defaultMarginPct),
                  since: formats.date(head.publishedAt),
                }
              : null,
            administers,
          ),
          onLink: rates.versions.show,
          onAction: rates.start,
        }}
        rates={versionRatesOf(inForce?.rates ?? [])}
        unread={inForce?.unread.length ?? 0}
        onAddFirst={rates.addFirst}
      />
      <VersionsSheet browse={rates.versions} />
      <EditorSurface
        open={draft.open}
        onClose={draft.close}
        closeLabel={t(PRICE_BOOK.close)}
        showClose
        size="full"
        title={t(PRICE_BOOK.versionTitle, { number: next })}
        subtitle={
          draft.from === null
            ? t(PRICE_BOOK.startsFresh)
            : t(PRICE_BOOK.startsFrom, { number: draft.from })
        }
        footer={
          <SheetFoot
            line={
              draft.from === null
                ? t(PRICE_BOOK.firstInForce)
                : t(PRICE_BOOK.inForceAtOnce, { next, current: draft.from })
            }
            cancel={t(PRICE_BOOK.cancel)}
            onCancel={draft.close}
            act={t(PRICE_BOOK.saveAs, { number: next })}
            onAct={() => void rates.publish()}
            busy={draft.publishing.pending}
            off={draft.incomplete}
          />
        }
      >
        <CatalogVersion
          mode="edit"
          words={catalogVersionWords(t)}
          margin={draft.margin}
          onMargin={draft.setMargin}
          note={draft.note}
          onNote={draft.setNote}
          rows={draft.rows.map((rate) => ({
            ...versionRowWords(t, rate, formats.money),
            key: rate.key,
            basis: rate.basis,
            amount: rate.amount,
            onOpen: () => draft.edit(rate.key),
            onAmount: (amount: string) => draft.setAmount(rate.key, amount),
          }))}
          onAddRate={draft.addRate}
          noteHint={draft.noteMissing ? t(PRICE_BOOK.noteNeeded) : null}
          problem={draft.problem === null ? null : priceBookProblemOf(t, draft.problem)}
          unread={draft.unread}
        />
      </EditorSurface>
      <RateSheet draft={draft} />
    </>
  );
}
