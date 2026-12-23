import { theme } from '@raylinea/theme';
import { colors } from '@raylinea/ui';
import { StyleSheet } from 'react-native';
import { buttonBarHeight } from '../../appearance';

/**
 * Where the pill's frame ends, from the screen's foot. Above Android's three-button bar the bar
 * already parts the pill from the edge, so the pill keeps `sp-2` above it, not `--bottomnav-gap`.
 */
export const pillFrameBottom = (insetBottom: number) =>
  buttonBarHeight(insetBottom) > 0
    ? insetBottom - (theme.layout['bottomnav-gap'] - theme.spacing['sp-2'])
    : insetBottom;

/**
 * How far a screen under the pill must scroll past its last row so the pill never covers it:
 * `--bottomnav-h` is the pill and its gap, above the device's home-indicator inset.
 */
export const underPill = (insetBottom: number) =>
  theme.layout['bottomnav-h'] + pillFrameBottom(insetBottom);

/**
 * The switcher spans the page's column: a home title and its preset share one row, and the menu's
 * own default width wrapped "My Visits Today" onto three lines.
 */
export const switcherWidth = (windowWidth: number) =>
  windowWidth - 2 * theme.layout['screen-pad-mobile'];

export const styles = StyleSheet.create({
  // The page is the canvas; the status band and the bar paint it too, so nothing that
  // scrolls shows under the camera or the status bar.
  page: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  /* The region under the pinned top paints nothing, so the page's glow runs on behind the content
     instead of stopping at a hard edge where the scroll begins. */
  region: { flex: 1 },
  // Grows to the page, so Frame 8 centres in it (`D77`); the home's rows still start at the top.
  scroll: {
    flexGrow: 1,
    paddingHorizontal: theme.layout['screen-pad-mobile'],
    paddingTop: theme.spacing['sp-4'],
    gap: theme.spacing['sp-6'],
  },
  /* A list page with a held head: the head `sp-2` under the bar and the list `sp-4` under the head.
     Both are the head's own padding, not the page's, so they stay white around it while it is held
     and the search never meets the bar. */
  listRhythm: { paddingTop: 0, gap: 0 },
  functionalPad: { paddingHorizontal: theme.layout['screen-pad-mobile-fn'] },
  /* React Native moves a sticky child's style onto its own wrapper and gives the child `flex: 1`, so
     a `gap` here would space one child: the head's parts take theirs from `stickyHeadParts`. */
  stickyHead: {
    paddingTop: theme.spacing['sp-2'],
    paddingBottom: theme.spacing['sp-4'],
  },
  /* The page's colour behind the head once it is held (`ShellFrame`), so the list runs under it. */
  stickyHeadHeld: { backgroundColor: colors.canvas },
  stickyHeadParts: { gap: theme.layout['tile-gap'] },
  /* What scrolls away above the held head: `sp-2` under the bar, as the
     held head keeps (owner ruling D287 over the board's `sp-1`), and `sp-4` to what follows — the
     head's own `sp-2` makes up the rest when one is held, as in m-default; alone, as in m-error,
     the lead keeps all of it. A drill-down's large title shares the lead with the page's own
     lead (a switch), so the two stand `sp-4` apart. */
  lead: {
    paddingTop: theme.spacing['sp-2'],
    paddingBottom: theme.spacing['sp-4'],
    gap: theme.spacing['sp-4'],
  },
  leadOverHead: { paddingBottom: theme.spacing['sp-2'] },
  // Frame 10 has no bar and no pill: its block is centred in the whole page, and scrolls when
  // the largest text makes it taller than the screen.
  updateScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: theme.layout['screen-pad-mobile'],
    paddingVertical: theme.spacing['sp-6'],
  },
  // The frame the pill floats in: the screen down to the device's bottom inset, which the
  // screen reads; touches pass through it to the page.
  pillFrame: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
});
