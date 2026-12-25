import app from '../server.js';

export default function handler(req, res) {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api/index') {
    const route = url.searchParams.get('_route');
    if (!route || !/^\/(?:api|v)\/[A-Za-z0-9/_-]+$/.test(route)) {
      return res.status(404).end();
    }
    url.searchParams.delete('_route');
    req.url = route + url.search;
  }
  return app(req, res);
}
