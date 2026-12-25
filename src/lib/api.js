let token = '';
const memory = new Map();

export const storage = {
  get(key) {
    try { return window.localStorage.getItem(key) ?? memory.get(key); }
    catch { return memory.get(key); }
  },
  set(key, value) {
    try { window.localStorage.setItem(key, value); }
    catch { memory.set(key, value); }
  },
  remove(key) {
    memory.delete(key);
    try { window.localStorage.removeItem(key); } catch {}
  },
};

export async function request(path, method = 'GET', body) {
  const headers = { ...(token && { Authorization: 'Bearer ' + token }) };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch('/api' + path, {
    method, headers, credentials: 'same-origin', body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'Server bilan aloqa uzildi.');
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
