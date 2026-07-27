import React from 'react';
import Router from './app/router';
import { ToastProvider } from './shared/ui';
import './styles/global.css';

export default function App() {
  return (
    <ToastProvider>
      <Router />
    </ToastProvider>
  );
}
