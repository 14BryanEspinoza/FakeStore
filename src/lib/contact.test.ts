import { describe, expect, it } from 'vitest';
import { validateContact } from './contact';

describe('contact validation', () => {
  it('accepts and trims valid form values', () => {
    const result = validateContact({
      name: '  Ana Pérez  ',
      email: '  ana@example.com ',
      message: '  Hola, quisiera información sobre el catálogo.  ',
    });

    expect(result).toEqual({
      success: true,
      data: {
        name: 'Ana Pérez',
        email: 'ana@example.com',
        message: 'Hola, quisiera información sobre el catálogo.',
      },
    });
  });

  it('reports neutral Spanish errors for each invalid field', () => {
    const result = validateContact({
      name: 'A',
      email: 'no-es-un-correo',
      message: 'corto',
    });

    expect(result.success).toBe(false);
    if (result.success) return;

    expect(result.errors.name).toBe('Ingresa tu nombre (mínimo 2 caracteres).');
    expect(result.errors.email).toBe('Ingresa un correo electrónico válido.');
    expect(result.errors.message).toBe('Cuéntanos un poco más (mínimo 10 caracteres).');
  });

  it('enforces maximum lengths', () => {
    const result = validateContact({
      name: 'a'.repeat(81),
      email: 'ana@example.com',
      message: 'a'.repeat(1001),
    });

    expect(result.success).toBe(false);
    if (result.success) return;

    expect(result.errors.name).toBe('El nombre no puede superar los 80 caracteres.');
    expect(result.errors.message).toBe('El mensaje no puede superar los 1000 caracteres.');
  });
});
