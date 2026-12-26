import { example } from '../../_brand/example';

/**
 * A part of the BOM of the example house. The papers of Raylinea are in English in every language, so
 * its words stand here and not in the messages.
 */
export const sampleBom = {
  item: 'Item',
  quantity: 'Quantity',
  missing: 'Not counted',
  missingLine: 'Crane, scaffolding and permits. Add them by hand.',
  groups: [
    {
      name: 'Solar panels',
      lines: [{ item: '585 W panel, black frame', quantity: `${example.panels} nos` }],
    },
    {
      name: 'Inverters and battery',
      lines: [
        { item: 'Hybrid inverter, 15 kW', quantity: '1 nos' },
        { item: `Battery, ${example.batteryKwh} kWh`, quantity: '1 nos' },
      ],
    },
    {
      name: 'Mounting structure (MMS)',
      lines: [
        { item: 'Aluminium rail, 40 x 40 mm', quantity: '62 m' },
        { item: 'Seam clamp', quantity: '56 nos' },
        { item: 'Mid clamp', quantity: '48 nos' },
        { item: 'End clamp', quantity: '8 nos' },
      ],
    },
    {
      name: 'DC side',
      lines: [
        { item: 'DC cable, 6 mm², red and black', quantity: '96 m' },
        { item: 'MC4 connector', quantity: '4 pairs' },
        { item: 'DCDB, 2 strings', quantity: '1 nos' },
      ],
    },
    {
      name: 'AC side',
      lines: [
        { item: 'AC cable, 5 x 6 mm²', quantity: '18 m' },
        { item: 'ACDB, 32 A', quantity: '1 nos' },
      ],
    },
    {
      name: 'Protection and safety',
      lines: [
        { item: 'Earthing kit', quantity: '3 nos' },
        { item: 'Earthing strip, 25 x 3 mm', quantity: '22 m' },
        { item: 'Lightning arrestor (LA)', quantity: '1 nos' },
        { item: 'Warning labels', quantity: '1 set' },
      ],
    },
  ],
} as const;
