import { Link } from 'react-router-dom';
import { buttonClasses } from '../components/buttonStyles';

export default function NotFoundPage() {
  return (
    <section className='mx-auto flex w-full max-w-3xl flex-col items-start px-4 py-16 sm:px-6'>
      <p className='font-display text-sm font-semibold tracking-[0.25em] text-muted uppercase'>
        Error 404
      </p>
      <h1 className='mt-2 font-display text-3xl font-bold text-foreground sm:text-4xl'>
        Página no encontrada
      </h1>
      <p className='mt-3 max-w-prose text-muted'>
        La dirección que intentaste abrir no existe o fue movida. Puedes volver al inicio o explorar
        el catálogo.
      </p>
      <div className='mt-6 flex flex-wrap gap-3'>
        <Link to='/' className={buttonClasses('primary')}>
          Ir al inicio
        </Link>
        <Link to='/products' className={buttonClasses('secondary')}>
          Ver productos
        </Link>
      </div>
    </section>
  );
}
