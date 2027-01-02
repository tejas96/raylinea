/**
 * @raylinea/domain — pure isomorphic domain logic. Zero workspace imports; never reads the environment.
 *
 * Imports allowed: the TypeScript stdlib, and zod in `market/`. Nothing else in the workspace — this is the BOTTOM
 * layer, so packages/contracts imports IT, never the reverse.
 * A business enum both layers need is defined here as a pure union and contracts builds its
 * `z.enum` from it; importing contracts from here would be a package cycle.
 * Never: NestJS · React · storage · fetch · env reads · packages/db ·
 * packages/ui · any app. Rules, catalogs and market config are INJECTED parameters,
 * never module-level globals.
 *
 * dependency-cruiser enforces this (domain-purity-no-layers, domain-purity-no-frameworks).
 */

export * from './account';
export * from './address';
export * from './channels';
export * from './company';
export * from './conditions';
export * from './countries';
export * from './customers';
export * from './energy';
export * from './events';
export * from './facts';
export * from './files';
export * from './format';
export * from './home';
export * from './identity';
export * from './leads';
export * from './market';
export * from './money';
export * from './next-step';
export * from './notices';
export * from './numbers';
export * from './payments';
export * from './privacy';
export * from './rights';
export * from './shell';
export * from './tasks';
export * from './tax';
export * from './terms';
export * from './way';
