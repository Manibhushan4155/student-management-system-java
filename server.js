const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = __dirname;
const routes = {
  '/api/auth/login': require('./api/auth/login'),
  '/api/auth/logout': require('./api/auth/logout'),
  '/api/auth/me': require('./api/auth/me'),
  '/api/auth/password': require('./api/auth/password'),
  '/api/users': require('./api/users'),
  '/api/students': require('./api/students'),
  '/api/marks': require('./api/marks'),
  '/api/fees': require('./api/fees'),
  '/api/attendance': require('./api/attendance'),
  '/api/notes': require('./api/notes'),
};
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml' };

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const route = routes[url.pathname];
  if (route) {
    req.query = Object.fromEntries(url.searchParams.entries());
    try { await route(req, res); }
    catch (error) { console.error(error); if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'application/json' }); if (!res.writableEnded) res.end(JSON.stringify({ error: 'The request could not be completed.' })); }
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD', 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method not allowed.');
    return;
  }

  const pathname = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
  const file = path.resolve(root, `.${pathname}`);
  if (!file.startsWith(`${root}${path.sep}`)) {
    res.writeHead(404); res.end('Not found.'); return;
  }
  fs.readFile(file, (error, content) => {
    if (error) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Not found.'); return; }
    res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' });
    res.end(req.method === 'HEAD' ? undefined : content);
  });
});

const port = Number(process.env.PORT || 3000);
server.listen(port, () => console.log(`CampusDesk is running at http://localhost:${port}`));
