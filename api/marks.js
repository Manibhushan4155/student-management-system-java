const { getDb } = require('../lib/db');
const { sendJson, methodNotAllowed, requireSameOrigin, readBody, handleError } = require('../lib/http');
const { requireRole } = require('../lib/auth');

module.exports = async function marks(req, res) {
  try {
    const user = await requireRole(req, res, ['admin', 'teacher', 'student']);
    if (!user) return;
    if (['POST', 'DELETE'].includes(req.method) && !requireSameOrigin(req, res)) return;
    const db = getDb();

    if (req.method === 'GET') {
      const params = [];
      let where = '';
      if (user.role === 'student') {
        where = 'WHERE m.student_id = ?';
        params.push(user.student_id || 0);
      } else if (req.query?.student_id) {
        const id = Number(req.query.student_id);
        if (!Number.isSafeInteger(id) || id < 1) return sendJson(res, 400, { error: 'A valid student_id is required.' });
        where = 'WHERE m.student_id = ?';
        params.push(id);
      }
      const [rows] = await db.execute(
        `SELECT m.mark_id, m.student_id, s.full_name, sub.subject_name, m.assessment_name,
                m.semester, m.marks_obtained, m.max_marks, m.updated_at
         FROM marks m JOIN students s ON s.student_id = m.student_id
         JOIN subjects sub ON sub.subject_id = m.subject_id ${where}
         ORDER BY s.full_name, m.semester, sub.subject_name, m.assessment_name`,
        params,
      );
      return sendJson(res, 200, { marks: rows });
    }

    if (req.method === 'POST') {
      if (!['admin', 'teacher'].includes(user.role)) return sendJson(res, 403, { error: 'Only Admin or Teacher can add marks.' });
      const body = await readBody(req);
      const studentId = Number(body.student_id);
      const subject = String(body.subject_name || '').trim();
      const assessment = String(body.assessment_name || '').trim();
      const semester = Number(body.semester);
      const marksObtained = Number(body.marks_obtained);
      const maxMarks = Number(body.max_marks);
      if (!Number.isSafeInteger(studentId) || studentId < 1) return sendJson(res, 400, { error: 'Choose a student.' });
      if (!subject || subject.length > 100 || !assessment || assessment.length > 100) return sendJson(res, 400, { error: 'Enter a subject and assessment name.' });
      if (!Number.isInteger(semester) || semester < 1 || semester > 8) return sendJson(res, 400, { error: 'Semester must be from 1 to 8.' });
      if (!Number.isFinite(maxMarks) || maxMarks <= 0 || !Number.isFinite(marksObtained) || marksObtained < 0 || marksObtained > maxMarks) return sendJson(res, 400, { error: 'Marks must be between zero and the maximum marks.' });

      const connection = await db.getConnection();
      try {
        await connection.beginTransaction();
        await connection.execute('INSERT IGNORE INTO subjects (subject_name) VALUES (?)', [subject]);
        const [[subjectRow]] = await connection.execute('SELECT subject_id FROM subjects WHERE subject_name = ? LIMIT 1', [subject]);
        await connection.execute(
          `INSERT INTO marks (student_id, subject_id, assessment_name, semester, marks_obtained, max_marks, updated_by)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE marks_obtained = VALUES(marks_obtained), max_marks = VALUES(max_marks),
             updated_by = VALUES(updated_by), updated_at = CURRENT_TIMESTAMP`,
          [studentId, subjectRow.subject_id, assessment, semester, marksObtained, maxMarks, user.user_id],
        );
        await connection.commit();
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally { connection.release(); }
      return sendJson(res, 201, { ok: true });
    }

    if (req.method === 'DELETE') {
      if (user.role !== 'admin') return sendJson(res, 403, { error: 'Only Admin can remove a mark record.' });
      const id = Number(req.query?.mark_id);
      if (!Number.isSafeInteger(id) || id < 1) return sendJson(res, 400, { error: 'A valid mark_id is required.' });
      const [result] = await db.execute('DELETE FROM marks WHERE mark_id = ?', [id]);
      if (!result.affectedRows) return sendJson(res, 404, { error: 'Mark record not found.' });
      return sendJson(res, 200, { ok: true });
    }

    return methodNotAllowed(res, ['GET', 'POST', 'DELETE']);
  } catch (error) {
    if (error.code === 'ER_NO_REFERENCED_ROW_2') return sendJson(res, 404, { error: 'Student record not found.' });
    return handleError(res, error);
  }
};
