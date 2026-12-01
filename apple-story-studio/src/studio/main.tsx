import React from 'react';
import { createRoot } from 'react-dom/client';
import './styles/vault.css';
import { StudioApp } from './StudioApp';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <StudioApp />
  </React.StrictMode>,
);
