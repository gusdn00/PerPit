import React from 'react';
import ReactDOM from 'react-dom/client';
import { RecoilRoot } from 'recoil';
import App from './App.jsx';

async function start() {
  // Tree-shaken out of production builds — the branch is statically false.
  if (import.meta.env.VITE_DEMO === '1') {
    const { default: installDemo } = await import('./demo/installDemo');
    installDemo();
  }

  ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <RecoilRoot>
        <App />
      </RecoilRoot>
    </React.StrictMode>
  );
}

start();
