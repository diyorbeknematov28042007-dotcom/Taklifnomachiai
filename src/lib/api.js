let token = '';
const memory = new Map();

export const storage = {
  get(key) {
    try { return memory.get(key) ?? window.localStorage.getItem(key); }
    catch { return memory.get(key); }
  },
  set(key, value) {
    try { window.localStorage.setItem(key, value); memory.delete(key); return true; }
    catch { memory.set(key, value); return false; }
  },
  remove(key) {
    memory.delete(key);
    try { window.localStorage.removeItem(key); } catch {}
  },
};

export async function request(path, method = 'GET', body) {
  const headers = { ...(token && { Authorization: 'Bearer ' + token }) };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const offline = storage.get('tkn_lang') === 'ru'
    ? 'Соединение прервано. Проверьте интернет и повторите попытку.'
    : 'Aloqa uzildi. Internetni tekshirib, qayta urinib ko‘ring.';
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  let response, result;
  try {
    response = await fetch('/api' + path, {
      method, headers, credentials: 'same-origin', body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
    result = await response.json();
  } catch {
    throw new Error(offline);
  } finally {
    clearTimeout(timeout);
  }
  if (!response.ok || !result) {
    const error = new Error(result?.error || offline);
    error.status = response.status;
    throw error;
  }
  return result;
}

export async function signIn(initData) {
  const result = await request('/auth/telegram', 'POST', { initData });
  token = result.token;
  return result.user;
}

export const getTemplates = category => request('/templates' + (category ? '?category=' + encodeURIComponent(category) : ''));
export const getTemplate = id => request('/templates/' + encodeURIComponent(id));
export const getInvitation = uid => request('/invitations/' + encodeURIComponent(uid));
export const getInvitations = () => request('/invitations/my');
export const viewInvitation = slug => request('/invitations/by-slug/' + encodeURIComponent(slug));
export const getResponses = id => request('/responses/' + encodeURIComponent(id));
export const sendResponse = body => request('/responses', 'POST', body);
export const saveInvitation = (uid, body) => request('/invitations/' + encodeURIComponent(uid), 'PUT', body);
export const changeState = (uid, state) => request('/invitations/' + encodeURIComponent(uid), 'PATCH', { state });
