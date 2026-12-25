import { createRemoteJWKSet, jwtVerify } from 'jose';

const issuer = 'https://oauth.telegram.org';
const telegramKeys = createRemoteJWKSet(new URL(issuer + '/.well-known/jwks.json'), { timeoutDuration: 4500 });

export async function verifyWidgetUser(idToken, clientId, nonce, { keys = telegramKeys, now = new Date() } = {}) {
  if (typeof idToken !== 'string' || idToken.length > 12000 || !clientId || !nonce) return null;
  try {
    const { payload } = await jwtVerify(idToken, keys, {
      issuer,
      audience: clientId,
      algorithms: ['RS256', 'ES256', 'EdDSA', 'ES256K'],
      requiredClaims: ['sub', 'iat', 'exp', 'nonce', 'id'],
      maxTokenAge: '10 minutes',
      currentDate: now,
      clockTolerance: 15,
    });
    if (payload.nonce !== nonce) return null;
    const id = typeof payload.id === 'string' && /^\d+$/.test(payload.id) ? Number(payload.id) : payload.id;
    if (!Number.isSafeInteger(id) || id <= 0) return null;
    return {
      id,
      first_name: payload.name || payload.given_name || '',
      last_name: payload.name ? '' : payload.family_name || '',
      username: payload.preferred_username,
      photo_url: payload.picture,
    };
  } catch (error) {
    if (['ERR_JWKS_TIMEOUT', 'ERR_JWKS_INVALID', 'ERR_JOSE_GENERIC'].includes(error?.code)
      || error instanceof TypeError) throw error;
    return null;
  }
}
