import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './styles/global.css';

const root = ReactDOM.createRoot(document.getElementById('root'));

function needsTelegram() {
  if (location.pathname.startsWith('/v/') || window.Telegram?.WebApp) return false;
  if (/(?:^|[?#&])tgWebApp(?:Data|Version|Platform)=/.test(location.hash) || window.TelegramWebviewProxy) return true;
  try { return sessionStorage.getItem('taklif-mini') === 'yes'; } catch { return false; }
}

function loadTelegram() {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const timer = setTimeout(() => reject(new Error('Telegram timeout')), 10000);
    script.onload = () => {
      clearTimeout(timer);
      if (!window.Telegram?.WebApp) return reject(new Error('Telegram unavailable'));
      try {
        if (window.Telegram.WebApp.initData) sessionStorage.setItem('taklif-mini', 'yes');
        else sessionStorage.removeItem('taklif-mini');
      } catch {}
      resolve();
    };
    script.onerror = () => { clearTimeout(timer); reject(new Error('Telegram offline')); };
    script.src = 'https://telegram.org/js/telegram-web-app.js';
    document.head.append(script);
  });
}

async function start() {
  try {
    if (needsTelegram()) {
      root.render(<div className="boot-status" role="status">Taklifnomachi…</div>);
      await loadTelegram();
    }
    const { default: App } = await import('./App');
    root.render(<React.StrictMode><BrowserRouter><App /></BrowserRouter></React.StrictMode>);
  } catch {
    root.render(<div className="boot-status" role="alert">
      <p>Ilovani yuklab bo‘lmadi. Internetni tekshiring.</p>
      <button onClick={() => location.reload()}>Qayta urinish</button>
    </div>);
  }
}

start();
