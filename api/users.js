const { getDb } = require('../lib/db');
const { sendJson, methodNotAllowed, requireSameOrigin, readBody, handleError } = require('../lib/http');
const { requireRole, hashPassword } = require('../lib/auth');

module.exports = async function users(req, res) {
  try {
    const admin = await requireRole(req, res, ['admin']);
    if (!admin) return;
    if (['POST', 'PATCH'].includes(req.method) && !requireSameOrigin(req, res)) return;
    const db = getDb();

    if (req.method === 'GET') {
      const [rows] = await db.execute(
        `SELECT u.user_id, u.email, u.role,
                COALESCE(u.display_name, s.full_name) AS display_name, u.student_id, u.is_active, u.created_at,
                s.full_name AS student_name
         FROM users u LEFT JOIN students s ON s.student_id = u.student_id
         ORDER BY u.created_at DESC`,
      );
      return sendJson(res, 200, { users: rows });
    }

    if (req.method === 'POST') {
      const body = await readBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const role = String(body.role || '');
      const displayName = String(body.display_name || '').trim();
      const password = typeof body.password === 'string' ? body.password : '';
      const studentId = body.student_id === '' || body.student_id == null ? null : Number(body.student_id);
      if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 190) return sendJson(res, 400, { error: 'Enter a valid email address.' });
      if (!['teacher', 'student'].includes(role)) return sendJson(res, 400, { error: 'Choose Teacher or Student for a new account.' });
      if (role === 'teacher' && (!displayName || displayName.length > 100)) return sendJson(res, 400, { error: 'Enter the Teacher name (up to 100 characters).' });
      if (password.length < 12 || password.length > 128) return sendJson(res, 400, { error: 'Set a temporary password of 12 to 128 characters.' });
      if (role === 'student' && (!Number.isSafeInteger(studentId) || studentId < 1)) return sendJson(res, 400, { error: 'Choose the student record linked to this login.' });
      if (role === 'teacher' && studentId !== null) return sendJson(res, 400, { error: 'Teacher accounts are not linked to a student record.' });

      if (studentId !== null) {
        const [students] = await db.execute('SELECT student_id FROM students WHERE student_id = ? LIMIT 1', [studentId]);
        if (!students.length) return sendJson(res, 404, { error: 'That student record was not found.' });
      }
      const credentials = await hashPassword(password);
      const [result] = await db.execute(
        'INSERT INTO users (email, display_name, password_salt, password_hash, role, student_id) VALUES (?, ?, ?, ?, ?, ?)',
        [email, role === 'teacher' ? displayName : null, credentials.salt, credentials.hash, role, studentId],
      );
      return sendJson(res, 201, { user: { id: result.insertId, email, displayName: role === 'teacher' ? displayName : null, role, studentId } });
    }

    if (req.method === 'PATCH') {
      const body = await readBody(req);
      const id = Number(body.user_id);
      if (!Number.isSafeInteger(id) || id < 1) return sendJson(res, 400, { error: 'Choose a valid account.' });
      const [rows] = await db.execute('SELECT user_id, role FROM users WHERE user_id = ? LIMIT 1', [id]);
      if (!rows.length) return sendJson(res, 404, { error: 'Account not found.' });
      if (rows[0].role === 'admin') return sendJson(res, 403, { error: 'Admin account changes must be made in Vercel settings.' });
      if (typeof body.is_active === 'boolean') await db.execute('UPDATE users SET is_active = ?, session_version = session_version + 1 WHERE user_id = ?', [body.is_active ? 1 : 0, id]);
      if (body.password !== undefined) {
        if (typeof body.password !== 'string' || body.password.length < 12 || body.password.length > 128) return sendJson(res, 400, { error: 'Set a password of 12 to 128 characters.' });
        const credentials = await hashPassword(body.password);
        await db.execute('UPDATE users SET password_salt = ?, password_hash = ?, session_version = session_version + 1 WHERE user_id = ?', [credentials.salt, credentials.hash, id]);
      }
      return sendJson(res, 200, { ok: true });
    }

    return methodNotAllowed(res, ['GET', 'POST', 'PATCH']);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return sendJson(res, 409, { error: 'An account already uses this email or student record.' });
    return handleError(res, error);
  }
};
