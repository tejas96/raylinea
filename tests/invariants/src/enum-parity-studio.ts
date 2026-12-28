import {
  designMountSchema,
  designPictureFileRoleSchema,
  designPictureKindSchema,
  designPictureRefusalSchema,
  designPictureStateSchema,
  designSignDecisionSchema,
  designSignKindSchema,
  designStatusSchema,
  numberEntrySchema,
  studioHelperSchema,
} from '@raylinea/contracts';

/**
 * The design studio's pg enums (migrations 0071, 0073, 0074 and 0083) → the contract schema each must match,
 * exactly.
 */
export const STUDIO_ENUMS: Record<string, { options: readonly string[]; contract: string }> = {
  design_mount: { options: designMountSchema.options, contract: 'designMountSchema' },
  design_status: { options: designStatusSchema.options, contract: 'designStatusSchema' },
  design_sign_kind: { options: designSignKindSchema.options, contract: 'designSignKindSchema' },
  design_sign_decision: {
    options: designSignDecisionSchema.options,
    contract: 'designSignDecisionSchema',
  },
  studio_helper: { options: studioHelperSchema.options, contract: 'studioHelperSchema' },
  number_entry: { options: numberEntrySchema.options, contract: 'numberEntrySchema' },
  design_picture_kind: {
    options: designPictureKindSchema.options,
    contract: 'designPictureKindSchema',
  },
  design_picture_state: {
    options: designPictureStateSchema.options,
    contract: 'designPictureStateSchema',
  },
  design_picture_refusal: {
    options: designPictureRefusalSchema.options,
    contract: 'designPictureRefusalSchema',
  },
  design_picture_file_role: {
    options: designPictureFileRoleSchema.options,
    contract: 'designPictureFileRoleSchema',
  },
};
