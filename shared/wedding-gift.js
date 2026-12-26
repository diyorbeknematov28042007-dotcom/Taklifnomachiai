// These are receiving details for a public wedding invitation. Never request
// an expiry date, security code, PIN, or payment credentials.
export function giftDigits(value) {
  return typeof value === 'string' ? value.replace(/[\s-]/g, '') : '';
}

export function validGiftNumber(value) {
  const digits = giftDigits(value);
  return /^\d{16}$/.test(digits) && !/^(\d)\1+$/.test(digits);
}

export function formatGiftNumber(value) {
  return giftDigits(value).replace(/(\d{4})(?=\d)/g, '$1 ');
}

export function withoutGift(data) {
  if (!data) return data;
  const { cardNumber, cardOwner, giftBox, ...other } = data;
  return other;
}

export function giftDetails(data) {
  if (!validGiftNumber(data?.cardNumber)) return {};
  const owner = typeof data.cardOwner === 'string' ? data.cardOwner.trim().replace(/\s+/g, ' ').slice(0,48) : '';
  return { cardNumber: giftDigits(data.cardNumber), ...(owner && { cardOwner: owner }) };
}
