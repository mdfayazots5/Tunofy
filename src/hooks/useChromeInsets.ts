import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spacing } from '../theme/tokens';
import { usePlayerStore } from '../store/usePlayerStore';
import { useLayout } from './useLayout';
import { useTheme } from '../theme/ThemeProvider';
import {
  HEADER_HEIGHT,
  MINI_PLAYER_HEIGHT,
  MINI_PLAYER_MARGIN,
  TAB_BAR_HEIGHT,
  tabBarBottomOffset,
} from '../constants/layout';

/**
 * How much room the floating glass takes at the top and bottom of a screen inside the tabs.
 * Content scrolls behind the header, tab bar and mini player, so scroll views add these as
 * padding to keep their first and last items clear. With the side rail (wide windows) there
 * is no bar at the bottom, and the mini player sits on the bottom edge.
 */
export function useChromeInsets() {
  const insets = useSafeAreaInsets();
  const { hasSideRail } = useLayout();
  // The bars follow the Text size setting (owner, 2026-12-18).
  const { cz } = useTheme();
  const tabBarHeight = cz(TAB_BAR_HEIGHT);
  const miniPlayerHeight = cz(MINI_PLAYER_HEIGHT);
  const hasStation = usePlayerStore((state) => state.currentStation !== null);

  const tabBarBottom = tabBarBottomOffset(insets.bottom);
  const bottomBarHeight = hasSideRail ? 0 : tabBarHeight + MINI_PLAYER_MARGIN;
  const miniPlayerBottom = tabBarBottom + bottomBarHeight;

  return {
    /** Status bar only — for screens whose header is transparent. */
    safeTop: insets.top,
    /** Status bar plus the header. */
    top: insets.top + cz(HEADER_HEIGHT),
    /** Tab bar, plus the mini player while a station is loaded. */
    bottom:
      tabBarBottom +
      (hasSideRail ? 0 : tabBarHeight) +
      spacing.md +
      (hasStation ? miniPlayerHeight + MINI_PLAYER_MARGIN : 0),
    tabBarBottom,
    miniPlayerBottom,
    tabBarHeight,
    miniPlayerHeight,
  };
}
