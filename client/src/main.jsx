import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { Toaster } from 'react-hot-toast';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
    <Toaster 
      position="top-right" 
      toastOptions={{
        duration: 4000,
        style: {
          background: '#FFFFFF',
          color: '#1e293b',
          borderRadius: '16px',
          border: '1px solid #e2e8f0',
          fontSize: '13px',
          fontWeight: 600,
          boxShadow: '0 10px 15px -3px rgba(0,0,0,0.05)'
        },
        success: {
          iconTheme: {
            primary: '#10b981',
            secondary: '#FFFFFF'
          }
        },
        error: {
          iconTheme: {
            primary: '#ef4444',
            secondary: '#FFFFFF'
          }
        }
      }}
    />
  </React.StrictMode>
);
