import type { CatalogSpec, SpecPath } from './spec-shapes';

/**
 * A gate between two fields, filed on the one that must be the larger: it `exceeds` the other, or
 * is `atLeast` it, where an equal value passes.
 */
interface FieldOrder {
  readonly field: SpecPath;
  readonly rule: 'exceeds' | 'atLeast';
  readonly than: SpecPath;
  readonly holds: boolean;
}

/** A gate over two facts that may both be left out: it holds until both are told. */
const order = (
  [field, larger]: readonly [SpecPath, number | undefined],
  rule: FieldOrder['rule'],
  [than, smaller]: readonly [SpecPath, number | undefined],
): FieldOrder => ({
  field,
  rule,
  than,
  holds:
    larger === undefined ||
    smaller === undefined ||
    (rule === 'exceeds' ? larger > smaller : larger >= smaller),
});

export function fieldOrders(spec: CatalogSpec): readonly FieldOrder[] {
  switch (spec.kind) {
    case 'panel':
      return [
        order(['lengthMm', spec.lengthMm], 'exceeds', ['widthMm', spec.widthMm]),
        order(['vocV', spec.vocV], 'exceeds', ['vmpV', spec.vmpV]),
        order(['iscA', spec.iscA], 'exceeds', ['impA', spec.impA]),
      ];
    case 'inverter': {
      const { mppt, smallInputs, battery } = spec;
      return [
        order(['mppt.maxV', mppt.maxV], 'exceeds', ['mppt.minV', mppt.minV]),
        order(['maxDcV', spec.maxDcV], 'atLeast', ['mppt.maxV', mppt.maxV]),
        order(['fullPowerMaxV', spec.fullPowerMaxV], 'exceeds', [
          'fullPowerMinV',
          spec.fullPowerMinV,
        ]),
        // With none of them big, they are the `mppt` themselves.
        order(['mppt.count', mppt.count], 'exceeds', ['smallInputs.count', smallInputs?.count]),
        order(['battery.maxV', battery?.maxV], 'exceeds', ['battery.minV', battery?.minV]),
      ];
    }
    case 'battery':
      return [order(['maxV', spec.maxV], 'exceeds', ['minV', spec.minV])];
    case 'micro_inverter':
      return [
        order(['maxV', spec.maxV], 'exceeds', ['minV', spec.minV]),
        order(['maxPanelW', spec.maxPanelW], 'atLeast', ['minPanelW', spec.minPanelW]),
      ];
    case 'optimiser':
      return [
        order(['maxV', spec.maxV], 'exceeds', ['minV', spec.minV]),
        order(['maxInString', spec.maxInString], 'atLeast', ['minInString', spec.minInString]),
      ];
  }
}
