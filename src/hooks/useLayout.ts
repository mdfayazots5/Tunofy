import { useWindowDimensions } from 'react-native';
import { TABLET_MIN_WIDTH, WIDE_LAYOUT_MIN_WIDTH } from '../constants/layout';

export type LayoutSize = 'phone' | 'tablet' | 'wide';

/** Which layout a window of this width gets. Pure, so it can be tested on its own. */
export const layoutSizeFor = (width: number): LayoutSize =>
  width >= WIDE_LAYOUT_MIN_WIDTH ? 'wide' : width >= TABLET_MIN_WIDTH ? 'tablet' : 'phone';

/** Grid columns for tiles and cards (languages, countries, genres, browse tiles). */
export const gridColumnsFor = (size: LayoutSize): number =>
  size === 'wide' ? 4 : size === 'tablet' ? 3 : 2;

/**
 * The layout for the current window: phones keep the bottom tab bar and two-column grids,
 * tablets get three columns, wide windows (landscape tablets, computers) a side rail and
 * four columns. Follows the window as it is resized or the device turns.
 */
export function useLayout() {
  const { width } = useWindowDimensions();
  const size = layoutSizeFor(width);
  return {
    size,
    /** The tabs sit in a rail on the left instead of a bar at the bottom. */
    hasSideRail: size === 'wide',
    gridColumns: gridColumnsFor(size),
  };
}
