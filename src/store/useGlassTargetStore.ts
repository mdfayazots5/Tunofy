import { ComponentRef, RefObject } from 'react';
import { View } from 'react-native';
import { create } from 'zustand';

/** A reference to a mounted `View`. */
export type ViewRef = RefObject<ComponentRef<typeof View> | null>;

interface GlassTargetState {
  /**
   * The content of the screen currently on top. Android can only blur a view it is told
   * about, so glass that floats above every screen (tab bar, mini player) blurs this one.
   */
  target: ViewRef | null;
  setTarget: (target: ViewRef | null) => void;
}

/** Not saved to the phone: it only describes what is on screen right now. */
export const useGlassTargetStore = create<GlassTargetState>((set) => ({
  target: null,
  setTarget: (target) => set({ target }),
}));
