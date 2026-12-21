import { describe, expect, it } from 'vitest';
import { createMemoryStorage, createThrowingStorage } from '../test/memoryStorage';
import { DEFAULT_PROFILE, PROFILE_STORAGE_KEY, type Profile } from './profile';
import { readStoredProfile, writeStoredProfile } from './profileStorage';

const validProfile: Profile = {
  name: 'Ana Pérez',
  email: 'ana@example.com',
  location: 'León, Nicaragua',
  phone: '+505 7777 1234',
};

describe('profile storage', () => {
  it('falls back to the default profile when nothing is stored', () => {
    expect(readStoredProfile(createMemoryStorage())).toEqual(DEFAULT_PROFILE);
    expect(readStoredProfile(null)).toEqual(DEFAULT_PROFILE);
  });

  it('writes and reads a valid profile', () => {
    const storage = createMemoryStorage();

    expect(writeStoredProfile(validProfile, storage)).toBe(true);
    expect(storage.getItem(PROFILE_STORAGE_KEY)).toBe(JSON.stringify(validProfile));
    expect(readStoredProfile(storage)).toEqual(validProfile);
  });

  it('rejects corrupt or invalid stored profiles', () => {
    const cases = [
      '{not-json',
      'null',
      JSON.stringify({ name: 'Ana' }),
      JSON.stringify({ ...validProfile, email: 'nope' }),
      JSON.stringify({ ...validProfile, phone: '123' }),
    ];

    for (const raw of cases) {
      expect(readStoredProfile(createMemoryStorage({ [PROFILE_STORAGE_KEY]: raw }))).toEqual(
        DEFAULT_PROFILE
      );
    }
  });

  it('does not write invalid profiles', () => {
    const storage = createMemoryStorage();

    expect(writeStoredProfile({ ...validProfile, email: 'nope' }, storage)).toBe(false);
    expect(storage.getItem(PROFILE_STORAGE_KEY)).toBeNull();
  });

  it('tolerates unavailable storage without throwing', () => {
    const storage = createThrowingStorage();

    expect(readStoredProfile(storage)).toEqual(DEFAULT_PROFILE);
    expect(writeStoredProfile(validProfile, storage)).toBe(false);
  });
});
