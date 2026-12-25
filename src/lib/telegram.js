export const telegram = window.Telegram?.WebApp;

export function shareInTelegram(link) {
  const target = 'https://t.me/share/url?url=' + encodeURIComponent(link);
  if (telegram?.initData && telegram.openTelegramLink) telegram.openTelegramLink(target);
  else window.open(target, '_blank', 'noopener,noreferrer');
}

export function openWebLink(link) {
  if (telegram?.initData && telegram.openLink) telegram.openLink(link);
  else window.open(link, '_blank', 'noopener,noreferrer');
}

export function canRequestMessages() {
  return !!telegram?.isVersionAtLeast?.('6.9') && typeof telegram.requestWriteAccess === 'function';
}
