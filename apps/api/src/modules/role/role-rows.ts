import { uuidv7 } from '@raylinea/db/uuid';
import { ROLE_PRESETS, startHiddenPagesOf, startRightsOf } from '@raylinea/domain';

/** The ready roles as a company gets them on its first day. */
export function startRolesOf(companyId: string, now: Date) {
  return ROLE_PRESETS.map((preset) => ({
    id: uuidv7(),
    tenantId: companyId,
    preset,
    isReady: true,
    name: null,
    rights: [...startRightsOf(preset)],
    hiddenPages: [...startHiddenPagesOf(preset)],
    version: 1,
    createdAt: now,
    updatedAt: now,
    updatedBy: null,
  }));
}
