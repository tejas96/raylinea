'use client';
import type { PanelTechnology } from '@raylinea/domain';
import { sliderWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { Chip, Slider, Switch, useFormat } from '@raylinea/ui';
import type { PickerFacts } from './StudioPanelUse';

/** The watts a panel sold today has: the slider's ends, and its step. */
const WATTS = { min: 300, max: 750, step: 5 } as const;
/** The technologies most panels have, the newest first; another joins them once a panel of it is read. */
const USUAL: readonly PanelTechnology[] = ['topcon', 'mono_perc', 'bifacial', 'hjt', 'poly'];

/**
 * The filter: the least watts, the technologies, and the marks a panel must carry.
 * A mark no panel of the catalog carries rests, with its reason.
 */
export function StudioPanelFilter({ picker, moves, words }: PickerFacts) {
  const t = useTranslate();
  const { filter } = picker.state;
  const technologies = [
    ...new Set<string>([...USUAL, ...picker.technologies, ...filter.technologies]),
  ];
  const format = useFormat();
  const toggled = (list: readonly string[], one: string) =>
    list.includes(one) ? list.filter((each) => each !== one) : [...list, one];
  return (
    <div className="hg-panel-filter">
      <Slider
        value={filter.wattMin ?? WATTS.min}
        min={WATTS.min}
        max={WATTS.max}
        step={WATTS.step}
        label={words.atLeast}
        // Every panel has at least the slider's first value, so that end asks for nothing.
        format={(watts) => (watts <= WATTS.min ? words.anyWatts : format.withUnit(watts, 'W'))}
        words={sliderWords(t)}
        onInput={(watts) => moves.filter({ wattMin: watts <= WATTS.min ? null : watts })}
      />
      <fieldset className="hg-panel-chips" aria-label={words.filter}>
        {technologies.map((technology) => (
          <Chip
            key={technology}
            density="pick"
            active={filter.technologies.includes(technology)}
            onClick={() => moves.filter({ technologies: toggled(filter.technologies, technology) })}
          >
            {words.technology(technology)}
          </Chip>
        ))}
      </fieldset>
      <div className="hg-panel-marks">
        {picker.marks.map(({ scheme, count, ownAlone }) => (
          <Switch
            key={scheme}
            checked={filter.marks.includes(scheme)}
            disabled={count === 0}
            label={words.markOnly(scheme)}
            {...(count === 0 ? { description: words.markNone(scheme, ownAlone) } : {})}
            onChange={() => moves.filter({ marks: toggled(filter.marks, scheme) })}
          />
        ))}
      </div>
    </div>
  );
}
