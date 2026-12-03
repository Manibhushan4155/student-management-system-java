const { getDb } = require('../lib/db');
const { sendJson, methodNotAllowed, requireSameOrigin, readBody, handleError } = require('../lib/http');
const { requireRole } = require('../lib/auth');

module.exports = async function attendance(req, res) {
  try {
    const user = await requireRole(req, res, ['admin', 'teacher', 'student']);
    if (!user) return;
    if (req.method === 'POST' && !requireSameOrigin(req, res)) return;
    const db = getDb();

    if (req.method === 'GET') {
      const date = String(req.query?.date || '');
      const params = [];
      let where = '';
      if (user.role === 'student') { where = 'WHERE a.student_id = ?'; params.push(user.student_id || 0); }
      else if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) { where = 'WHERE a.attendance_date = ?'; params.push(date); }
      const [rows] = await db.execute(
        `SELECT a.attendance_id, a.student_id, s.full_name, a.attendance_date, a.status, a.note, a.updated_at
         FROM attendance a JOIN students s ON s.student_id = a.student_id ${where}
         ORDER BY a.attendance_date DESC, s.full_name LIMIT 1000`, params,
      );
      return sendJson(res, 200, { attendance: rows });
    }

    if (req.method === 'POST') {
      if (!['admin', 'teacher'].includes(user.role)) return sendJson(res, 403, { error: 'Only Teachers or Admin can mark attendance.' });
      const body = await readBody(req);
      const studentId = Number(body.student_id);
      const date = String(body.attendance_date || '');
      const status = String(body.status || '');
      const note = String(body.note || '').trim() || null;
      if (!Number.isSafeInteger(studentId) || studentId < 1) return sendJson(res, 400, { error: 'Choose a student.' });
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return sendJson(res, 400, { error: 'Choose a valid attendance date.' });
      if (!['Present', 'Absent', 'Late', 'Excused'].includes(status)) return sendJson(res, 400, { error: 'Choose a valid attendance status.' });
      if (note && note.length > 250) return sendJson(res, 400, { error: 'Attendance note must be 250 characters or fewer.' });
      await db.execute(
        `INSERT INTO attendance (student_id, attendance_date, status, note, marked_by)
         VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE status = VALUES(status), note = VALUES(note), marked_by = VALUES(marked_by)`,
        [studentId, date, status, note, user.user_id],
      );
      const [[summary]] = await db.execute(
        `SELECT ROUND(100 * SUM(status IN ('Present','Late')) / COUNT(*)) AS attendance_percent
         FROM attendance WHERE student_id = ?`, [studentId],
      );
      await db.execute('UPDATE students SET attendance_percent = ? WHERE student_id = ?', [summary.attendance_percent, studentId]);
      return sendJson(res, 200, { ok: true });
    }

    return methodNotAllowed(res, ['GET', 'POST']);
  } catch (error) { return handleError(res, error); }
};
