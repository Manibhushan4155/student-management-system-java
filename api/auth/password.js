const { getDb } = require('../../lib/db');
const { sendJson, methodNotAllowed, requireSameOrigin, readBody, handleError } = require('../../lib/http');
const { getCurrentUser, validPassword, verifyPassword, hashPassword, setSessionCookie } = require('../../lib/auth');

module.exports = async function changePassword(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  if (!requireSameOrigin(req, res)) return;
  try {
    const user = await getCurrentUser(req);
    if (!user) return sendJson(res, 401, { error: 'Please sign in to continue.' });

    const body = await readBody(req);
    const currentPassword = typeof body.current_password === 'string' ? body.current_password : '';
    const newPassword = typeof body.new_password === 'string' ? body.new_password : '';
    const confirmPassword = typeof body.confirm_password === 'string' ? body.confirm_password : '';
    if (!currentPassword) return sendJson(res, 400, { error: 'Enter your current password.' });
    if (!validPassword(newPassword)) return sendJson(res, 400, { error: 'New password must be 12 to 128 characters.' });
    if (newPassword !== confirmPassword) return sendJson(res, 400, { error: 'The new passwords do not match.' });
    if (newPassword === currentPassword) return sendJson(res, 400, { error: 'Choose a password different from your current one.' });

    const db = getDb();
    const [rows] = await db.execute(
      'SELECT password_salt, password_hash, session_version FROM users WHERE user_id = ? AND is_active = 1 LIMIT 1',
      [user.user_id],
    );
    const account = rows[0];
    if (!account || Number(account.session_version) !== Number(user.session_version)) {
      return sendJson(res, 401, { error: 'Your session changed. Sign in again and retry.' });
    }
    if (!(await verifyPassword(currentPassword, account.password_salt, account.password_hash))) {
      return sendJson(res, 403, { error: 'Your current password is incorrect.' });
    }

    const credentials = await hashPassword(newPassword);
    const [result] = await db.execute(
      `UPDATE users SET password_salt = ?, password_hash = ?, session_version = session_version + 1
       WHERE user_id = ? AND session_version = ? AND is_active = 1`,
      [credentials.salt, credentials.hash, user.user_id, account.session_version],
    );
    if (!result.affectedRows) return sendJson(res, 409, { error: 'Your session changed. Sign in again and retry.' });

    setSessionCookie(res, user.user_id, Number(account.session_version) + 1);
    return sendJson(res, 200, { ok: true, message: 'Password updated. Other signed-in sessions were ended.' });
  } catch (error) { return handleError(res, error); }
};
