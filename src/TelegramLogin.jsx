import { Send } from 'lucide-react';

export default function TelegramLogin({ lang, next }) {
  const failed = new URLSearchParams(window.location.search).get('telegram_login') === 'failed';
  return <div className="mini-web-login">
    <a className="mini-button mini-telegram-login" href={'/api/auth/telegram/start' + (next ? '?next=' + encodeURIComponent(next) : '')}>
      <Send size={18} aria-hidden="true" />
      {lang === 'ru' ? 'Войти через Telegram' : 'Telegram orqali kirish'}
    </a>
    {failed && <p role="status">
      {lang === 'ru' ? 'Не удалось войти. Попробуйте ещё раз.' : 'Kirish yakunlanmadi. Yana urinib ko‘ring.'}
    </p>}
  </div>;
}
