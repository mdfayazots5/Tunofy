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
