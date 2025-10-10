// Import For React
import { StrictMode } from 'react';
// Import For React Dom
import { createRoot } from 'react-dom/client';
// Import For React Router Dom
import { BrowserRouter } from 'react-router-dom';
// Import For App
import App from './App.tsx';
// Import For Styles
import './styles/style.css';

// Create Root and Render App
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);
