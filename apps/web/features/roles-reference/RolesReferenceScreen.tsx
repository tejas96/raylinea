'use client';
import { useAssignRolesDraftHeld, useRolesReference } from '@raylinea/data/react';
import { OPENED_FROM_ASSIGN_ROLES, SETTINGS_SEGMENT } from '@raylinea/domain';
import { rolesReferenceWords } from '@raylinea/i18n';
import { useI18n } from '@raylinea/i18n/react';
import { RolesReference } from '@raylinea/ui';
import { notFound, useRouter } from 'next/navigation';
import { settingsRowPath } from '../settings';

/**
 * The Roles reference behind `More` on the web: the twelve roles, who holds each and
 * what each can do. Only a person whose presets open the row reaches it (`useRolesReference`'s
 * `allowed`); a link that names another page is not found. Opened from Assign Roles, its
 * way back returns there, where Team opens the editor again with the ticks it kept
 * (`useAssignRoles`' `resume`).
 */
export function RolesReferenceScreen({ from }: { from: string | null }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const reference = useRolesReference(locale);
  const held = useAssignRolesDraftHeld();
  if (!reference.allowed) notFound();
  const words = rolesReferenceWords(t, reference.holdings);
  /* Team is behind this page only while it keeps the ticks; a link or a reload has none: push it. */
  const backToAssign = () => {
    if (held) router.back();
    else router.push(settingsRowPath(SETTINGS_SEGMENT.team));
  };
  return (
    <div className="hg-shell-page">
      <RolesReference
        words={words}
        read={reference.read}
        title="page"
        back={
          from === OPENED_FROM_ASSIGN_ROLES
            ? { label: words.backToAssign, onPress: backToAssign }
            : null
        }
      />
    </div>
  );
}
