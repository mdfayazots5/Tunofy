/**
 * The website's version of `glassSupport.ts`: browsers blur what is behind an element
 * themselves (CSS `backdrop-filter`, used by `expo-blur` on the web). Liquid Glass and
 * the Android blur exist only in the phone app.
 */
export const LIQUID_GLASS = false;
export const SYSTEM_BLUR = true;
export const ANDROID_CAN_BLUR = false;

/**
 * In a browser, the blur and sheen layers are absolutely positioned, so they would paint
 * over any child that is not positioned (a text field, for one) and blur its text. The
 * surface starts its own stacking context and the layers go below its content.
 */
export const GLASS_SURFACE_STYLE = { zIndex: 0 } as const;
export const GLASS_LAYER_STYLE = { zIndex: -1 } as const;
