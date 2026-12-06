import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Workspace } from './ui/Workspace';
import './styles/base.css';

const root = document.getElementById('root');
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

if (root) {
  createRoot(root).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}><Workspace /></QueryClientProvider>
    </StrictMode>,
  );
}
