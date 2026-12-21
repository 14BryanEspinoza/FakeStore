import { Link } from 'react-router-dom';

const footerLinkClasses =
  'inline-flex min-h-11 items-center rounded-full px-3 text-sm font-medium text-muted transition-colors hover:bg-surface-muted hover:text-foreground active:bg-surface-muted';

export const Footer = () => {
  return (
    <footer className='border-t border-border bg-surface'>
      <div className='mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-muted sm:px-6 md:flex-row md:items-center md:justify-between'>
        <p className='max-w-lg'>
          FakeStore es una tienda virtual de práctica. Los pagos son simulados y esta demostración
          no envía datos a un servidor.
        </p>
        <nav aria-label='Navegación del pie' className='flex flex-wrap gap-1'>
          <Link to='/' className={footerLinkClasses}>
            Inicio
          </Link>
          <Link to='/products' className={footerLinkClasses}>
            Catálogo
          </Link>
          <Link to='/contact' className={footerLinkClasses}>
            Escríbenos
          </Link>
        </nav>
      </div>
    </footer>
  );
};
