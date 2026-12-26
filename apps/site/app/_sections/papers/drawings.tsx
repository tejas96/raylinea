import { example, exampleYear } from '../../_brand/example';
import { rupees } from '../../_brand/plans';
import { noon, pictureAt } from '../../_film/films';
import { tints } from '../../_ui/tints';
import styles from './drawings.module.css';
import { sampleBom } from './sample-bom';

const column = Array.from({ length: 13 }, (_, index) => index);
const pitch = { x: 15, y: 34 };
const first = { x: 27, y: 74 };

/** Where the groups of the BOM sheet stand. Each shows its first two lines. */
const bomTop = 62;
const bomStep = 47;
const linesInGroup = 2;
const row = { first: 25, step: 11 };
/** The posts of the leg plan, seen from above. */
const posts = [{ x: 46 }, { x: 124 }, { x: 202 }] as const;
/** The rows of the table on the string drawing. */
const columns = { first: 28, step: 70 };
const stringRows = [
  { y: 264, words: ['String', 'Panels', 'Cable'] },
  { y: 286, words: ['1', '13', '6 mm²'] },
  { y: 308, words: ['2', '13', '6 mm²'] },
] as const;
/** How far the shade of the chimney goes into a row of panels. */
const shaded = { dark: 2, half: 4 };
/** The energy of each month as a bar. It stands on the line at `ground`. */
const ground = 304;
const bar = { first: 24, step: 17, half: 6, tallest: 96 };
const months = example.months.map(({ letter, share }, index) => ({
  x: bar.first + index * bar.step,
  height: Math.round(share * bar.tallest),
  letter,
}));

/** Panels of a roof in two rows. Each row is one string. */
function Panels({ tone }: { tone: (index: number, row: number) => string }) {
  return [0, 1].map((row) =>
    column.map((index) => (
      <rect
        key={`${row}-${index}`}
        x={first.x + index * pitch.x}
        y={first.y + row * pitch.y}
        width="13.5"
        height="32"
        rx="1"
        data-fill={tone(index, row)}
      />
    )),
  );
}

function Title({ children }: { children: string }) {
  return (
    <text x="22" y="38" className={styles.title}>
      {children}
    </text>
  );
}

const size = `${example.panels} panels, ${example.kw} kW`;

/**
 * Every sheet is an A4 page of 250 by 354 about the example house. Only the leg plan shows another
 * frame, because the panels of the house lie flat on its roof. The words are English, as on the BOM.
 */
export const drawings = {
  proposal: (
    <>
      {/* biome-ignore lint/performance/noImgElement: the site is plain files, so nothing resizes a picture. */}
      <img className={styles.cover} src={pictureAt('sun', 'tall', noon)} alt="" loading="lazy" />
      <svg viewBox="0 0 250 354" aria-hidden="true" className={styles.page}>
        <text x="22" y="236" className={styles.big}>
          Your solar plan
        </text>
        <text x="22" y="252" className={styles.quiet}>
          {`Lake House, ${size}`}
        </text>
        {[
          { x: 22, wide: 58, fill: 'red', name: 'Bill today', value: rupees(example.billToday) },
          { x: 86, wide: 58, fill: 'green', name: 'With solar', value: rupees(example.billAfter) },
          { x: 150, wide: 78, fill: 'light', name: 'Price', value: rupees(example.price) },
        ].map(({ x, wide, fill, name, value }) => (
          <g key={name} transform={`translate(${x} 272)`}>
            <rect width={wide} height="46" rx="8" data-fill={fill} />
            <text x="8" y="18">
              {name}
            </text>
            <text x="8" y="35" className={styles.number}>
              {value}
            </text>
          </g>
        ))}
      </svg>
    </>
  ),
  bom: (
    <svg viewBox="0 0 250 354" aria-hidden="true" className={styles.page}>
      <Title>BOM</Title>
      <text x="228" y="38" textAnchor="end" className={styles.quiet}>
        {`Lake House, ${size}`}
      </text>
      {sampleBom.groups.map(({ name, lines }, group) => (
        <g key={name} transform={`translate(22 ${bomTop + group * bomStep})`}>
          <rect width="9" height="9" rx="2.5" data-tint={tints[group % tints.length]} />
          <text x="15" y="8" className={styles.strong}>
            {name}
          </text>
          <path d="M0 14H206" className={styles.rule} />
          {lines.slice(0, linesInGroup).map(({ item, quantity }, line) => (
            <g key={item} transform={`translate(0 ${row.first + line * row.step})`}>
              <text>{item}</text>
              <text x="206" textAnchor="end">
                {quantity}
              </text>
            </g>
          ))}
        </g>
      ))}
    </svg>
  ),
  structure: (
    <svg viewBox="0 0 250 354" aria-hidden="true" className={`${styles.page} ${styles.draw}`}>
      <Title>Leg plan</Title>
      <text x="228" y="38" textAnchor="end" className={styles.quiet}>
        Sample frame, 3 pairs of legs
      </text>
      <text x="22" y="64" className={styles.strong}>
        From above
      </text>
      <path d="M46 78h156v56H46zM46 106h156M124 78v56" className={styles.rule} />
      {posts.map(({ x }) => (
        <g key={x}>
          <circle cx={x} cy="78" r="4" data-tint="installation" />
          <circle cx={x} cy="134" r="4" data-tint="installation" />
        </g>
      ))}
      <path d="M46 150H202M46 145v10M124 145v10M202 145v10" className={styles.size} />
      <text x="85" y="163" textAnchor="middle">
        3.0 m
      </text>
      <text x="163" y="163" textAnchor="middle">
        3.0 m
      </text>
      <text x="22" y="190" className={styles.strong}>
        From the side
      </text>
      <path d="M44 268 214 196" className={styles.thick} />
      <path d="M74 256V300M184 209V300M184 252 140 228" className={styles.steel} />
      <path d="M26 300H232" className={styles.rule} />
      <path d="M64 300h20v14H64zM174 300h20v14h-20z" className={styles.block} />
      <path d="M74 326H184M74 321v10M184 321v10" className={styles.size} />
      <text x="129" y="340" textAnchor="middle">
        2.4 m
      </text>
    </svg>
  ),
  sld: (
    <svg viewBox="0 0 250 354" aria-hidden="true" className={`${styles.page} ${styles.draw}`}>
      <Title>SLD</Title>
      <path d="M78 104V136H125M172 104V136H125M125 136V300" className={styles.wire} />
      <path d="M58 66h40v38H58zM152 66h40v38h-40z" className={styles.thing} />
      <path d="m58 66 20 16 20-16M152 66l20 16 20-16" className={styles.size} />
      <path d="M101 152h48v30h-48z" className={styles.thing} />
      <path d="M96 202h58v40H96zM96 242 154 202" className={styles.thing} />
      <path d="M101 262h48v26h-48z" className={styles.thing} />
      <circle cx="125" cy="316" r="16" className={styles.thing} />
      <path d="M96 234H52V250" className={styles.wire} />
      <path d="M30 250h44v24H30zM38 262h8M42 258v8M58 262h8" className={styles.thing} />
      <text x="52" y="286" textAnchor="middle">
        {`Battery, ${example.batteryKwh} kWh`}
      </text>
      <path d="M125 175H72v24M64 199h16M67 204h10M70 209h4" className={styles.earth} />
      <text x="78" y="60" textAnchor="middle">
        13 panels
      </text>
      <text x="172" y="60" textAnchor="middle">
        13 panels
      </text>
      <text x="160" y="170">
        DCDB, 2 strings
      </text>
      <text x="162" y="225">
        Inverter, 15 kW
      </text>
      <text x="160" y="278">
        ACDB, 32 A
      </text>
      <text x="148" y="319">
        Meter
      </text>
      <text x="72" y="222" textAnchor="middle">
        Earth
      </text>
    </svg>
  ),
  layout: (
    <svg viewBox="0 0 250 354" aria-hidden="true" className={`${styles.page} ${styles.draw}`}>
      <Title>Array layout</Title>
      <path d="M18 64H232V150H18z" className={styles.block} />
      <Panels tone={(_, row) => (row === 0 ? 'one' : 'two')} />
      <path d="M18 166H232M18 160v12M232 160v12" className={styles.size} />
      <text x="125" y="180" textAnchor="middle">
        15.0 m
      </text>
      <path d="M18 288 125 206 232 288" className={styles.thick} />
      <path d="M34 288V322H216V288" className={styles.steel} />
      <path d="M134 208 214 270" className={styles.sunny} />
      <text x="22" y="342">
        {size}
      </text>
    </svg>
  ),
  shade: (
    <svg viewBox="0 0 250 354" aria-hidden="true" className={styles.page}>
      <Title>Energy and shade report</Title>
      <Panels
        tone={(index, row) =>
          index < shaded.dark + row ? 'cold' : index < shaded.half ? 'mild' : 'hot'
        }
      />
      <text x="22" y="164">
        Power in a year
      </text>
      <text x="22" y="180" className={styles.number}>
        {exampleYear}
      </text>
      <path d="M22 304H228" className={styles.rule} />
      {months.map(({ x, height, letter }) => (
        <g key={x}>
          <rect x={x} y={ground - height} width="12" height={height} rx="3" data-fill="sun" />
          <text x={x + bar.half} y="316" textAnchor="middle">
            {letter}
          </text>
        </g>
      ))}
    </svg>
  ),
  strings: (
    <svg viewBox="0 0 250 354" aria-hidden="true" className={`${styles.page} ${styles.draw}`}>
      <Title>DC string drawing</Title>
      <Panels tone={() => 'plain'} />
      <path d="M34 90h180M34 124h180M34 90V196H96M34 124V206H96" className={styles.wire} />
      <path d="M96 184h48v34H96z" className={styles.thing} />
      <path d="M144 201h30M174 184h42v34h-42z" className={styles.thing} />
      <text x="120" y="204" textAnchor="middle">
        DCDB
      </text>
      <text x="195" y="204" textAnchor="middle">
        Inverter
      </text>
      <path
        d="M22 250H228M22 272H228M22 294H228M22 316H228M92 250V316M160 250V316"
        className={styles.rule}
      />
      {stringRows.map(({ y, words }) =>
        words.map((word, column) => (
          <text key={word} x={columns.first + column * columns.step} y={y}>
            {word}
          </text>
        )),
      )}
    </svg>
  ),
};
