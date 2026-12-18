import { spacing } from '../theme/tokens';

/** Height of the title row of the floating header, below the status bar. */
export const HEADER_HEIGHT = 52;
/** The floating tab bar capsule. */
export const TAB_BAR_HEIGHT = 62;
export const TAB_BAR_SIDE_MARGIN = spacing.md;
export const MINI_PLAYER_HEIGHT = 64;
export const MINI_PLAYER_MARGIN = spacing.sm;

/** Gap between the tab bar and the bottom edge of the phone. */
export const tabBarBottomOffset = (safeBottom: number) => Math.max(safeBottom, spacing.md);

/**
 * Tablet and computer layout (owner approved, 2026-12-18). Widths are the window's.
 * From TABLET_MIN_WIDTH grids get a third column and the floating bars stop stretching;
 * from WIDE_LAYOUT_MIN_WIDTH the tabs move into a rail on the left.
 */
export const TABLET_MIN_WIDTH = 600;
export const WIDE_LAYOUT_MIN_WIDTH = 900;
/** Screens never grow wider than this; wider windows centre them. */
export const CONTENT_MAX_WIDTH = 1200;
/** The bottom tab bar on a tablet in portrait: a capsule, not a full-width strip. */
export const TAB_BAR_MAX_WIDTH = 480;
export const MINI_PLAYER_MAX_WIDTH = 640;
/** The side rail that holds the tabs on wide screens. */
export const RAIL_WIDTH = 88;
/** Room the rail takes from the left edge: its margin, itself and a gap. */
export const RAIL_SPACE = RAIL_WIDTH + TAB_BAR_SIDE_MARGIN * 2;
