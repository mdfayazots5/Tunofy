import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { appStorage } from '../services/storage';
import { ProfileInput, UserProfile } from '../types/profile';

interface ProfileState {
  /** `null` until the first-launch details form has been filled in. */
  profile: UserProfile | null;
  saveProfile: (input: ProfileInput) => void;
}

/**
 * The user's details from the first-launch form. They are kept in the app's own storage
 * on this phone only and are never sent anywhere. This is not an account.
 */
export const useProfileStore = create<ProfileState>()(
  persist(
    (set, get) => ({
      profile: null,
      saveProfile: (input) =>
        set({
          profile: {
            ...input,
            name: input.name.trim(),
            createdAt: get().profile?.createdAt ?? new Date().toISOString(),
          },
        }),
    }),
    {
      name: 'profile-storage',
      storage: appStorage,
    },
  ),
);
