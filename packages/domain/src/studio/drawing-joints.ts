import { DRAWING_BODY, DRAWING_COLUMN } from './drawing-frame';
import { footArt } from './drawing-joints-foot';
import type { JointSeen } from './drawing-joints-kinds';
import { type JointsAsk, jointsColumn } from './drawing-joints-lists';
import { clampArt, holderArt, joinArt } from './drawing-joints-long';
import type { JointAsk } from './drawing-joints-room';
import { barsSaid, jointNamed, jointSays } from './drawing-joints-says';
import { jointsSeen } from './drawing-joints-seen';
import { braceArt, cleatArt, legTopArt } from './drawing-joints-top';
import { linesWithin, sizeWithin, wordsWide } from './drawing-letters';
import type { DrawingMark, DrawingSheet } from './drawing-marks';
import { marksOf, type Room, roundDrawn, roundedBox, wordsAmid, wordsDrawn } from './drawing-pen';
import type { ShopSeen } from './drawing-shop';
import { stackOf } from './drawing-tables';
import type { DrawingWords } from './drawing-words';

/** S-03, the connection details: each way that two parts of the steel meet, with its plate, its holes and its bolts. */

const BESIDE = 3;
const DEEP = 2;
const EACH = BESIDE * DEEP;
const APART = 4;
const EDGE = 5;
const BOX_W = (DRAWING_BODY.w - EDGE * 2 - APART * (BESIDE - 1)) / BESIDE;
const BOX_H = (DRAWING_BODY.h - EDGE - APART * (DEEP - 1)) / DEEP;
const IN = 4;
const HEAD_H = 21;
const BAR_H = 4.4;
const TEXT = 3.5;
const TEXT_H = 5;
/** What the words of a box take at the most; the picture has the rest. */
const WORDS_H = TEXT_H * 7 + 3.5;
const PICTURE: Pick<Room, 'w' | 'h'> = { w: BOX_W - IN * 2, h: BOX_H - HEAD_H - WORDS_H };
const BALL = 3.4;

/** The picture of a joint, in its room. */
function artOf(
  joint: JointSeen,
  given: Omit<JointAsk, 'joint'>,
  { joints }: Pick<ShopSeen, 'joints'>,
): readonly DrawingMark[] {
  switch (joint.of) {
    case 'foot':
      return footArt({ ...given, joint });
    case 'leg_top':
      return legTopArt({ ...given, joint });
    case 'cleat':
      return cleatArt({ ...given, joint });
    case 'splice':
    case 'sleeve':
      return joinArt({ ...given, joint }, joints);
    case 'brace':
      return braceArt({ ...given, joint });
    case 'holder':
      return holderArt({ ...given, joint });
    default:
      return clampArt({ ...given, joint });
  }
}

/** One joint in its box: its number and name, its bars, its picture and its lines. */
function boxDrawnOf(
  { joint, number }: { readonly joint: JointSeen; readonly number: number },
  { x, y }: Pick<Room, 'x' | 'y'>,
  { ask, shop }: JointsAsk,
  words: DrawingWords,
) {
  const said = words.steel.joints;
  const name = jointNamed(joint, said);
  const w = PICTURE.w;
  const nameX = x + IN + BALL * 2 + 3;
  const many = said.many(joint.many);
  const right = x + BOX_W - IN;
  const nameW = right - nameX - wordsWide(many, TEXT) - 3;
  const picture: Room = { x: x + IN, y: y + HEAD_H, ...PICTURE };
  const lines = jointSays(joint, said, ask.concrete).flatMap((line) => linesWithin(line, TEXT, w));
  const wordsY = y + HEAD_H + PICTURE.h + TEXT_H + 1;
  const given = { made: shop.made, words: said, room: picture };
  return [
    ...marksOf('panel', [
      roundedBox({ ink: 'thin', fill: 'paper', wide: 0.3 }, { x, y, w: BOX_W, h: BOX_H }, 2),
    ]),
    ...marksOf('steel', artOf(joint, given, shop)),
    ...marksOf('number', [
      roundDrawn(
        { ink: 'ink', fill: 'paper', wide: 0.4 },
        [x + IN + BALL, y + IN + BALL + 0.6],
        BALL,
      ),
      wordsAmid(`${number}`, [x + IN + BALL, y + IN + BALL + 0.6], 3.8, { bold: true }),
    ]),
    ...marksOf('note', [
      wordsDrawn(name, [nameX, y + IN + 5.6], sizeWithin(name, 4.8, nameW), { bold: true }),
      wordsDrawn(many, [right, y + IN + 5.6], TEXT, { from: 'end', bold: true }),
      ...barsSaid(joint, said).map((bar, i) =>
        wordsDrawn(bar, [nameX, y + IN + 10.6 + i * BAR_H], sizeWithin(bar, 3.3, right - nameX), {
          ink: 'soft',
        }),
      ),
      ...lines.map((line, i) => wordsDrawn(line, [x + IN, wordsY + i * TEXT_H], TEXT)),
      ...(joint.waits
        ? [
            wordsDrawn(said.waits, [x + IN, wordsY - TEXT_H], sizeWithin(said.waits, TEXT, w), {
              ...{ ink: 'warn', bold: true },
            }),
          ]
        : []),
    ]),
  ];
}

/** The connection details, six joints a sheet; none where the steel has no joint to show. */
export function jointsDrawing(asked: JointsAsk, words: DrawingWords): readonly DrawingSheet[] {
  const joints = jointsSeen(asked.shop);
  const pages = Array.from({ length: Math.ceil(joints.length / EACH) }, (_, i) => i * EACH);
  return pages.map((from, nth): DrawingSheet => {
    const column = nth > 0 ? [] : jointsColumn(joints, asked, words);
    return {
      ...{ code: 'S-03', views: [] },
      page: [
        ...joints.slice(from, from + EACH).flatMap((joint, i) =>
          boxDrawnOf(
            { joint, number: from + i + 1 },
            {
              x: DRAWING_BODY.x + EDGE + (i % BESIDE) * (BOX_W + APART),
              y: DRAWING_BODY.y + EDGE / 2 + Math.floor(i / BESIDE) * (BOX_H + APART),
            },
            asked,
            words,
          ),
        ),
        ...stackOf(column, DRAWING_COLUMN),
      ],
    };
  });
}
