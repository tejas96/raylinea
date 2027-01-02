'use client';
import type { LeadBoard, LeadStage } from '@raylinea/contracts';
import { readAs, useCompanyPack, useLeadSetUp } from '@raylinea/data/react';
import {
  boardText,
  channelText,
  customerTypeText,
  financingText,
  lostReasonText,
  paperText,
  roofTypeText,
  sourceText,
  stageText,
  talkResultText,
} from '@raylinea/i18n';
import { useMemo } from 'react';
import { useReader } from './words';

const NO_BOARDS: readonly LeadBoard[] = [];

/**
 * **What the things of a sale are called here**: by the company's own name for a stage, a source or a
 * reason, or else by our word in the reader's language. The boards come along, as every stage has one.
 */
export function useDealNames() {
  const { t, marketWords } = useReader();
  const read = useCompanyPack();
  const setUp = readAs(useLeadSetUp(), (value) => value);
  const pack = read.kind === 'ready' ? read.value : null;
  const known = setUp.kind === 'ready' ? setUp.value : null;
  return useMemo(() => {
    const reader = { t, marketWords, pack };
    const nameIn = (list: string, key: string) =>
      known?.choices.find((each) => each.list === list && each.key === key)?.name ?? null;
    const boards = known?.boards ?? NO_BOARDS;
    const stages = new Map(
      boards.flatMap((board) => board.stages.map((stage) => [stage.id, { board, stage }] as const)),
    );
    return {
      /** `false` until the boards have come: a stage has no name before that. */
      isReady: known !== null,
      pack,
      boards,
      choices: known?.choices ?? [],
      ownFields: known?.ownFields ?? [],
      stageById: (id: string): LeadStage | null => stages.get(id)?.stage ?? null,
      boardById: (id: string): LeadBoard | null => boards.find((each) => each.id === id) ?? null,
      stage: (stage: Pick<LeadStage, 'name' | 'meaning'>) => stageText(reader, stage),
      stageName: (id: string) => {
        const found = stages.get(id)?.stage;
        return found === undefined ? '' : stageText(reader, found);
      },
      /** With its board where two boards have a stage of the same name. */
      stageOf: (id: string, { withBoard }: { readonly withBoard: boolean }) => {
        const found = stages.get(id);
        if (found === undefined) return '';
        const name = stageText(reader, found.stage);
        return withBoard && boards.length > 1 ? `${name}, ${boardText(reader, found.board)}` : name;
      },
      /** In the order in which a lead goes through them. */
      stageOrder: <Value extends { readonly value: string }>(values: readonly Value[]) => {
        const order = [...stages.keys()];
        return [...values].sort(
          (one, other) => order.indexOf(one.value) - order.indexOf(other.value),
        );
      },
      board: (board: Pick<LeadBoard, 'name' | 'key'>) => boardText(reader, board),
      source: (key: string) => sourceText(reader, { key, name: nameIn('source', key) }),
      lostReason: (key: string) => lostReasonText(reader, { key, name: nameIn('lostReason', key) }),
      type: (type: string) => customerTypeText(reader, type),
      roof: (type: string) => roofTypeText(reader, type),
      pays: (id: string) => financingText(reader, id),
      paper: (type: string) => paperText(reader, type),
      channel: (channel: string) => channelText(reader, channel),
      result: (result: string) => talkResultText(reader, result),
    };
  }, [t, marketWords, pack, known]);
}

export type DealNames = ReturnType<typeof useDealNames>;
