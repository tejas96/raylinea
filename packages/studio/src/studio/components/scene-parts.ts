/** The names of the parts of the 3D by which a camera of its own finds them. */
export const sceneParts = {
  /** All that is drawn at the site's true size. */
  site: 'site',
  roofs: 'roofs',
  panels: 'panels',
  panelRows: 'panel-rows',
} as const;

/** The meshes of a roof's top that wears the site's picture, and the film with the shade on it. */
export const roofDressed = { photo: 'roof-photo', photoShade: 'roof-photo-shade' } as const;

/** Walls, and a roof's top where there is no picture: matt plaster. */
export const plasterRoughness = 0.92;
