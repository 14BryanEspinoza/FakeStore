import { describe, expect, it } from 'vitest';
import { DEFAULT_PROFILE, getProfileInitials, profileSchema, validateProfile } from './profile';

describe('profile', () => {
  it('accepts and trims valid profile values', () => {
    const result = validateProfile({
      name: '  Ana María Pérez  ',
      email: '  ana@example.com ',
      location: '  León, Nicaragua ',
      phone: '  +505 7777 1234 ',
    });

    expect(result).toEqual({
      success: true,
      data: {
        name: 'Ana María Pérez',
        email: 'ana@example.com',
        location: 'León, Nicaragua',
        phone: '+505 7777 1234',
      },
    });
  });

  it('reports neutral Spanish errors for invalid fields', () => {
    const result = validateProfile({
      name: 'A',
      email: 'no-es-correo',
      location: 'X',
      phone: '123',
    });

    expect(result.success).toBe(false);
    if (result.success) return;

    expect(result.errors.name).toBe('Ingresa tu nombre (mínimo 2 caracteres).');
    expect(result.errors.email).toBe('Ingresa un correo electrónico válido.');
    expect(result.errors.location).toBe('Ingresa tu ubicación (mínimo 2 caracteres).');
    expect(result.errors.phone).toBe('Ingresa un teléfono válido (7 a 20 caracteres).');
  });

  it('enforces maximum lengths', () => {
    const result = validateProfile({
      name: 'a'.repeat(81),
      email: 'ana@example.com',
      location: 'b'.repeat(81),
      phone: '+505 7777 1234',
    });

    expect(result.success).toBe(false);
    if (result.success) return;

    expect(result.errors.name).toBe('El nombre no puede superar los 80 caracteres.');
    expect(result.errors.location).toBe('La ubicación no puede superar los 80 caracteres.');
  });

  it('keeps a valid default profile', () => {
    expect(profileSchema.safeParse(DEFAULT_PROFILE).success).toBe(true);
  });

  it('derives initials from the name', () => {
    expect(getProfileInitials('Ana María Pérez')).toBe('AM');
    expect(getProfileInitials('ana')).toBe('A');
    expect(getProfileInitials('   ')).toBe('?');
  });
});
