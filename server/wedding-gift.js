import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'node:crypto';
import { giftDetails, withoutGift } from '../shared/wedding-gift.js';

// Use a dedicated, versioned subkey. Installations can pin a separate stable
// WEDDING_GIFT_SECRET before rotating the login secret.
function key(secret) {
  return hkdfSync('sha256', secret, '', 'taklifnomachi/wedding-gift/v1', 32);
}

export function storeGift(uid, fields) {
  const rest = withoutGift(fields);
  const gift = giftDetails(fields);
  if (!gift.cardNumber) return rest;
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(process.env.WEDDING_GIFT_SECRET || process.env.JWT_SECRET), iv);
  cipher.setAAD(Buffer.from(uid));
  const body = Buffer.concat([cipher.update(JSON.stringify(gift), 'utf8'), cipher.final()]);
  return { ...rest, giftBox: Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64') };
}

// Only expose the number on an individual owner's edit or published guest page.
export function readGift(invitation, { edit = false, guest = false } = {}) {
  const { data, uid, category, ...other } = invitation;
  const result = { ...other, category, data: withoutGift(data) };
  if (!guest) result.uid = uid;
  if ((!edit && !guest) || category !== 'wedding' || !data?.giftBox) return result;
  const box = Buffer.from(data.giftBox, 'base64');
  for (const secret of new Set([process.env.WEDDING_GIFT_SECRET, process.env.JWT_SECRET].filter(Boolean))) {
    try {
      const decipher = createDecipheriv('aes-256-gcm', key(secret), box.subarray(0, 12));
      decipher.setAAD(Buffer.from(uid));
      decipher.setAuthTag(box.subarray(12, 28));
      const decoded = Buffer.concat([decipher.update(box.subarray(28)), decipher.final()]);
      Object.assign(result.data, giftDetails(JSON.parse(decoded.toString('utf8'))));
      return result;
    } catch { /* Try the previous key during key migration. */ }
  }
  if (edit) throw new Error('Wedding gift key unavailable');
  return result;
}
