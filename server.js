import { readGift, storeGift } from './server/wedding-gift.js';
import { validGiftNumber } from './shared/wedding-gift.js';
import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { customAlphabet } from 'nanoid';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { sql, transaction } from './server/db.js';
import { verifiedTelegramUser, telegramMessage, telegramCall } from './server/telegram.js';
import { verifyTelegramIdentity } from './server/telegram-login.js';
import { withTemplatePricing } from './shared/template-pricing.js';
import { invitationData, invitationTitle, requiredFields } from './shared/invitations.js';

import { coverFor } from './shared/cover.js';
import { occasionFieldError, occasionErrors } from './shared/occasion-collection.js';

const app = express();
const siteUrl = (process.env.SITE_URL ||
  ((process.env.VERCEL_ENV === 'production' && process.env.VERCEL_PROJECT_PRODUCTION_URL)
    ? 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL
    : process.env.VERCEL_URL ? 'https://' + process.env.VERCEL_URL : 'http://localhost:3001')).replace(/\/+$/, '');
const publicInvitationOrigin = new URL(process.env.INVITATION_BASE_URL ||
  (process.env.VERCEL_ENV === 'production' ? 'https://taklifnomachi.online' : siteUrl)).origin;
const invitationLink = slug => slug ? publicInvitationOrigin + '/v/' + encodeURIComponent(slug) : null;
const withInvitationLink = invitation => ({ ...invitation, link: invitationLink(invitation.slug) });
const production = process.env.VERCEL_ENV === 'production';
const telegramClientId = /^\d+$/.test(process.env.TELEGRAM_LOGIN_CLIENT_ID || '')
  ? process.env.TELEGRAM_LOGIN_CLIENT_ID : null;
const telegramClientSecret = process.env.TELEGRAM_LOGIN_CLIENT_SECRET;
const callbackOrigin = new URL(process.env.TELEGRAM_LOGIN_ORIGIN || publicInvitationOrigin).origin;
const callbackUrl = callbackOrigin + '/api/auth/telegram/callback';
const webOrigins = new Set([
  new URL(siteUrl).origin, publicInvitationOrigin,
  ...(production ? ['https://taklifnomachi.online', 'https://www.taklifnomachi.online'] : []),
]);
const webAudience = 'taklifnomachi-website';
const challengeAudience = 'taklifnomachi-telegram-login';
const sessionLifetime = 12 * 60 * 60 * 1000;
const challengeLifetime = 10 * 60 * 1000;

function redirectClient(req) {
  const host = (req.get('host') || '').toLowerCase();
  const allowed = [...webOrigins].some(origin => new URL(origin).host === host);
  return allowed && process.env.JWT_SECRET && telegramClientSecret && telegramClientId ? telegramClientId : null;
}

function sameOrigin(req) {
  const origin = req.get('origin');
  if (!webOrigins.has(origin)) return false;
  return new URL(origin).host === (req.get('host') || '').toLowerCase();
}

function webCookie(req, key) {
  return (production || req.secure ? '__Host-' : '') + key;
}

function cookieOptions(req) {
  return { httpOnly: true, secure: production || req.secure, sameSite: 'lax', path: '/' };
}

function readCookie(req, key) {
  const prefix = webCookie(req, key) + '=';
  const item = (req.get('cookie') || '').split(';').map(entry => entry.trim()).find(entry => entry.startsWith(prefix));
  const token = item?.slice(prefix.length);
  return token && /^[A-Za-z0-9_.-]+$/.test(token) ? token : null;
}

const ownerIds = new Set((process.env.TELEGRAM_OWNER_IDS || '').split(',').map(id => id.trim()).filter(Boolean));
const makeUid = customAlphabet('0123456789abcdefghijklmnopqrstuvwxyz', 10);
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const uidPattern = /^[0-9a-z]{5,10}$/;
const dist = path.resolve('dist');

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (req.path.startsWith('/api/')) res.set('Cache-Control', 'no-store');
  next();
});
app.use(express.json({ limit: '32kb' }));
if (!process.env.VERCEL) app.use(express.static(dist, { index: false }));

const profile = (user) => ({
  id: user.id,
  name: user.telegram_name,
  username: user.telegram_username,
  photo: user.telegram_photo_url,
  notifications: user.notify_rsvp,
  isOwner: ownerIds.has(String(user.telegram_id)),
});
const tokenFor = (user, audience = 'taklifnomachi-mini-app') => jwt.sign(
  { sub: String(user.id), telegramId: String(user.telegram_id) },
  process.env.JWT_SECRET,
  { algorithm: 'HS256', expiresIn: '12h', audience },
);
const sendError = (res, status, error) => res.status(status).json({ error });
const clean = (value, max = 120) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const sanitize = clean;
const logError = (context, error) => console.error(context, error.code || error.name || 'error');
const route = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);

function authMiddleware(req, res, next) {
  try {
    const header = req.get('Authorization');
    const web = !header;
    const session = web ? readCookie(req, 'taklif_session')
      : header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!session) return sendError(res, 401, 'Telegram orqali kiring.');
    if (web && !['GET', 'HEAD'].includes(req.method) && !sameOrigin(req)) {
      return sendError(res, 403, 'So‘rov manzili tasdiqlanmadi.');
    }
    const claim = jwt.verify(session, process.env.JWT_SECRET, {
      algorithms: ['HS256'], audience: web ? webAudience : 'taklifnomachi-mini-app',
    });
    if (!/^\d+$/.test(claim.sub) || !/^\d+$/.test(claim.telegramId)) {
      return sendError(res, 401, 'Sessiya topilmadi.');
    }
    req.user = { id: Number(claim.sub), telegramId: claim.telegramId };
    next();
  } catch {
    return sendError(res, 401, 'Telegram orqali qayta kiring.');
  }
}

function adminMiddleware(req, res, next) {
  return authMiddleware(req, res, () => ownerIds.has(req.user.telegramId)
    ? next() : sendError(res, 403, 'Ruxsat yo‘q.'));
}

function rateLimit(limit) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    if (hits.size >= 3000) {
      for (const [key, entry] of hits) if (entry.ends <= now) hits.delete(key);
      if (hits.size >= 3000 && !hits.has(req.ip)) hits.delete(hits.keys().next().value);
    }
    const ip = req.ip;
    let entry = hits.get(ip);
    if (!entry || entry.ends <= now) {
      entry = { count: 0, ends: now + 60000 };
      hits.set(ip, entry);
    }
    entry.count++;
    return entry.count > limit ? sendError(res, 429, 'Biroz kutib, qayta urinib ko‘ring.') : next();
  };
}

app.get('/api/config', (req, res) => res.json({
  botUsername: clean(process.env.TELEGRAM_BOT_USERNAME).replace(/^@/, ''),
  telegramLoginEnabled: Boolean(redirectClient(req)),
}));

app.get('/api/health', route(async (_req, res) => {
  try {
    await sql`SELECT state FROM invitations LIMIT 1`;
    res.json({ status: 'ok', db: 'connected', telegram: Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.JWT_SECRET) });
  } catch (error) {
    logError('health', error);
    sendError(res, 503, 'Database not ready');
  }
}));

async function upsertTelegramUser(tg) {
  const name = clean([tg.first_name, tg.last_name].filter(Boolean).join(' '), 140);
  const username = clean(tg.username, 32);
  const photo = /^https:\/\//i.test(tg.photo_url || '') ? clean(tg.photo_url, 700) : null;
  const [user] = await sql`
    INSERT INTO users (uid, login, telegram_id, telegram_name, telegram_username, telegram_photo_url)
    VALUES (${makeUid()}, ${'telegram_' + tg.id}, ${tg.id}, ${name}, ${username}, ${photo})
    ON CONFLICT (telegram_id) DO UPDATE SET telegram_name = EXCLUDED.telegram_name,
      telegram_username = EXCLUDED.telegram_username, telegram_photo_url = EXCLUDED.telegram_photo_url
    RETURNING *
  `;
  return user;
}

app.post('/api/auth/telegram', rateLimit(30), route(async (req, res) => {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken || !process.env.JWT_SECRET) return sendError(res, 503, 'Telegram bot sozlanmoqda.');
  const tg = verifiedTelegramUser(req.body?.initData, botToken);
  if (!tg) return sendError(res, 401, 'Telegram tasdiqlanmadi. Mini App’ni qayta oching.');
  const user = await upsertTelegramUser(tg);
  res.json({ user: profile(user), token: tokenFor(user) });
}));

// Only return to internal invitation routes after Telegram verifies the browser session.
function loginDestination(path) {
  return typeof path === 'string' && /^\/(?:create\/(?:wedding|love|birthday|event)\/[a-zA-Z0-9_-]{1,10}|mine(?:\/[a-z0-9]{5,10}(?:\/edit)?)?)$/.test(path) ? path : '/';
}

app.get('/api/auth/telegram/start', rateLimit(30), (req, res) => {
  res.set('Cache-Control', 'no-store');
  const clientId = redirectClient(req);
  const next = loginDestination(req.query.next);
  if (!clientId) return sendError(res, 503, 'Telegram orqali kirish sozlanmoqda.');
  if (req.get('host')?.toLowerCase() !== new URL(callbackOrigin).host) {
    return res.redirect(303, callbackOrigin + '/api/auth/telegram/start?next=' + encodeURIComponent(next));
  }
  const state = randomBytes(32).toString('base64url');
  const verifier = randomBytes(32).toString('base64url');
  const signed = jwt.sign({ state, verifier, next }, process.env.JWT_SECRET, {
    algorithm: 'HS256', audience: challengeAudience, expiresIn: '10m',
  });
  res.cookie(webCookie(req, 'taklif_tg_redirect'), signed, { ...cookieOptions(req), maxAge: challengeLifetime });
  const authorization = new URL('https://oauth.telegram.org/auth');
  authorization.search = new URLSearchParams({
    client_id: clientId, redirect_uri: callbackUrl, response_type: 'code', scope: 'openid profile',
    state, code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256',
  }).toString();
  res.redirect(303, authorization.href);
});

app.get('/api/auth/telegram/callback', rateLimit(20), route(async (req, res) => {
  res.set({ 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' });
  const failed = () => res.redirect(303, '/?telegram_login=failed');
  const clientId = redirectClient(req);
  if (!clientId || req.get('host')?.toLowerCase() !== new URL(callbackOrigin).host) return failed();
  const { code, state } = req.query;
  const challenge = readCookie(req, 'taklif_tg_redirect');
  let pending;
  try {
    pending = jwt.verify(challenge, process.env.JWT_SECRET, {
      algorithms: ['HS256'], audience: challengeAudience,
    });
  } catch {
    return failed();
  }
  if (typeof state !== 'string' || state !== pending.state) return failed();
  res.clearCookie(webCookie(req, 'taklif_tg_redirect'), cookieOptions(req));
  if (typeof code !== 'string' || !code || code.length > 4096) return failed();
  try {
    const tokens = await fetch('https://oauth.telegram.org/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: 'Basic ' + Buffer.from(clientId + ':' + telegramClientSecret).toString('base64'),
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code', code, redirect_uri: callbackUrl,
        client_id: clientId, code_verifier: pending.verifier,
      }),
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
    });
    if (!tokens.ok) return failed();
    const { id_token: idToken } = await tokens.json();
    const tg = await verifyTelegramIdentity(idToken, clientId);
    if (!tg) return failed();
    const user = await upsertTelegramUser(tg);
    res.cookie(webCookie(req, 'taklif_session'), tokenFor(user, webAudience), {
      ...cookieOptions(req), maxAge: sessionLifetime,
    });
    return res.redirect(303, loginDestination(pending.next));
  } catch (error) {
    logError('Telegram Login', error);
    return failed();
  }
}));

app.post('/api/auth/web-logout', (req, res) => {
  if (!sameOrigin(req)) return sendError(res, 403, 'So‘rov manzili tasdiqlanmadi.');
  res.clearCookie(webCookie(req, 'taklif_session'), cookieOptions(req));
  res.clearCookie(webCookie(req, 'taklif_tg_redirect'), cookieOptions(req));
  res.json({ success: true });
});

app.get('/api/auth/me', authMiddleware, route(async (req, res) => {
  const [user] = await sql`SELECT * FROM users WHERE id = ${req.user.id} AND telegram_id = ${req.user.telegramId}`;
  if (!user) return sendError(res, 401, 'Sessiya topilmadi.');
  res.json({ user: profile(user) });
}));

app.patch('/api/auth/preferences', authMiddleware, route(async (req, res) => {
  const [user] = await sql`
    UPDATE users SET notify_rsvp = ${req.body?.notifications === true}
    WHERE id = ${req.user.id} AND telegram_id = ${req.user.telegramId}
    RETURNING *
  `;
  if (!user) return sendError(res, 401, 'Sessiya topilmadi.');
  res.json({ user: profile(user) });
}));

app.post('/api/auth/link-legacy', authMiddleware, rateLimit(5), route(async (req, res) => {
  const login = clean(req.body?.login, 50).toLowerCase();
  const password = req.body?.password;
  if (!login || typeof password !== 'string' || password.length > 128) return sendError(res, 400, 'Login va parolni kiriting.');
  const [legacy] = await sql`SELECT id, password_hash FROM users WHERE login = ${login} AND telegram_id IS NULL`;
  if (!legacy?.password_hash || !await bcrypt.compare(password, legacy.password_hash)) {
    return sendError(res, 401, 'Eski login yoki parol tasdiqlanmadi.');
  }
  const linked = await transaction(async (client) => {
    const lock = await client.query('SELECT id FROM users WHERE id = $1 AND telegram_id IS NULL FOR UPDATE', [legacy.id]);
    if (!lock.rowCount) return false;
    await client.query('UPDATE invitations SET user_id = $1 WHERE user_id = $2', [req.user.id, legacy.id]);
    await client.query('UPDATE payments SET user_id = $1 WHERE user_id = $2', [req.user.id, legacy.id]);
    await client.query('UPDATE users SET password_hash = NULL WHERE id = $1', [legacy.id]);
    return true;
  });
  if (!linked) return sendError(res, 409, 'Eski akkaunt avval bog‘langan.');
  res.json({ success: true });
}));

app.get('/api/templates', route(async (req, res) => {
  const category = typeof req.query.category === 'string' ? req.query.category : null;
  const templates = await sql`
    SELECT * FROM templates WHERE is_active = true AND (${category}::text IS NULL OR category = ${category}::text)
    ORDER BY sort_order, id
  `;
  res.json({ templates: templates.map(withTemplatePricing) });
}));

app.get('/api/templates/:id', route(async (req, res) => {
  const [template] = await sql`SELECT * FROM templates WHERE id = ${req.params.id} AND is_active = true`;
  if (!template) return sendError(res, 404, 'Shablon topilmadi.');
  res.json({ template: withTemplatePricing(template) });
}));

app.get('/api/invitations/my', authMiddleware, route(async (req, res) => {
  const invitations = await sql`
    SELECT i.*, (SELECT COUNT(*)::integer FROM responses r WHERE r.invitation_id = i.id) AS response_count
    FROM invitations i WHERE i.user_id = ${req.user.id} AND i.state <> 'deleted'
    ORDER BY i.created_at DESC LIMIT 100
  `;
  res.json({ invitations: invitations.map(item => withInvitationLink(readGift(item))) });
}));

app.get('/api/invitations/by-slug/:slug', route(async (req, res) => {
  const [invitation] = await sql`
    UPDATE invitations SET views = views + 1 WHERE slug = ${req.params.slug} AND state = 'published'
    RETURNING id, uid, template_id, category, data, slug
  `;
  if (!invitation) return sendError(res, 404, 'Taklifnoma topilmadi.');
  res.json({ invitation: withInvitationLink(readGift(invitation, { guest: true })) });
}));

app.get('/api/invitations/:uid', authMiddleware, route(async (req, res) => {
  const [invitation] = await sql`
    SELECT * FROM invitations WHERE uid = ${req.params.uid} AND user_id = ${req.user.id} AND state <> 'deleted'
  `;
  if (!invitation) return sendError(res, 404, 'Taklifnoma topilmadi.');
  res.json({ invitation: withInvitationLink(readGift(invitation, { edit: true })) });
}));

app.put('/api/invitations/:uid', authMiddleware, rateLimit(60), route(async (req, res) => {
  const { uid } = req.params;
  const { templateId, category, data, publish, customSlug } = req.body || {};
  if (!uidPattern.test(uid) || typeof templateId !== 'string') return sendError(res, 400, 'Taklifnoma ma’lumotlari xato.');
  if (category === 'wedding' && data?.cardNumber != null && data.cardNumber !== '' && !validGiftNumber(data.cardNumber)) {
    return sendError(res, 400, 'To‘yona kartasining 16 xonali raqamini tekshiring.');
  }
  const fields = invitationData(category, data, templateId);
  if (!fields) return sendError(res, 400, 'Taklifnoma turi topilmadi.');
  if (typeof publish !== 'boolean') return sendError(res, 400, 'Nashr holati xato.');
  const missing = requiredFields[category].some(key => !fields[key]);
  if (publish && missing) return sendError(res, 400, 'Majburiy maydonlarni to‘ldiring.');
  const fieldIssue = occasionFieldError(templateId, fields);
  if (publish && fieldIssue) return sendError(res, 400, occasionErrors[fieldIssue][0]);
  const [existing] = await sql`SELECT template_id, category FROM invitations WHERE uid = ${uid} AND user_id = ${req.user.id} AND state <> 'deleted'`;
  if ((!existing || existing.template_id !== templateId || existing.category !== category) &&
      !(await sql`SELECT id FROM templates WHERE id = ${templateId} AND category = ${category} AND is_active = true`).length) {
    return sendError(res, 404, 'Shablon topilmadi.');
  }
  const custom = clean(customSlug, 80).toLowerCase();
  if (custom && (custom.length < 3 || custom.length > 60 || !slugPattern.test(custom))) {
    return sendError(res, 400, 'Havola nomida faqat lotin harflari, raqam va chiziqcha bo‘lsin.');
  }
  if (custom && !publish) fields.draftSlug = custom;
  const slug = publish ? (custom || category + '-' + uid) : null;
  const link = invitationLink(slug);
  const state = publish ? 'published' : 'draft';
  const [invitation] = await sql`
    INSERT INTO invitations (uid, user_id, template_id, category, data, slug, link, is_free, state)
    VALUES (${uid}, ${req.user.id}, ${templateId}, ${category}, ${JSON.stringify(storeGift(uid, fields))}, ${slug}, ${link}, true, ${state})
    ON CONFLICT (uid) DO UPDATE SET data = EXCLUDED.data, template_id = EXCLUDED.template_id,
      category = EXCLUDED.category,
      slug = COALESCE(invitations.slug, EXCLUDED.slug),
      link = COALESCE(invitations.link, EXCLUDED.link),
      state = CASE WHEN EXCLUDED.state = 'published' THEN 'published' ELSE invitations.state END
    WHERE invitations.user_id = EXCLUDED.user_id AND invitations.state <> 'deleted'
      AND (invitations.state = 'draft' OR ${!missing && !fieldIssue && (publish || !custom)})
    RETURNING *
  `;
  if (!invitation) return sendError(res, 409, existing
    ? 'Mavjud taklifnomani saqlash uchun barcha majburiy maydonlarni to‘ldiring.'
    : 'Taklifnoma identifikatori band.');
  res.json({ invitation: withInvitationLink(readGift(invitation)) });
}));

app.patch('/api/invitations/:uid', authMiddleware, route(async (req, res) => {
  const state = req.body?.state;
  if (!['archived', 'published', 'deleted'].includes(state)) return sendError(res, 400, 'Holat xato.');
  const [invitation] = await sql`
    UPDATE invitations SET state = ${state},
      data = CASE WHEN ${state} = 'deleted' THEN data - 'giftBox' - 'cardNumber' - 'cardOwner' ELSE data END
    WHERE uid = ${req.params.uid} AND user_id = ${req.user.id} AND state <> 'deleted'
      AND (${state} = 'deleted' OR slug IS NOT NULL)
    RETURNING *
  `;
  if (!invitation) return sendError(res, 404, 'Taklifnoma topilmadi.');
  res.json({ invitation: withInvitationLink(readGift(invitation)) });
}));

app.post('/api/responses', rateLimit(15), route(async (req, res) => {
  const { invitationId, rsvp, guestCount, message, senderName } = req.body || {};
  const name = clean(senderName, 100);
  const note = clean(message, 500);
  if (!Number.isSafeInteger(invitationId) || invitationId <= 0 ||
      (rsvp && !['attending', 'notAttending', 'maybe'].includes(rsvp)) ||
      (!rsvp && !note)) return sendError(res, 400, 'Javobni to‘ldiring.');
  const guests = Math.min(Math.max(parseInt(guestCount, 10) || 1, 1), 50);
  const [result] = await sql`
    WITH saved AS (
      INSERT INTO responses (invitation_id, rsvp, guest_count, message, sender_name)
      SELECT id, ${rsvp || null}, ${guests}, ${note}, ${name}
      FROM invitations WHERE id = ${invitationId} AND state = 'published' AND slug IS NOT NULL
      RETURNING id, invitation_id
    )
    SELECT saved.id, u.telegram_id, u.notify_rsvp, i.category, i.data FROM saved
    JOIN invitations i ON i.id = saved.invitation_id LEFT JOIN users u ON i.user_id = u.id
  `;
  if (!result) return sendError(res, 404, 'Taklifnoma topilmadi.');
  if (result.notify_rsvp && result.telegram_id) {
    const title = invitationTitle(result.category, result.data) || 'Taklifnoma';
    try {
      await telegramMessage(result.telegram_id, title + ' taklifnomasiga yangi javob keldi.');
    } catch (error) {
      logError('Telegram RSVP', error);
    }
  }
  res.status(201).json({ response: { id: result.id } });
}));

app.get('/api/responses/:invitationId', authMiddleware, route(async (req, res) => {
  if (!/^\d{1,10}$/.test(req.params.invitationId)) return sendError(res, 400, 'Taklifnoma identifikatori xato.');
  const [owned] = await sql`
    SELECT id FROM invitations WHERE id::text = ${req.params.invitationId}
    AND user_id = ${req.user.id} AND state <> 'deleted'
  `;
  if (!owned) return sendError(res, 404, 'Taklifnoma topilmadi.');
  const responses = await sql`
    SELECT * FROM responses WHERE invitation_id = ${owned.id} ORDER BY created_at DESC LIMIT 200
  `;
  res.json({ responses });
}));

app.post('/api/telegram/webhook', route(async (req, res) => {
  const expected = Buffer.from(process.env.TELEGRAM_WEBHOOK_SECRET || '');
  const provided = Buffer.from(req.get('X-Telegram-Bot-Api-Secret-Token') || '');
  if (!expected.length || expected.length !== provided.length || !timingSafeEqual(expected, provided)) {
    return sendError(res, 403, 'Ruxsat yo‘q.');
  }
  const message = req.body?.message;
  if (message?.chat?.type === 'private') {
    const command = typeof message.text === 'string' ? message.text.trim().split(/[\s@]/)[0] : '';
    const open = [{ text: 'Ilovani ochish', web_app: { url: publicInvitationOrigin + '/' } }];
    if (command === '/start') {
      await telegramMessage(message.chat.id,
        'Assalomu alaykum! 💌\n\nTaklifnomachi’ga xush kelibsiz!\nTaklifnoma yaratish uchun quyidagi tugmani bosib ilovani oching.',
        [open]);
    } else if (command === '/help') {
      const mine = [{ text: 'Taklifnomalarim', web_app: { url: publicInvitationOrigin + '/mine' } }];
      await telegramMessage(message.chat.id,
        'Taklifnomani yarating, havolani ulashing va javoblarni kuzating.', [open, mine]);
    }
    if (command === '/id') await telegramMessage(message.chat.id, 'Telegram ID: ' + message.from.id);
  }
  res.sendStatus(200);
}));
app.post('/api/admin/telegram/configure', adminMiddleware, route(async (_req, res) => {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret || !publicInvitationOrigin.startsWith('https://')) return sendError(res, 503, 'Bot webhook sozlamalari yetishmayapti.');
  await telegramCall('setWebhook', { url: publicInvitationOrigin + '/api/telegram/webhook', secret_token: secret, allowed_updates: ['message'] });
  await telegramCall('setChatMenuButton', { menu_button: { type: 'web_app', text: 'Ilovani ochish', web_app: { url: publicInvitationOrigin } } });
  await telegramCall('setMyCommands', { commands: [
    { command: 'start', description: 'Taklifnomachi’ni ochish' },
    { command: 'help', description: 'Yordam' },
    { command: 'id', description: 'Telegram ID’ni ko‘rish' },
  ] });
  res.json({ success: true });
}));

app.get('/api/admin/templates', adminMiddleware, async (req, res) => {
  try { res.json({ templates: await sql`SELECT * FROM templates ORDER BY sort_order` }); }
  catch (e) { logError('adminTpl', e); res.status(500).json({ error: 'Server xatosi' }); }
});

app.post('/api/admin/templates', adminMiddleware, async (req, res) => {
  try {
    const b = req.body;
    if (!b.id || !b.category || !b.name_uz) return res.status(400).json({ error: 'id, category, name_uz kerak' });
    const r = await sql`
      INSERT INTO templates (id, category, name_uz, name_ru, tag_uz, tag_ru, is_free, price, bg_style, accent_color, text_color, decoration, sample_data, sort_order)
      VALUES (${b.id}, ${b.category}, ${b.name_uz}, ${b.name_ru||''}, ${b.tag_uz||''}, ${b.tag_ru||''},
        ${b.is_free !== false}, ${b.price||0}, ${b.bg_style||''}, ${b.accent_color||'#fff'}, ${b.text_color||'#000'},
        ${b.decoration||''}, ${JSON.stringify(b.sample_data||{})}, ${b.sort_order||0})
      RETURNING *`;
    res.json({ template: r[0] });
  } catch (e) { logError('adminTplCreate', e); res.status(500).json({ error: 'Server xatosi' }); }
});

app.put('/api/admin/templates/:id', adminMiddleware, async (req, res) => {
  try {
    const b = req.body;
    const r = await sql`
      UPDATE templates SET
        name_uz = COALESCE(${b.name_uz}, name_uz), name_ru = COALESCE(${b.name_ru}, name_ru),
        tag_uz = COALESCE(${b.tag_uz}, tag_uz), tag_ru = COALESCE(${b.tag_ru}, tag_ru),
        is_free = COALESCE(${b.is_free}, is_free), price = COALESCE(${b.price}, price),
        bg_style = COALESCE(${b.bg_style}, bg_style), accent_color = COALESCE(${b.accent_color}, accent_color),
        text_color = COALESCE(${b.text_color}, text_color), decoration = COALESCE(${b.decoration}, decoration),
        sample_data = COALESCE(${b.sample_data ? JSON.stringify(b.sample_data) : null}, sample_data),
        sort_order = COALESCE(${b.sort_order}, sort_order), is_active = COALESCE(${b.is_active}, is_active)
      WHERE id = ${req.params.id} RETURNING *`;
    if (r.length === 0) return res.status(404).json({ error: 'Topilmadi' });
    res.json({ template: r[0] });
  } catch (e) { logError('adminTplUpdate', e); res.status(500).json({ error: 'Server xatosi' }); }
});

app.delete('/api/admin/templates/:id', adminMiddleware, async (req, res) => {
  try { await sql`DELETE FROM templates WHERE id = ${req.params.id}`; res.json({ success: true }); }
  catch (e) { logError('adminTplDel', e); res.status(500).json({ error: 'Server xatosi' }); }
});

app.get('/api/admin/stats', adminMiddleware, async (req, res) => {
  try {
    const [u, i, r] = await Promise.all([
      sql`SELECT COUNT(*) as c FROM users`,
      sql`SELECT COUNT(*) as c FROM invitations`,
      sql`SELECT COUNT(*) as c FROM responses`,
    ]);
    res.json({ users:+u[0].c, invitations:+i[0].c, responses:+r[0].c });
  } catch (e) { logError('adminStats', e); res.status(500).json({ error: 'Server xatosi' }); }
});

app.get('/api/admin/users', adminMiddleware, async (req, res) => {
  try { res.json({ users: await sql`SELECT id, uid, login, telegram_id, created_at FROM users ORDER BY created_at DESC LIMIT 100` }); }
  catch (e) { logError('adminUsers', e); res.status(500).json({ error: 'Server xatosi' }); }
});

app.get('/api/admin/invitations', adminMiddleware, async (req, res) => {
  try {
    const r = await sql`
      SELECT i.*, u.login as user_login, t.name_uz as template_name,
        (SELECT COUNT(*) FROM responses r WHERE r.invitation_id = i.id) as response_count
      FROM invitations i LEFT JOIN users u ON i.user_id = u.id LEFT JOIN templates t ON i.template_id = t.id
      ORDER BY i.created_at DESC LIMIT 100`;
    res.json({ invitations: r.map(item => readGift(item)) });
  } catch (e) { logError('adminInv', e); res.status(500).json({ error: 'Server xatosi' }); }
});


function escapeHtml(value) {
  const escapes = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value || '').replace(/[&<>"']/g, char => escapes[char]);
}

app.get('/v/:slug', route(async (req, res) => {
  const [entry] = await sql`
    SELECT category, data, slug, template_id FROM invitations WHERE slug = ${req.params.slug} AND state = 'published'
  `;
  let html = await readFile(path.join(dist, 'index.html'), 'utf8');
  if (!entry) return res.status(404).type('html').send(html);
  const title = escapeHtml((invitationTitle(entry.category, entry.data) || 'Taklifnoma') + ' | Taklifnomachi');
  const link = escapeHtml(invitationLink(entry.slug));
  const image = escapeHtml(publicInvitationOrigin + coverFor(entry.template_id));
  const description = 'Raqamli taklifnomani oching.';
  const tags = [
    '<title>' + title + '</title>',
    '<meta name="description" content="' + description + '">',
    '<meta name="robots" content="noindex,nofollow">',
    '<meta property="og:type" content="website">',
    '<meta property="og:title" content="' + title + '">',
    '<meta property="og:description" content="' + description + '">',
    '<meta property="og:url" content="' + link + '">',
    '<meta property="og:image" content="' + image + '">',
    '<meta name="twitter:card" content="summary_large_image">',
  ].join('\n');
  html = html.replace(/<title>[^<]*<\/title>/i, '')
    .replace(/<meta\s+(?:property="og:[^"]+"|name="(?:twitter:[^"]+|description)")[^>]*>/gi, '')
    .replace(/<script[^>]+telegram\.org\/js\/telegram-web-app\.js[^>]*><\/script>/i, '')
    .replace('</head>', () => tags + '\n</head>');
  res.set('Cache-Control', 'no-store');
  res.type('html').send(html);
}));

app.use('/api', (_req, res) => sendError(res, 404, 'Manzil topilmadi.'));
app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
app.use((error, _req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.code === '23505') return sendError(res, 409, 'Bu nom band. Boshqa nom tanlang.');
  if (error.status === 400 || error.status === 413) return sendError(res, error.status, 'So‘rov ma’lumotlarini tekshiring.');
  logError('API', error);
  return sendError(res, 500, 'Server xatosi. Qayta urinib ko‘ring.');
});

export default app;
