import type { ComponentKind, PanelTechnology } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { TECHNOLOGY } from './catalog-choice-words';

const KIND: Record<ComponentKind, { id: string }> = {
  panel: /*i18n*/ { id: 'Panel' },
  inverter: /*i18n*/ { id: 'Inverter' },
  battery: /*i18n*/ { id: 'Battery' },
  micro_inverter: /*i18n*/ { id: 'Micro-inverter' },
  optimiser: /*i18n*/ { id: 'Optimiser' },
};

export const catalogKind = (t: Translator['t'], kind: ComponentKind) => t(KIND[kind]);
export const catalogTechnology = (t: Translator['t'], technology: PanelTechnology) =>
  t(TECHNOLOGY[technology]);
