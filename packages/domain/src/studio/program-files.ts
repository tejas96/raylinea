/**
 * What a design leaves as for another program: `sketchup` its 3D for one that builds with parts (DAE), `viewer` its 3D
 * for one that only shows it (GLB), `staad` its steel for STAAD.Pro (STD), `all` every file it has, with the CAD file of its
 * drawings, in one ZIP.
 */
export const PROGRAM_FILES = ['sketchup', 'viewer', 'staad', 'all'] as const;
export type ProgramFile = (typeof PROGRAM_FILES)[number];
