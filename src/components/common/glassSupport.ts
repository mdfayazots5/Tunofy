import { Platform } from 'react-native';
import { isLiquidGlassAvailable } from 'expo-glass-effect';

/**
 * Which glass this device can draw. This is the phone app's version; the website is built
 * with `glassSupport.web.ts`. Only `GlassSurface` reads it.
 */

/** Apple's Liquid Glass exists only on iOS 26 and later. */
export const LIQUID_GLASS = Platform.OS === 'ios' && isLiquidGlassAvailable();
/** A blur of whatever is behind, drawn by the system (every iPhone). */
export const SYSTEM_BLUR = Platform.OS === 'ios';
/** The Android blur used here needs Android 12 (API 31) and a known screen to blur. */
export const ANDROID_CAN_BLUR = Platform.OS === 'android' && Number(Platform.Version) >= 31;

/** Extra styles that keep the glass layers under the content. Native draws in order. */
export const GLASS_SURFACE_STYLE = null;
export const GLASS_LAYER_STYLE = null;
