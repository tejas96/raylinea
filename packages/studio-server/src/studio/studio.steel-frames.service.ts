import {
  ConflictException,
  ForbiddenException,
  HttpStatus,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  type AddSteelFrame,
  type CreateHeaders,
  ownSteelFrameSchema,
  type Paginated,
  type PaginationQuery,
  type SaveSteelFrame,
  STEEL_FRAME_SIGNED,
  type SteelFrameRow,
  steelFramesContract,
} from '@raylinea/contracts';
import { mayFully, type Rights } from '@raylinea/domain';
import type { Act } from '@raylinea/server/auth/session-context';
import { CreationReplies, creationKeyOf } from '@raylinea/server/creation-key';
import { ContractException } from '@raylinea/server/errors/contract-exception';
import {
  type SteelFrameChange,
  type SteelFrameRefused,
  type StoredSteelFrame,
  StudioSteelFramesRepository,
} from './studio.steel-frames.repository';

/** Signing a frame, and archiving a signed one, are the approver's. */
const mayApprove = (rights: Rights) => mayFully(rights, 'studio.approve_designs');

/**
 * A company's own steel frames: kept once, for any of its designs to take. Every
 * member who draws designs reads and writes them. Who signed a frame, their number and the day are
 * typed by a member who may approve designs; the others keep the frame with no signer. A signed
 * frame's steel never changes — a change makes a new frame — its limits change only with a new
 * signature, and archiving one is the approver's.
 */
@Injectable()
export class StudioSteelFramesService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioSteelFramesRepository) private readonly frames: StudioSteelFramesRepository,
    @Inject(CreationReplies) private readonly replies: CreationReplies,
  ) {}

  async list(tenantId: string, page: PaginationQuery): Promise<Paginated<SteelFrameRow>> {
    const { rows, totalCount } = await this.frames.list(tenantId, {
      limit: page.limit,
      offset: (page.page - 1) * page.limit,
    });
    return { items: rows.map(rowWire), totalCount };
  }

  async add(
    tenantId: string,
    rights: Rights,
    body: AddSteelFrame,
    headers: CreateHeaders,
    act: Act,
  ): Promise<SteelFrameRow> {
    if (body.signed !== undefined && !mayApprove(rights)) throw approvalNeeded();
    const route = steelFramesContract.add;
    const key = creationKeyOf(headers, act.actorUserId, route, body);
    const outcome = await this.frames.add(
      tenantId,
      { name: body.name, frame: body.frame, signed: body.signed ?? null },
      key,
      act,
    );
    return rowWire(this.replies.rowOf(outcome, route, tenantId));
  }

  async save(
    tenantId: string,
    rights: Rights,
    frameId: string,
    version: number,
    body: SaveSteelFrame,
    act: Act,
  ): Promise<SteelFrameRow> {
    if (body.signed !== undefined && !mayApprove(rights)) throw approvalNeeded();
    const outcome = await this.frames.save(
      tenantId,
      frameId,
      version,
      (stored) => changed(stored, body),
      act,
    );
    if (outcome.outcome === 'saved') return rowWire(outcome.frame);
    throw refused(outcome);
  }

  async archive(tenantId: string, rights: Rights, frameId: string, act: Act): Promise<void> {
    const approver = mayApprove(rights);
    const outcome = await this.frames.archive(
      tenantId,
      frameId,
      (stored) => approver || stored.signedBy === null,
      act,
    );
    if (outcome.outcome !== 'archived') throw refused(outcome);
  }
}

/**
 * The columns a change sets on the frame as it stands. The limits its signer named go into the
 * frame's own `limits`, once; on a signed frame only beside a new signature, so a signature never
 * stands beside limits its signer did not sign.
 */
function changed(
  stored: StoredSteelFrame,
  body: SaveSteelFrame,
): SteelFrameChange | SteelFrameRefused {
  const signed = stored.signedBy !== null;
  if (signed && body.frame !== undefined) return { outcome: 'signed' };
  if (signed && body.limits !== undefined && body.signed === undefined) {
    return { outcome: 'signed-limits' };
  }
  const frame = body.frame ?? stored.frame;
  return {
    name: body.name ?? stored.name,
    frame: body.limits === undefined ? frame : { ...frame, limits: body.limits },
    ...(body.signed === undefined ? {} : { signed: body.signed }),
  };
}

function rowWire(row: StoredSteelFrame): SteelFrameRow {
  const { signedBy, signedNumber, signedOn } = row;
  return {
    id: row.id,
    version: row.version,
    name: row.name,
    frame: ownSteelFrameSchema.parse(row.frame),
    signed:
      signedBy === null || signedNumber === null || signedOn === null
        ? null
        : { by: signedBy, number: signedNumber, on: signedOn },
  };
}

function approvalNeeded(): ForbiddenException {
  return new ForbiddenException(
    'Only a member who may approve designs signs a frame or archives a signed one.',
  );
}

function refused({ outcome }: SteelFrameRefused): Error {
  switch (outcome) {
    case 'not-found':
      return new NotFoundException('No such frame.');
    case 'stale':
      return new ConflictException('The frame changed since it was read. Read it again.');
    case 'needs-approval':
      return approvalNeeded();
    case 'signed':
      return new ContractException(
        STEEL_FRAME_SIGNED,
        'A signed frame’s steel never changes: keep the change as a new frame.',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    case 'signed-limits':
      return new ContractException(
        STEEL_FRAME_SIGNED,
        'A signed frame’s limits change only with a new signature: send who signed them with them.',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
  }
}
