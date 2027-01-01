'use client';
import { useSession } from '@raylinea/data/react';
import { SHELL, studioDoorWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { Button, EmptyState } from '@raylinea/ui';
import { useRouter } from 'next/navigation';

/** An address that no route serves, or that is not this person's to open. Who is inside gets a way on. */
export function NotFoundScreen() {
  const t = useTranslate();
  const router = useRouter();
  const inside = useSession().status === 'authenticated';
  return (
    <main className="grid min-h-dvh place-items-center">
      <EmptyState
        title={t(SHELL.notFound)}
        action={
          inside ? (
            <Button variant="primary" size="lg" onClick={() => router.push('/proposals')}>
              {studioDoorWords(t).toProposals}
            </Button>
          ) : undefined
        }
      />
    </main>
  );
}
