import type { EnergyPaperContent, EnergyPaperWrite, PaperHead } from '@raylinea/contracts';
import type { PrintedSun } from '@raylinea/domain';

/** The paper as it is kept: the device's figures, the year its version keeps, whose it is, and its shade. */
export function energyPaperContentOf(
  write: EnergyPaperWrite,
  head: PaperHead & Pick<EnergyPaperContent, 'brandColour'>,
  { issue, shade }: { issue: EnergyPaperContent['issue']; shade: PrintedSun | null },
): EnergyPaperContent {
  const { version: _version, site: _site, counted, withoutShade: _without, ...figures } = write;
  return {
    kind: 'energy',
    ...head,
    issue,
    ...figures,
    year: counted.energy,
    shade: shade && {
      facts: { ...shade.facts, from: [...shade.facts.from] },
      ...{ files: shade.files, googleMap: shade.googleMap },
    },
  };
}
