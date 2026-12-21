export const SkipLink = () => {
  return (
    <a
      href='#main-content'
      onClick={(event) => {
        event.preventDefault();
        document.getElementById('main-content')?.focus();
      }}
      className='sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-full focus:bg-accent focus:px-5 focus:text-sm focus:font-medium focus:text-accent-foreground focus:shadow-card'
    >
      Saltar al contenido principal
    </a>
  );
};
