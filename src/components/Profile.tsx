import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { FaPencil } from 'react-icons/fa6';
import { LuX } from 'react-icons/lu';
import { useDialog } from '../hooks/useDialog';
import { useProfile } from '../hooks/useProfile';
import {
  getProfileInitials,
  validateProfile,
  type Profile as ProfileData,
  type ProfileErrors,
  type ProfileField,
} from '../lib/profile';
import { Button } from './Button';

interface ProfileProps {
  onClose: () => void;
  returnFocusTo?: () => HTMLElement | null;
}

const fieldClasses =
  'mt-1.5 min-h-11 w-full rounded-field border border-border-strong bg-surface px-4 py-2 text-sm text-foreground placeholder:text-muted';

export const Profile = ({ onClose, returnFocusTo }: ProfileProps) => {
  return createPortal(
    <ProfileDialog onClose={onClose} returnFocusTo={returnFocusTo} />,
    document.body
  );
};

function ProfileDialog({ onClose, returnFocusTo }: ProfileProps) {
  const dialogRef = useDialog<HTMLDivElement>(onClose, returnFocusTo);
  const { profile, saveProfile } = useProfile();
  const [isEditing, setIsEditing] = useState(false);
  const [values, setValues] = useState<ProfileData>(profile);
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [justSaved, setJustSaved] = useState(false);
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing) nameInputRef.current?.focus();
  }, [isEditing]);

  const handleChange = (field: ProfileField) => (event: ChangeEvent<HTMLInputElement>) => {
    const { value } = event.target;
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
    setJustSaved(false);
  };

  const startEditing = () => {
    setValues(profile);
    setErrors({});
    setJustSaved(false);
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setValues(profile);
    setErrors({});
    setIsEditing(false);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = validateProfile(values);
    if (!result.success) {
      setErrors(result.errors);
      return;
    }

    if (!saveProfile(result.data)) return;
    setErrors({});
    setIsEditing(false);
    setJustSaved(true);
  };

  const hasErrors = Object.keys(errors).length > 0;
  const initials = getProfileInitials(profile.name);

  return (
    <div className='fixed inset-0 z-50 grid place-items-center p-4'>
      <button
        type='button'
        tabIndex={-1}
        aria-label='Cerrar perfil'
        className='absolute inset-0 bg-overlay'
        onClick={onClose}
      ></button>
      <div
        ref={dialogRef}
        role='dialog'
        aria-modal='true'
        aria-labelledby='profile-title'
        tabIndex={-1}
        className='relative z-10 max-h-[min(90dvh,44rem)] w-full max-w-md overflow-y-auto rounded-card border border-border bg-surface p-6 shadow-card'
      >
        <Button
          variant='icon'
          aria-label='Cerrar perfil'
          className='absolute top-3 right-3'
          onClick={onClose}
        >
          <LuX aria-hidden='true' className='size-5' />
        </Button>

        {isEditing ? (
          <form noValidate onSubmit={handleSubmit}>
            <h2
              id='profile-title'
              className='pr-10 font-display text-lg font-semibold text-foreground'
            >
              Editar perfil
            </h2>

            {hasErrors ? (
              <p
                role='alert'
                className='mt-4 rounded-field border border-border bg-surface-muted p-3 text-sm text-danger'
              >
                Revisa los campos marcados antes de guardar.
              </p>
            ) : null}

            <div className='mt-4 flex flex-col gap-4'>
              <div>
                <label htmlFor='profile-name' className='block text-sm font-medium text-foreground'>
                  Nombre
                </label>
                <input
                  ref={nameInputRef}
                  id='profile-name'
                  name='name'
                  type='text'
                  autoComplete='name'
                  value={values.name}
                  onChange={handleChange('name')}
                  aria-invalid={errors.name ? true : undefined}
                  aria-describedby={errors.name ? 'profile-name-error' : undefined}
                  className={fieldClasses}
                />
                {errors.name ? (
                  <p id='profile-name-error' className='mt-1.5 text-sm text-danger'>
                    {errors.name}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor='profile-email'
                  className='block text-sm font-medium text-foreground'
                >
                  Correo electrónico
                </label>
                <input
                  id='profile-email'
                  name='email'
                  type='email'
                  autoComplete='email'
                  value={values.email}
                  onChange={handleChange('email')}
                  aria-invalid={errors.email ? true : undefined}
                  aria-describedby={errors.email ? 'profile-email-error' : undefined}
                  className={fieldClasses}
                />
                {errors.email ? (
                  <p id='profile-email-error' className='mt-1.5 text-sm text-danger'>
                    {errors.email}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor='profile-location'
                  className='block text-sm font-medium text-foreground'
                >
                  Ubicación
                </label>
                <input
                  id='profile-location'
                  name='location'
                  type='text'
                  autoComplete='address-level2'
                  value={values.location}
                  onChange={handleChange('location')}
                  aria-invalid={errors.location ? true : undefined}
                  aria-describedby={errors.location ? 'profile-location-error' : undefined}
                  className={fieldClasses}
                />
                {errors.location ? (
                  <p id='profile-location-error' className='mt-1.5 text-sm text-danger'>
                    {errors.location}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor='profile-phone'
                  className='block text-sm font-medium text-foreground'
                >
                  Teléfono
                </label>
                <input
                  id='profile-phone'
                  name='phone'
                  type='tel'
                  autoComplete='tel'
                  value={values.phone}
                  onChange={handleChange('phone')}
                  aria-invalid={errors.phone ? true : undefined}
                  aria-describedby={errors.phone ? 'profile-phone-error' : undefined}
                  className={fieldClasses}
                />
                {errors.phone ? (
                  <p id='profile-phone-error' className='mt-1.5 text-sm text-danger'>
                    {errors.phone}
                  </p>
                ) : null}
              </div>
            </div>

            <div className='mt-5 flex flex-wrap gap-2'>
              <Button type='submit'>Guardar cambios</Button>
              <Button variant='secondary' onClick={cancelEditing}>
                Cancelar
              </Button>
            </div>
          </form>
        ) : (
          <div>
            <div className='flex flex-col items-center text-center'>
              <div
                aria-hidden='true'
                className='grid size-24 place-items-center rounded-full bg-accent-subtle font-display text-2xl font-bold text-accent-text'
              >
                {initials}
              </div>
              <h2 id='profile-title' className='mt-4 text-lg font-semibold text-foreground'>
                {profile.name}
              </h2>
              <p className='text-sm text-muted'>{profile.location}</p>
              <Button variant='secondary' className='mt-4' onClick={startEditing}>
                <FaPencil aria-hidden='true' className='size-4' />
                Editar perfil
              </Button>
            </div>

            {justSaved ? (
              <p
                role='status'
                className='mt-4 rounded-field border border-border bg-surface-muted p-3 text-center text-sm font-medium text-accent-text'
              >
                Perfil actualizado.
              </p>
            ) : null}

            <dl className='mt-6 space-y-2 border-t border-border pt-5 text-sm'>
              <div className='flex justify-between gap-4'>
                <dt className='text-muted'>Email</dt>
                <dd className='min-w-0 truncate font-medium text-foreground'>{profile.email}</dd>
              </div>
              <div className='flex justify-between gap-4'>
                <dt className='text-muted'>Ubicación</dt>
                <dd className='text-right font-medium text-foreground'>{profile.location}</dd>
              </div>
              <div className='flex justify-between gap-4'>
                <dt className='text-muted'>Teléfono</dt>
                <dd className='font-medium text-foreground'>{profile.phone}</dd>
              </div>
            </dl>
          </div>
        )}
      </div>
    </div>
  );
}
