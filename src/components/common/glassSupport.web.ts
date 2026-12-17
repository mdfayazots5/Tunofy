/**
 * The website's version of `glassSupport.ts`: browsers blur what is behind an element
 * themselves (CSS `backdrop-filter`, used by `expo-blur` on the web). Liquid Glass and
 * the Android blur exist only in the phone app.
 */
export const LIQUID_GLASS = false;
export const SYSTEM_BLUR = true;
export const ANDROID_CAN_BLUR = false;
