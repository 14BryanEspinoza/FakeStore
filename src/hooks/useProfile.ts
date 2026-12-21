import { useCallback, useEffect, useState } from 'react';
import { PROFILE_STORAGE_KEY, profileSchema, type Profile } from '../lib/profile';
import { readStoredProfile, writeStoredProfile } from '../lib/profileStorage';

export function useProfile() {
  const [profile, setProfile] = useState<Profile>(readStoredProfile);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === PROFILE_STORAGE_KEY) {
        setProfile(readStoredProfile());
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const saveProfile = useCallback((values: Profile): boolean => {
    const parsed = profileSchema.safeParse(values);
    if (!parsed.success) return false;

    setProfile(parsed.data);
    writeStoredProfile(parsed.data);
    return true;
  }, []);

  return { profile, saveProfile };
}
