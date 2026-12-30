import type { DrawingsPaperContent, SiteWeatherWire } from '@raylinea/contracts';
import {
  companyLetters,
  type DrawingPage,
  type DrawnSheet,
  type FormatPack,
  PAPER_LANGUAGE,
  type RoofFacts,
  type StudioDocument,
  weatherTold,
  wiringRulesOf,
} from '@raylinea/domain';
import {
  type DrawingAsk,
  designSizeOf,
  drawingAskOf,
  drawingPagesOf,
  drawingsFramed,
  type HouseCertified,
  housesOf,
  type SetAsk,
  stepsWorkedOf,
} from '@raylinea/domain/studio-kernel';
import { drawingFiguresOf, drawingHead, drawingWords, type Translator } from '@raylinea/i18n';
import type { DesignFacts } from '../studio.repository';

/** The papers' own language and the market's units: what the screens draw the sheets with too. */
const figuresOf = (formats: FormatPack) =>
  drawingFiguresOf(formats, PAPER_LANGUAGE, formats.measurementSystem);

/** A design as it is saved, with its site and its market. */
interface Drawn {
  readonly document: StudioDocument;
  readonly design: DesignFacts;
  readonly yearKwh: DrawingAsk['yearKwh'];
  readonly weather: SiteWeatherWire;
  readonly formats: FormatPack;
  readonly roofs: RoofFacts;
  readonly installer: string | null;
}

/** What the drawings of a design are made of: its steel and its cables worked out here, as its steps do on a device. */
function askOf({
  document,
  design: { design, customerName, site },
  yearKwh,
  weather,
  formats,
  roofs,
  installer,
}: Drawn): DrawingAsk {
  const worked = stepsWorkedOf({
    ...{ document, facts: roofs, latitude: site.pin?.latitude ?? 0 },
    ...{ steel: formats.steel, rules: wiringRulesOf(formats), supplyPhase: site.supplyPhase },
  });
  return drawingAskOf({
    ...{ ...worked, document, facts: roofs, formats, site, mount: design.mount },
    weather: {
      wind: weatherTold(weather, 'code_wind'),
      quake: weatherTold(weather, 'quake_zone'),
      heat: weatherTold(weather, 'heat'),
      sea: weatherTold(weather, 'sea_km'),
    },
    yearKwh,
    ...{ customer: customerName, designer: design.createdByName, installer },
  });
}

/** The sheets of a design as it is drawn. */
export const drawingsMadeOf = (
  t: Translator['t'],
  { set, ...drawn }: Drawn & { readonly set: SetAsk },
): readonly DrawingPage[] =>
  drawingPagesOf(askOf(drawn), drawingWords(t, figuresOf(drawn.formats)), set);

/** The buildings of a design, each with what its roof certificate says: no cable is in it. */
export function housesSaidOf(
  t: Translator['t'],
  { document: { wiring: _wiring, ...document }, ...design }: Omit<Drawn, 'yearKwh' | 'installer'>,
): readonly HouseCertified[] {
  const ask = askOf({ ...design, document, yearKwh: 'unread', installer: null });
  return housesOf(ask, drawingWords(t, figuresOf(design.formats)));
}

/** The size of the design in kW, as its own screens say it. */
export const drawnKwOf = ({ panels }: StudioDocument): number =>
  (panels && designSizeOf(panels)?.capacityKw) ?? 0;

/** The kept sheets with the frame that the paper says. */
export function drawingsShownOf(
  t: Translator['t'],
  formats: FormatPack,
  pages: readonly DrawingPage[],
  { company, project, site, kw, drawnBy, signs, wiringFaults, day, issue }: DrawingsPaperContent,
): readonly DrawnSheet[] {
  const figures = figuresOf(formats);
  const { name, address } = company;
  const about = {
    company: { name, address, letters: companyLetters(name) },
    ...{ customer: project, kwp: kw, site, madeBy: drawnBy, signs },
    wiringFaults: wiringFaults ?? null,
  };
  const head = drawingHead(t, figures, { day, version: issue.version }, about);
  return drawingsFramed(pages, head, drawingWords(t, figures));
}
