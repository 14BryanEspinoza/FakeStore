import { Route, Routes } from 'react-router-dom';
import { Navbar } from './layouts';
import HomePage from './page/HomePage';

interface SectionPlaceholderProps {
  title: string;
  description: string;
}

function SectionPlaceholder({ title, description }: SectionPlaceholderProps) {
  return (
    <section className='mx-auto w-full max-w-6xl px-4 py-16 sm:px-6'>
      <h1 className='font-display text-3xl font-bold text-foreground'>{title}</h1>
      <p className='mt-2 max-w-prose text-muted'>{description}</p>
    </section>
  );
}

function App() {
  return (
    <div className='flex min-h-dvh flex-col bg-background text-foreground'>
      <Navbar />
      <main id='main-content' className='flex-1'>
        <Routes>
          <Route path='/' element={<HomePage />} />
          <Route
            path='/products'
            element={
              <SectionPlaceholder
                title='Productos'
                description='El catálogo completo con filtros y orden estará disponible próximamente.'
              />
            }
          />
          <Route
            path='/contact'
            element={
              <SectionPlaceholder
                title='Contacto'
                description='El formulario de contacto estará disponible próximamente.'
              />
            }
          />
        </Routes>
      </main>
    </div>
  );
}

export default App;
