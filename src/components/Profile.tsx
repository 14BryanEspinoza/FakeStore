import { createPortal } from 'react-dom';
import { FaPencil } from 'react-icons/fa6';
import { LuX } from 'react-icons/lu';
import { Button } from './Button';

interface ProfileProps {
  onClose: () => void;
}

export const Profile = ({ onClose }: ProfileProps) => {
  return createPortal(
    <div className='fixed inset-0 z-50 grid place-items-center p-4'>
      <button
        type='button'
        tabIndex={-1}
        aria-label='Cerrar perfil'
        className='absolute inset-0 bg-overlay'
        onClick={onClose}
      ></button>
      <div
        role='dialog'
        aria-modal='true'
        aria-labelledby='profile-title'
        className='relative z-10 w-full max-w-md rounded-card border border-border bg-surface p-6 shadow-card'
      >
        <Button
          variant='icon'
          aria-label='Cerrar perfil'
          className='absolute top-3 right-3'
          onClick={onClose}
        >
          <LuX aria-hidden='true' className='size-5' />
        </Button>
        <div className='flex flex-col items-center text-center'>
          <div
            aria-hidden='true'
            className='grid size-24 place-items-center rounded-full bg-accent-subtle font-display text-2xl font-bold text-accent-text'
          >
            BS
          </div>
          <h2 id='profile-title' className='mt-4 text-lg font-semibold text-foreground'>
            Bryan Sanchez
          </h2>
          <p className='text-sm text-muted'>Carazo, Nicaragua</p>
          <Button variant='secondary' className='mt-4' onClick={() => {}}>
            <FaPencil aria-hidden='true' className='size-4' />
            Editar perfil
          </Button>
        </div>
        <dl className='mt-6 space-y-2 border-t border-border pt-5 text-sm'>
          <div className='flex justify-between gap-4'>
            <dt className='text-muted'>Email</dt>
            <dd className='min-w-0 truncate font-medium text-foreground'>14BryanSaenz@gmail.com</dd>
          </div>
          <div className='flex justify-between gap-4'>
            <dt className='text-muted'>Ciudad</dt>
            <dd className='font-medium text-foreground'>San Marcos</dd>
          </div>
          <div className='flex justify-between gap-4'>
            <dt className='text-muted'>Departamento</dt>
            <dd className='font-medium text-foreground'>Carazo</dd>
          </div>
          <div className='flex justify-between gap-4'>
            <dt className='text-muted'>País</dt>
            <dd className='font-medium text-foreground'>Nicaragua</dd>
          </div>
          <div className='flex justify-between gap-4'>
            <dt className='text-muted'>Teléfono</dt>
            <dd className='font-medium text-foreground'>+505 1234 5678</dd>
          </div>
        </dl>
      </div>
    </div>,
    document.body
  );
};
