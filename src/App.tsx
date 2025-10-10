// Import For React
import { Suspense } from "react";
// Import For React Router Dom
import { Route, Routes } from "react-router-dom";
// Import For Page
import HomePage from "./page/HomePage";

// App Component
function App() {
  return (
    // Page Loading
    <Suspense fallback={
      <h2>Cargando...</h2>
    }>
      {/* Pages */}
      <Routes>
        <Route path="/" element={<HomePage />} />
      </Routes>
    </Suspense>
  );
}

// Export App
export default App;
