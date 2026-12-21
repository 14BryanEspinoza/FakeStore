import * as z from 'zod';

export const PROFILE_STORAGE_KEY = 'fakestore:profile';

export const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Ingresa tu nombre (mínimo 2 caracteres).')
    .max(80, 'El nombre no puede superar los 80 caracteres.'),
  email: z
    .string()
    .trim()
    .pipe(z.email({ error: 'Ingresa un correo electrónico válido.' })),
  location: z
    .string()
    .trim()
    .min(2, 'Ingresa tu ubicación (mínimo 2 caracteres).')
    .max(80, 'La ubicación no puede superar los 80 caracteres.'),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[\d\s()-]{7,20}$/, 'Ingresa un teléfono válido (7 a 20 caracteres).'),
});

export type Profile = z.infer<typeof profileSchema>;
export type ProfileField = keyof Profile;
export type ProfileErrors = Partial<Record<ProfileField, string>>;

export const DEFAULT_PROFILE: Profile = {
  name: 'Invitado',
  email: 'invitado@example.com',
  location: 'Nicaragua',
  phone: '+505 8888 8888',
};

export type ProfileValidationResult =
  { success: true; data: Profile } | { success: false; errors: ProfileErrors };

export function validateProfile(values: unknown): ProfileValidationResult {
  const result = profileSchema.safeParse(values);
  if (result.success) return { success: true, data: result.data };

  const errors: ProfileErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (field === 'name' || field === 'email' || field === 'location' || field === 'phone') {
      errors[field] ??= issue.message;
    }
  }

  return { success: false, errors };
}

export function getProfileInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';

  return words
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('');
}
