import { Text } from '@raylinea/ui';

/** A figure of the BOM; a dash where there is none, which a screen reader hears as a word. */
export function BomFigure({ said, none }: { said: string | null; none: string }) {
  if (said !== null && said !== '') return said;
  return (
    <>
      <span aria-hidden="true">–</span>
      <Text spokenOnly>{none}</Text>
    </>
  );
}

/** A grey bar where a figure is worked out: never 0, and never the figure of before. */
export const BomBone = () => <span className="hg-panel-bone" />;
