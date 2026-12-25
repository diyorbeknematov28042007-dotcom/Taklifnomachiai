import { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { request } from './lib/api';

const sdkUrl = 'https://oauth.telegram.org/js/telegram-login.js?6';
let sdkPromise;

function loadSdk() {
  if (window.Telegram?.Login?.auth) return Promise.resolve();
  if (!sdkPromise) {
    sdkPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = sdkUrl;
      script.async = true;
      const fail = () => {
        script.remove();
        reject(new Error('Telegram Login SDK unavailable'));
      };
      script.addEventListener('load', () => window.Telegram?.Login?.auth ? resolve() : fail(), { once: true });
      script.addEventListener('error', fail, { once: true });
      document.head.appendChild(script);
    }).catch(error => {
      sdkPromise = undefined;
      throw error;
    });
  }
  return sdkPromise;
}

export default function TelegramLogin({ lang, onLogin }) {
  const say = (uz, ru) => lang === 'ru' ? ru : uz;
  const [challenge, setChallenge] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const flow = useRef(0);
  const timer = useRef(null);

  useEffect(() => {
    let active = true;
    setChallenge(null);
    Promise.all([loadSdk(), request('/auth/widget/challenge', 'POST', {})]).then(([, result]) => {
      if (active) setChallenge({ ...result, expires: Date.now() + 9 * 60 * 1000 });
    }).catch(() => { if (active) setStatus('unavailable'); });
    return () => { active = false; };
  }, [attempt]);

  useEffect(() => () => {
    flow.current++;
    window.clearTimeout(timer.current);
  }, []);

  function retry(reason) {
    setStatus(reason);
    setBusy(false);
    setAttempt(value => value + 1);
  }

  function open() {
    if (busy || !challenge) return;
    if (Date.now() >= challenge.expires) {
      retry('expired');
      return;
    }
    setBusy(true);
    setStatus('');
    const requestId = ++flow.current;
    timer.current = window.setTimeout(() => {
      if (flow.current !== requestId) return;
      flow.current++;
      retry('expired');
    }, 120000);
    try {
      window.Telegram.Login.auth({
        client_id: challenge.clientId,
        nonce: challenge.nonce,
        scope: ['profile'],
        lang,
      }, async (result) => {
        if (flow.current !== requestId) return;
        window.clearTimeout(timer.current);
        if (typeof result?.id_token !== 'string') {
          retry('closed');
          return;
        }
        try {
          const data = await request('/auth/widget', 'POST', { idToken: result.id_token });
          if (flow.current === requestId) onLogin(data.user);
        } catch {
          if (flow.current === requestId) retry('failed');
        }
      });
    } catch {
      window.clearTimeout(timer.current);
      retry('unavailable');
    }
  }

  const message = {
    unavailable: say('Telegram kirish oynasi yuklanmadi.', 'Окно входа Telegram не загрузилось.'),
    closed: say('Kirish yakunlanmadi. Yana urinib ko‘ring.', 'Вход не завершён. Попробуйте ещё раз.'),
    failed: say('Telegram akkaunti tasdiqlanmadi. Yana urinib ko‘ring.', 'Не удалось подтвердить аккаунт Telegram. Попробуйте ещё раз.'),
    expired: say('Kirish oynasini yana oching.', 'Откройте окно входа снова.'),
  }[status];
  return <div className="mini-web-login">
    <button type="button" className="mini-button mini-telegram-login" disabled={!challenge || busy} onClick={open}>
      <Send size={18} aria-hidden="true" />
      {busy ? say('Telegram’da tasdiqlang…', 'Подтвердите в Telegram…') : say('Telegram orqali kirish', 'Войти через Telegram')}
    </button>
    {message && <p role="status">{message}</p>}
    {!challenge && status === 'unavailable' && <button type="button" className="mini-button light" onClick={() => retry('')}>
      {say('Qayta urinish', 'Повторить')}
    </button>}
  </div>;
}
