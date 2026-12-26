import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import http from 'node:http';

test('Telegram start opens the Mini App, with the webhook secret enforced', async () => {
  process.env.VERCEL_ENV = 'production';
  process.env.TELEGRAM_BOT_TOKEN = 'test-token';
  process.env.TELEGRAM_WEBHOOK_SECRET = 'test-secret';
  process.env.INVITATION_BASE_URL = 'https://taklifnomachi.online';
  const calls = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    assert.equal(url, 'https://api.telegram.org/bottest-token/sendMessage');
    calls.push(JSON.parse(options.body));
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  };
  const { default: app } = await import('../server.js');
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const update = (text, secret = 'test-secret', type = 'private') => new Promise((resolve, reject) => {
    const body = JSON.stringify({ message: { text, chat: { id: 123, type }, from: { id: 123 } } });
    const req = http.request({
      host: '127.0.0.1', port: server.address().port, path: '/api/telegram/webhook', method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body), 'X-Telegram-Bot-Api-Secret-Token': secret },
    }, res => { res.resume(); res.on('end', () => resolve(res.statusCode)); });
    req.on('error', reject);
    req.end(body);
  });
  try {
    assert.equal(await update('/start', 'incorrect'), 403);
    assert.equal(await update('/start', 'test-secret', 'group'), 200);
    assert.equal(calls.length, 0);
    for (const command of ['/start', '/start@TaklifnomachiBot payload', '/start referral']) {
      assert.equal(await update(command), 200);
      const response = calls.at(-1);
      assert.equal(response.chat_id, 123);
      assert.match(response.text, /ilovani oching/);
      assert.deepEqual(response.reply_markup.inline_keyboard, [[{
        text: 'Ilovani ochish', web_app: { url: 'https://taklifnomachi.online/' },
      }]]);
    }
    assert.equal(await update('/help'), 200);
    assert.equal(calls.at(-1).reply_markup.inline_keyboard.length, 2);
    assert.equal(await update('salom'), 200);
    assert.equal(calls.length, 4);
  } finally {
    globalThis.fetch = originalFetch;
    await new Promise(resolve => server.close(resolve));
  }
});
