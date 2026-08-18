import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { store } from './app/store.js';
import { restoreSession, sessionExpired } from './features/auth/authSlice.js';
import { setSessionExpiredHandler } from './services/api.js';
import App from './App.jsx';
import './index.css';

setSessionExpiredHandler(() => store.dispatch(sessionExpired()));
store.dispatch(restoreSession());

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </Provider>
  </React.StrictMode>
);
