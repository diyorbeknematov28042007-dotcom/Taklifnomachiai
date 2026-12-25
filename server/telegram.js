import { createHmac, timingSafeEqual } from 'node:crypto';

export function verifiedTelegramUser(initData, token, now = Date.now()) {
  if (!token || typeof initData !== 'string' || initData.length > 16384) return null;
  const fields = new URLSearchParams(initData);
  if (new Set(fields.keys()).size !== [...fields.keys()].length) return null;
  const hash = fields.get('hash');
  if (!/^[0-9a-f]{64}$/i.test(hash || '')) return null;
  fields.delete('hash');
  fields.sort();
  const data = Array.from(fields, ([key, value]) => key + '=' + value).join('\n');
  const secret = createHmac('sha256', 'WebAppData').update(token).digest();
  const expected = createHmac('sha256', secret).update(data).digest();
  if (!timingSafeEqual(expected, Buffer.from(hash, 'hex'))) return null;
  const age = Math.floor(now / 1000) - Number(fields.get('auth_date'));
  if (!Number.isInteger(age) || age < -30 || age > 600) return null;
  try {
    const user = JSON.parse(fields.get('user'));
    return Number.isSafeInteger(user?.id) && user.id > 0 ? user : null;
  } catch {
    return null;
  }
}

export async function telegramCall(method, payload) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error('Telegram credentials are missing');
  const response = await fetch('https://api.telegram.org/bot' + token + '/' + method, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(3500),
  });
  if (!response.ok) throw new Error('Telegram API status: ' + response.status);
}

export function telegramMessage(chatId, text, buttons) {
  return telegramCall('sendMessage', {
    chat_id: chatId, text, link_preview_options: { is_disabled: true },
    ...(buttons && { reply_markup: { inline_keyboard: buttons } }),
  });
}
