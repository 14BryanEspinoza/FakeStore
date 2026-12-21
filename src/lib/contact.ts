import * as z from 'zod';

export const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Ingresa tu nombre (mínimo 2 caracteres).')
    .max(80, 'El nombre no puede superar los 80 caracteres.'),
  email: z
    .string()
    .trim()
    .pipe(z.email({ error: 'Ingresa un correo electrónico válido.' })),
  message: z
    .string()
    .trim()
    .min(10, 'Cuéntanos un poco más (mínimo 10 caracteres).')
    .max(1000, 'El mensaje no puede superar los 1000 caracteres.'),
});

export type ContactFormValues = z.infer<typeof contactSchema>;
export type ContactField = keyof ContactFormValues;
export type ContactErrors = Partial<Record<ContactField, string>>;

export type ContactValidationResult =
  { success: true; data: ContactFormValues } | { success: false; errors: ContactErrors };

export function validateContact(values: unknown): ContactValidationResult {
  const result = contactSchema.safeParse(values);
  if (result.success) return { success: true, data: result.data };

  const errors: ContactErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (field === 'name' || field === 'email' || field === 'message') {
      errors[field] ??= issue.message;
    }
  }

  return { success: false, errors };
}
