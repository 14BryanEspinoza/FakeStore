export const Header = () => {
  return (
    <section
      aria-labelledby='hero-title'
      className='hero-backdrop relative overflow-hidden text-white'
    >
      <div aria-hidden='true' className='hero-grid absolute inset-0 opacity-60' />
      <div
        aria-hidden='true'
        className='absolute -top-24 -right-16 size-72 rounded-full bg-brand-400/25 blur-3xl'
      />
      <div
        aria-hidden='true'
        className='absolute -bottom-32 -left-20 size-80 rounded-full bg-brand-500/25 blur-3xl'
      />
      <div className='relative mx-auto flex min-h-[30rem] w-full max-w-6xl flex-col justify-center px-4 py-20 sm:px-6 lg:min-h-[36rem] lg:py-24'>
        <p className='font-display text-xs font-medium tracking-[0.35em] text-brand-200 uppercase sm:text-sm'>
          Tienda virtual
        </p>
        <h1
          id='hero-title'
          className='mt-4 font-display text-5xl leading-tight font-bold sm:text-6xl lg:text-7xl'
        >
          FakeStore
        </h1>
        <p className='mt-5 max-w-xl text-base leading-relaxed text-brand-100 sm:text-lg'>
          Descubre productos para todos los estilos: tecnología, moda y accesorios en un solo lugar.
        </p>
        <div className='mt-8 flex flex-wrap gap-3'>
          <a
            href='#products'
            className='inline-flex min-h-11 items-center justify-center rounded-full bg-white px-6 text-sm font-semibold text-brand-950 transition-colors hover:bg-brand-50 focus-visible:outline-white'
          >
            Explorar productos
          </a>
          <a
            href='#search'
            className='inline-flex min-h-11 items-center justify-center rounded-full border border-white/50 px-6 text-sm font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-white'
          >
            Buscar
          </a>
        </div>
      </div>
    </section>
  );
};
