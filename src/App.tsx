import { Route, Routes } from 'react-router-dom';
import { CartDrawer } from './components';
import { ScrollManager } from './components/ScrollManager';
import { CartProvider } from './context/CartProvider';
import { Navbar } from './layouts';
import ContactPage from './page/ContactPage';
import HomePage from './page/HomePage';
import NotFoundPage from './page/NotFoundPage';
import ProductDetailPage from './page/ProductDetailPage';
import ProductsPage from './page/ProductsPage';

function App() {
  return (
    <CartProvider>
      <ScrollManager />
      <div className='flex min-h-dvh flex-col bg-background text-foreground'>
        <Navbar />
        <main id='main-content' className='flex-1'>
          <Routes>
            <Route path='/' element={<HomePage />} />
            <Route path='/products' element={<ProductsPage />} />
            <Route path='/products/:id' element={<ProductDetailPage />} />
            <Route path='/contact' element={<ContactPage />} />
            <Route path='*' element={<NotFoundPage />} />
          </Routes>
        </main>
      </div>
      <CartDrawer />
    </CartProvider>
  );
}

export default App;
