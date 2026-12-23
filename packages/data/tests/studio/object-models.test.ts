import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { OBJECT_KIND_FACTS, OBJECT_KINDS } from '@raylinea/domain';
import { describe, expect, it } from 'vitest';

/**
 * The models the studio draws (PR 1): each kind's model is served by the web app at 3
 * detail levels, with the size, shade and cost the export measured (`_common/web_export.py` in the
 * model library writes `manifest.json` beside the files), and each kind has its picture tile.
 */
const WEB = join(__dirname, '../../../../apps/web/public/studio/objects');
const manifest = JSON.parse(readFileSync(join(WEB, 'manifest.json'), 'utf8')) as Record<
  string,
  {
    size: { width: number; depth: number; height: number };
    materials: number;
    lods: { triangles: number }[];
    shade: { opacity: number }[];
  }
>;

describe('the models the studio draws', () => {
  it.each(OBJECT_KINDS.filter((kind) => OBJECT_KIND_FACTS[kind].model !== null))(
    '%s: its model is served at 3 detail levels, with the size, shade and cost the export measured',
    (kind) => {
      const facts = OBJECT_KIND_FACTS[kind];
      const model = facts.model as string;
      for (const level of [0, 1, 2])
        expect(existsSync(join(WEB, `${model}_lod${level}.glb`))).toBe(true);
      const made = manifest[model];
      expect(made).toBeDefined();
      expect(facts.size.width).toBeCloseTo(made?.size.width ?? 0, 2);
      expect(facts.size.depth).toBeCloseTo(made?.size.depth ?? 0, 2);
      expect(facts.size.height).toBeCloseTo(made?.size.height ?? 0, 2);
      expect(facts.cost?.parts).toBe(made?.materials);
      expect(facts.cost?.triangles).toEqual(made?.lods.map((lod) => lod.triangles));
      expect(facts.shade.map((box) => box.opacity)).toEqual(made?.shade.map((box) => box.opacity));
    },
  );

  it('each kind has its picture tile, but the two plain Other kinds, drawn by a glyph', () => {
    for (const kind of OBJECT_KINDS) {
      const tile = existsSync(join(WEB, 'thumbs', `${kind}.jpg`));
      expect([kind, tile]).toEqual([kind, !kind.startsWith('other_')]);
    }
  });
});
