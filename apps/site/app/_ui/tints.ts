/** The names that `data-tint` takes. `tokens.css` gives each one its colour. */
export const tints = ['lead', 'visit', 'proposal', 'installation', 'utility', 'handover'] as const;
export type Tint = (typeof tints)[number];
