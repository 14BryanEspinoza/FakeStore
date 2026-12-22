import { Route, Routes } from 'react-router-dom';
import { CartDrawer, SkipLink } from './components';
import { ScrollManager } from './components/ScrollManager';
import { CartProvider } from './context/CartProvider';
import { Footer, Navbar } from './layouts';
import ContactPage from './page/ContactPage';
import HomePage from './page/HomePage';
import NotFoundPage from './page/NotFoundPage';
import ProductDetailPage from './page/ProductDetailPage';
import ProductsPage from './page/ProductsPage';

function App() {
  return (
    <CartProvider>
      <SkipLink />
      <ScrollManager />
      <div className='flex min-h-dvh flex-col bg-background text-foreground'>
        <Navbar />
        <main id='main-content' tabIndex={-1} className='flex-1 outline-none'>
          <Routes>
            <Route path='/' element={<HomePage />} />
            <Route path='/products' element={<ProductsPage />} />
            <Route path='/products/:id' element={<ProductDetailPage />} />
            <Route path='/contact' element={<ContactPage />} />
            <Route path='*' element={<NotFoundPage />} />
          </Routes>
        </main>
        <Footer />
      </div>
      <CartDrawer />
    </CartProvider>
  );
}

export default App;
