const { getDb } = require('../../lib/db');
const { sendJson, methodNotAllowed, requireSameOrigin, readBody, handleError } = require('../../lib/http');
const { verifyPassword, setSessionCookie, ensureBootstrapAdmin } = require('../../lib/auth');

module.exports = async function login(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  if (!requireSameOrigin(req, res)) return;
  try {
    await ensureBootstrapAdmin();
    const body = await readBody(req);
    const role = String(body.role || '').trim().toLowerCase();
    const email = String(body.email || '').trim().toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    if (!['admin', 'teacher', 'student'].includes(role)) return sendJson(res, 400, { error: 'Choose Admin, Teacher, or Student.' });
    if (!email || !password || email.length > 190 || password.length > 128) {
      return sendJson(res, 400, { error: 'Enter a valid email and password.' });
    }

    const [rows] = await getDb().execute(
      'SELECT user_id, email, password_salt, password_hash, role, display_name, student_id, is_active, session_version FROM users WHERE email = ? LIMIT 1',
      [email],
    );
    const user = rows[0];
    const valid = await verifyPassword(password, user?.password_salt, user?.password_hash);
    if (!user || !valid || !user.is_active || user.role !== role) return sendJson(res, 401, { error: 'The account type, email, or password does not match.' });

    setSessionCookie(res, user.user_id, user.session_version);
    return sendJson(res, 200, { user: { id: user.user_id, email: user.email, displayName: user.display_name, role: user.role, studentId: user.student_id } });
  } catch (error) { return handleError(res, error); }
};
