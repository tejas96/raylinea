import type { LeadRulesChange, NewTerritory } from '@raylinea/contracts';
import type {
  ChoiceList,
  CustomerType,
  OwnFieldKind,
  StagePhase,
  StageTone,
} from '@raylinea/domain';
import { answerOf } from '../client/answer';
import type { ApiClient } from '../client/client';

export interface StageFields {
  readonly name: string;
  readonly tone?: StageTone;
  readonly usualDays?: number | null;
}
type Gone = { readonly id: string; readonly moveToId?: string };

/** How a company works with its leads. Every act answers with the whole of it. */
export function createLeadSetUpRepository({ leadSetUp, territory }: ApiClient) {
  return {
    read: (signal?: AbortSignal) => answerOf(leadSetUp.read({ fetchOptions: { signal } }), 200),
    rules: (signal?: AbortSignal) => answerOf(leadSetUp.rules({ fetchOptions: { signal } }), 200),
    changeRules: (body: LeadRulesChange) => answerOf(leadSetUp.changeRules({ body }), 200),
    addBoard: (body: { name: string; types: CustomerType[] }) =>
      answerOf(leadSetUp.addBoard({ body }), 200),
    changeBoard: ({
      id,
      ...body
    }: {
      id: string;
      name?: string;
      types?: CustomerType[];
      isRest?: true;
      version: number;
    }) => answerOf(leadSetUp.changeBoard({ params: { id }, body }), 200),
    removeBoard: ({ id, moveToId }: Gone) =>
      answerOf(leadSetUp.removeBoard({ params: { id }, body: { moveToId } }), 200),
    addStage: ({
      boardId: id,
      ...body
    }: StageFields & {
      boardId: string;
      phase: Extract<StagePhase, 'enquiry' | 'visit' | 'offer'>;
    }) => answerOf(leadSetUp.addStage({ params: { id }, body }), 200),
    orderStages: ({ boardId: id, ids }: { boardId: string; ids: string[] }) =>
      answerOf(leadSetUp.orderStages({ params: { id }, body: { ids } }), 200),
    changeStage: ({ id, ...body }: Partial<StageFields> & { id: string; version: number }) =>
      answerOf(leadSetUp.changeStage({ params: { id }, body }), 200),
    removeStage: ({ id, moveToId }: Gone) =>
      answerOf(leadSetUp.removeStage({ params: { id }, body: { moveToId } }), 200),
    addChoice: (body: { list: ChoiceList; name: string }) =>
      answerOf(leadSetUp.addChoice({ body }), 200),
    changeChoice: ({ id, ...body }: { id: string; name?: string; isOff?: boolean }) =>
      answerOf(leadSetUp.changeChoice({ params: { id }, body }), 200),
    addOwnField: (body: { name: string; kind: OwnFieldKind; options?: string[] }) =>
      answerOf(leadSetUp.addOwnField({ body }), 200),
    changeOwnField: ({
      id,
      ...body
    }: {
      id: string;
      name?: string;
      options?: string[];
      version: number;
    }) => answerOf(leadSetUp.changeOwnField({ params: { id }, body }), 200),
    orderOwnFields: (ids: string[]) => answerOf(leadSetUp.orderOwnFields({ body: { ids } }), 200),
    removeOwnField: (id: string) => answerOf(leadSetUp.removeOwnField({ params: { id } }), 200),
    bringOwnField: (id: string) => answerOf(leadSetUp.bringOwnField({ params: { id } }), 200),
    areas: (signal?: AbortSignal) => answerOf(territory.list({ fetchOptions: { signal } }), 200),
    addArea: (body: NewTerritory) => answerOf(territory.create({ body }), 200),
    changeArea: ({ id, ...body }: Partial<NewTerritory> & { id: string; version: number }) =>
      answerOf(territory.change({ params: { id }, body }), 200),
    removeArea: (id: string) => answerOf(territory.remove({ params: { id } }), 200),
  };
}
export type LeadSetUpRepository = ReturnType<typeof createLeadSetUpRepository>;
