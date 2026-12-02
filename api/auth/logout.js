const { sendJson, methodNotAllowed, requireSameOrigin } = require('../../lib/http');
const { clearSessionCookie } = require('../../lib/auth');

module.exports = async function logout(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  if (!requireSameOrigin(req, res)) return;
  clearSessionCookie(res);
  return sendJson(res, 200, { ok: true });
};
