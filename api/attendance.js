const { getDb } = require('../lib/db');
const { sendJson, methodNotAllowed, requireSameOrigin, readBody, handleError } = require('../lib/http');
const { requireRole } = require('../lib/auth');

module.exports = async function attendance(req, res) {
  try {
    const user = await requireRole(req, res, ['admin', 'teacher', 'student']);
    if (!user) return;
    if (['POST', 'PATCH'].includes(req.method) && !requireSameOrigin(req, res)) return;
    const db = getDb();

    if (req.method === 'GET') {
      const date = String(req.query?.date || '');
      const params = [];
      let where = '';
      if (user.role === 'student') { where = "WHERE a.student_id = ? AND a.approval_status = 'Approved'"; params.push(user.student_id || 0); }
      else if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) { where = 'WHERE a.attendance_date = ?'; params.push(date); }
      const [rows] = await db.execute(
        `SELECT a.attendance_id, a.student_id, s.full_name, a.attendance_date, a.status, a.note,
                a.approval_status, a.reviewed_at, a.updated_at, reviewer.display_name AS reviewer_name
         FROM attendance a JOIN students s ON s.student_id = a.student_id
         LEFT JOIN users reviewer ON reviewer.user_id = a.reviewed_by ${where}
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
      const indiaToday = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
      if (!Number.isSafeInteger(studentId) || studentId < 1) return sendJson(res, 400, { error: 'Choose a student.' });
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return sendJson(res, 400, { error: 'Choose a valid attendance date.' });
      if (date > indiaToday) return sendJson(res, 400, { error: 'Attendance cannot be marked for a future date.' });
      if (!['Present', 'Absent', 'Late', 'Excused'].includes(status)) return sendJson(res, 400, { error: 'Choose a valid attendance status.' });
      if (note && note.length > 250) return sendJson(res, 400, { error: 'Attendance note must be 250 characters or fewer.' });
      const approval = user.role === 'teacher' && date < indiaToday ? 'Pending' : 'Approved';
      await db.execute(
        `INSERT INTO attendance (student_id, attendance_date, status, note, marked_by, approval_status, reviewed_by, reviewed_at)
         VALUES (?, ?, ?, ?, ?, ?, NULL, NULL)
         ON DUPLICATE KEY UPDATE status = VALUES(status), note = VALUES(note), marked_by = VALUES(marked_by),
           approval_status = VALUES(approval_status), reviewed_by = NULL, reviewed_at = NULL`,
        [studentId, date, status, note, user.user_id, approval],
      );
      if (approval === 'Approved') await refreshAttendancePercent(db, studentId);
      return sendJson(res, 200, { ok: true, approval_status: approval });
    }

    if (req.method === 'PATCH') {
      if (user.role !== 'admin') return sendJson(res, 403, { error: 'Only Admin can approve or reject backdated attendance.' });
      const body = await readBody(req);
      const attendanceId = Number(body.attendance_id);
      const decision = String(body.approval_status || '');
      if (!Number.isSafeInteger(attendanceId) || attendanceId < 1) return sendJson(res, 400, { error: 'Choose a valid attendance record.' });
      if (!['Approved', 'Rejected'].includes(decision)) return sendJson(res, 400, { error: 'Choose approve or reject.' });
      const [result] = await db.execute(
        `UPDATE attendance SET approval_status = ?, reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP
         WHERE attendance_id = ? AND approval_status = 'Pending'`, [decision, user.user_id, attendanceId],
      );
      if (!result.affectedRows) return sendJson(res, 409, { error: 'This attendance entry is no longer pending review.' });
      const [rows] = await db.execute('SELECT student_id FROM attendance WHERE attendance_id = ? LIMIT 1', [attendanceId]);
      if (decision === 'Approved' && rows.length) await refreshAttendancePercent(db, rows[0].student_id);
      return sendJson(res, 200, { ok: true });
    }

    return methodNotAllowed(res, ['GET', 'POST', 'PATCH']);
  } catch (error) { return handleError(res, error); }
};

async function refreshAttendancePercent(db, studentId) {
  const [[summary]] = await db.execute(
    `SELECT ROUND(100 * SUM(status IN ('Present','Late')) / COUNT(*)) AS attendance_percent
     FROM attendance WHERE student_id = ? AND approval_status = 'Approved'`, [studentId],
  );
  await db.execute('UPDATE students SET attendance_percent = ? WHERE student_id = ?', [summary.attendance_percent, studentId]);
}
