/**
 * The studio module's export surface (apps/api/CLAUDE.md §Local conventions): the module, and the
 * services that the separate studio's server answers by a deal: *open or make*, and a product's reads.
 */
export {
  type DesignStands,
  type DesignWhole,
  StudioForProductService,
} from './studio.for-product.service';
export { StudioModule } from './studio.module';
export { StudioService } from './studio.service';
export { movesWithThePin } from './studio.site-drawings.repository';
