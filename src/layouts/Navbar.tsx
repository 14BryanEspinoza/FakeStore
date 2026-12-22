import { useCallback, useEffect, useRef, useState } from 'react';
import { LuMenu, LuSearch, LuShoppingCart, LuUser, LuX } from 'react-icons/lu';
import { Link } from 'react-router-dom';
import Logo from '../assets/logo.svg';
import { Button, CustomLink, Profile, ThemeToggle } from '../components';
import { useCart } from '../hooks';

const navItems = [
  { to: '/', label: 'Inicio', end: true },
  { to: '/products', label: 'Productos', end: false },
  { to: '/contact', label: 'Contacto', end: false },
];

export const Navbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const { itemCount, openCart } = useCart();
  const cartLabel = `Carrito: ${itemCount} ${itemCount === 1 ? 'producto' : 'productos'}`;
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const profileTriggerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isMenuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;

      setIsMenuOpen(false);
      menuButtonRef.current?.focus();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMenuOpen]);

  const closeMenu = useCallback(() => setIsMenuOpen(false), []);

  const handleCartOpen = () => {
    closeMenu();
    openCart();
  };

  const handleProfileClose = useCallback(() => setIsProfileOpen(false), []);

  const handleProfileReturnFocus = useCallback(() => {
    const trigger = profileTriggerRef.current;
    if (trigger instanceof HTMLElement && trigger.isConnected) return trigger;
    return menuButtonRef.current;
  }, []);

  const openProfileFrom = (trigger: HTMLElement) => {
    profileTriggerRef.current = trigger;
    setIsProfileOpen(true);
  };

  return (
    <>
      <header className='sticky top-0 z-40 border-b border-border bg-surface/90 shadow-header backdrop-blur'>
        <nav
          aria-label='Navegación principal'
          className='mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6'
        >
          <Link
            to='/'
            aria-label='FakeStore — ir al inicio'
            onClick={closeMenu}
            className='inline-flex min-h-11 items-center gap-2 rounded-full font-display text-lg font-bold tracking-wide text-foreground'
          >
            <img src={Logo} alt='' width={36} height={36} className='size-9' aria-hidden='true' />
            <span className='hidden min-[360px]:inline'>FakeStore</span>
          </Link>

          <ul className='hidden items-center gap-1 md:flex'>
            {navItems.map((item) => (
              <li key={item.to}>
                <CustomLink to={item.to} end={item.end}>
                  {item.label}
                </CustomLink>
              </li>
            ))}
          </ul>

          <div className='flex items-center gap-1'>
            <Link
              to='/#search'
              aria-label='Ir a la búsqueda'
              className='hidden size-11 items-center justify-center rounded-full border border-border-strong bg-surface text-foreground transition-colors hover:bg-surface-muted active:bg-surface-muted md:inline-flex'
            >
              <LuSearch aria-hidden='true' className='size-5' />
            </Link>
            <ThemeToggle />
            <Button
              variant='cart'
              aria-label={cartLabel}
              aria-haspopup='dialog'
              onClick={handleCartOpen}
            >
              <LuShoppingCart aria-hidden='true' className='size-5' />
              <span aria-hidden='true'>{itemCount}</span>
              <span className='sr-only'>{cartLabel}</span>
            </Button>
            <Button
              variant='icon'
              aria-label='Abrir perfil'
              title='Perfil'
              className='max-md:hidden'
              onClick={(event) => openProfileFrom(event.currentTarget)}
            >
              <LuUser aria-hidden='true' className='size-5' />
            </Button>
            <Button
              ref={menuButtonRef}
              variant='icon'
              aria-label={isMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
              aria-expanded={isMenuOpen}
              aria-controls='mobile-menu'
              className='md:hidden'
              onClick={() => setIsMenuOpen((open) => !open)}
            >
              {isMenuOpen ? (
                <LuX aria-hidden='true' className='size-5' />
              ) : (
                <LuMenu aria-hidden='true' className='size-5' />
              )}
            </Button>
          </div>
        </nav>

        {isMenuOpen ? (
          <div id='mobile-menu' className='border-t border-border bg-surface md:hidden'>
            <nav
              aria-label='Navegación móvil'
              className='mx-auto flex w-full max-w-6xl flex-col gap-1 px-4 py-4 sm:px-6'
            >
              {navItems.map((item) => (
                <CustomLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className='justify-start'
                  onClick={closeMenu}
                >
                  {item.label}
                </CustomLink>
              ))}
              <Link
                to='/#search'
                onClick={closeMenu}
                className='inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium text-muted transition-colors hover:bg-surface-muted hover:text-foreground active:bg-surface-muted'
              >
                Buscar
              </Link>
              <Button
                variant='ghost'
                className='justify-start'
                onClick={(event) => {
                  profileTriggerRef.current = event.currentTarget;
                  closeMenu();
                  setIsProfileOpen(true);
                }}
              >
                <LuUser aria-hidden='true' className='size-4' />
                Mi perfil
              </Button>
            </nav>
          </div>
        ) : null}
      </header>

      {isProfileOpen ? (
        <Profile onClose={handleProfileClose} returnFocusTo={handleProfileReturnFocus} />
      ) : null}
    </>
  );
};
