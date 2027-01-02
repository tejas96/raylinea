'use client';
import type { LeadRules, LeadSetUp, LeadStage, Territories } from '@raylinea/contracts';
import { isBuiltIn, type Read, STAGE_MEANINGS, workdayFrom } from '@raylinea/domain';
import { companyReads } from '../cache/keys';
import { useCompanyRead } from './company-read';
import { useRepositories } from './context';
import { useCompanyDays } from './days';
import { useWrite } from './write';

/** Boards, stages, sources, reasons and own fields: what every screen of a lead is drawn with. */
export function useLeadSetUp(): Read<LeadSetUp> {
  const { leadSetUp } = useRepositories();
  return useCompanyRead(companyReads.leadSetUp(), leadSetUp.read);
}

/** Tomorrow, or the next day on which the company works. */
export function useNextWorkday(): string | null {
  const setUp = useLeadSetUp();
  const days = useCompanyDays();
  if (setUp.kind !== 'ready' || days === null) return null;
  return workdayFrom({ days: setUp.value.workDays }, days.after(1));
}

export function useLeadRules(): Read<LeadRules> {
  const { leadSetUp } = useRepositories();
  return useCompanyRead(companyReads.leadRules(), leadSetUp.rules);
}

export function useAreas({ enabled }: { readonly enabled?: boolean } = {}): Read<Territories> {
  const { leadSetUp } = useRepositories();
  return useCompanyRead(companyReads.areas(), leadSetUp.areas, { enabled });
}

export function useLeadSetUpActs() {
  const { leadSetUp } = useRepositories();
  return {
    changeRules: useWrite(leadSetUp.changeRules),
    addBoard: useWrite(leadSetUp.addBoard),
    changeBoard: useWrite(leadSetUp.changeBoard),
    removeBoard: useWrite(leadSetUp.removeBoard),
    addStage: useWrite(leadSetUp.addStage),
    orderStages: useWrite(leadSetUp.orderStages),
    changeStage: useWrite(leadSetUp.changeStage),
    removeStage: useWrite(leadSetUp.removeStage),
  };
}

export function useLeadListActs() {
  const { leadSetUp } = useRepositories();
  return {
    addChoice: useWrite(leadSetUp.addChoice),
    changeChoice: useWrite(leadSetUp.changeChoice, { key: ({ id }) => id }),
    addOwnField: useWrite(leadSetUp.addOwnField),
    changeOwnField: useWrite(leadSetUp.changeOwnField),
    orderOwnFields: useWrite(leadSetUp.orderOwnFields),
    removeOwnField: useWrite(leadSetUp.removeOwnField),
    bringOwnField: useWrite(leadSetUp.bringOwnField),
  };
}

export function useAreaActs() {
  const { leadSetUp } = useRepositories();
  return {
    add: useWrite(leadSetUp.addArea),
    change: useWrite(leadSetUp.changeArea),
    remove: useWrite(leadSetUp.removeArea),
  };
}

/** Whether a company can take this stage away: not the ends, nor one that leads reach by themselves. */
export const mayStageGo = ({ meaning }: Pick<LeadStage, 'meaning'>): boolean =>
  !isBuiltIn({ meaning: STAGE_MEANINGS.find((each) => each === meaning) ?? null });
