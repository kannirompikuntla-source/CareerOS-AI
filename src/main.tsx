import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App';
import { AuthProvider, useAuth } from './auth/AuthContext';
import { CareerProvider } from './store/CareerStore';
import './index.css';

function StudentWorkspace() {
  const { user } = useAuth();
  return (
    <CareerProvider key={user?.id ?? 'anonymous'} userId={user?.id}>
      <App />
    </CareerProvider>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <StudentWorkspace />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
