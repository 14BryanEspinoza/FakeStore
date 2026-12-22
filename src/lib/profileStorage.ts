import { DEFAULT_PROFILE, PROFILE_STORAGE_KEY, profileSchema, type Profile } from './profile';
import { readStoredJson, writeStoredJson, type StorageLike } from './storage';

export function readStoredProfile(storage?: StorageLike | null): Profile {
  const parsed = profileSchema.safeParse(readStoredJson(PROFILE_STORAGE_KEY, storage));
  return parsed.success ? parsed.data : DEFAULT_PROFILE;
}

export function writeStoredProfile(profile: Profile, storage?: StorageLike | null): boolean {
  const parsed = profileSchema.safeParse(profile);
  if (!parsed.success) return false;

  return writeStoredJson(PROFILE_STORAGE_KEY, parsed.data, storage);
}
