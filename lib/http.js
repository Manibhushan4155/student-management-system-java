function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

function methodNotAllowed(res, allowed) {
  res.setHeader('Allow', allowed.join(', '));
  sendJson(res, 405, { error: 'Method not allowed.' });
}

function requireSameOrigin(req, res) {
  const origin = req.headers.origin;
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  const proto = forwardedProto || (req.socket?.encrypted ? 'https' : 'http');
  if (origin && host && origin === `${proto}://${host}`) return true;
  sendJson(res, 403, { error: 'This request could not be verified. Refresh the page and try again.' });
  return false;
}

function readBody(req, maxBytes = 100_000) {
  if (req.body && typeof req.body === 'object') return Promise.resolve(req.body);
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > maxBytes) reject(new Error('Request body is too large.'));
    });
    req.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}); }
      catch { reject(new Error('Request body must be valid JSON.')); }
    });
    req.on('error', reject);
  });
}

function handleError(res, error) {
  console.error(error);
  const message = error.message?.startsWith('MySQL is not configured.')
    ? error.message
    : 'The request could not be completed. Check the database connection and try again.';
  sendJson(res, 500, { error: message });
}

module.exports = { sendJson, methodNotAllowed, requireSameOrigin, readBody, handleError };
