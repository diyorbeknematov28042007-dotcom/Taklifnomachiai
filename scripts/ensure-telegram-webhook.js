// Runs on Vercel production builds only. Uses the existing server-side bot
// credentials, never logs them and leaves pending Telegram updates intact.
if (process.env.VERCEL_ENV === 'production') {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!token || !secret) {
    console.warn('Telegram webhook: credentials are not configured.');
  } else {
    try {
      const origin = new URL(process.env.INVITATION_BASE_URL || 'https://taklifnomachi.online').origin;
      if (!origin.startsWith('https://')) throw new Error('HTTPS is required');
      async function call(method, payload = {}) {
        const response = await fetch('https://api.telegram.org/bot' + token + '/' + method, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(8000),
        });
        const data = await response.json();
        if (!response.ok || !data.ok) throw new Error('Telegram API request failed');
        return data.result;
      }
      const url = origin + '/api/telegram/webhook';
      const info = await call('getWebhookInfo');
      if (info.url !== url || !info.allowed_updates?.includes('message')) {
        await call('setWebhook', { url, secret_token: secret, allowed_updates: ['message'] });
      }
      const confirmed = await call('getWebhookInfo');
      if (confirmed.url !== url || !confirmed.allowed_updates?.includes('message')) {
        throw new Error('Webhook verification failed');
      }
      console.log('Telegram webhook: verified at the public production domain.');
    } catch {
      // A transient Telegram error should not prevent the invitation website
      // from deploying. The owner can still reconnect from the Admin panel.
      console.warn('Telegram webhook: verification or configuration failed.');
    }
  }
}
