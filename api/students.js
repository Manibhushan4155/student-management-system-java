const { getDb } = require('../lib/db');
const { sendJson, methodNotAllowed, requireSameOrigin, readBody, handleError } = require('../lib/http');
const { requireRole } = require('../lib/auth');

const SELECT_STUDENTS = `SELECT s.student_id, s.full_name, s.course, s.academic_year,
  s.date_of_birth, s.gender, s.phone, s.guardian_name, s.guardian_phone, s.address, s.admission_date,
  s.gpa, s.attendance_percent, s.enrollment_status, s.created_at, s.updated_at
  FROM students s`;
const SELECT_TEACHER_STUDENTS = `SELECT s.student_id, s.full_name, s.course, s.academic_year
  FROM students s`;

function validOptionalNumber(value, min, max) {
  if (value === '' || value == null) return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= min && number <= max ? number : undefined;
}

function validateRecord(body) {
  const id = Number(body.student_id);
  const fullName = String(body.full_name || '').trim();
  const course = String(body.course || '').trim();
  const academicYear = Number(body.academic_year || 1);
  const gpa = validOptionalNumber(body.gpa, 0, 10);
  const attendance = validOptionalNumber(body.attendance_percent, 0, 100);
  const status = body.enrollment_status || 'Active';
  const dateOfBirth = body.date_of_birth || null;
  const gender = String(body.gender || '').trim() || null;
  const phone = String(body.phone || '').trim() || null;
  const guardianName = String(body.guardian_name || '').trim() || null;
  const guardianPhone = String(body.guardian_phone || '').trim() || null;
  const address = String(body.address || '').trim() || null;
  const admissionDate = body.admission_date || null;
  if (!Number.isSafeInteger(id) || id < 1) return { error: 'Student ID must be a positive whole number.' };
  if (!fullName || fullName.length > 100 || !course || course.length > 100) return { error: 'Enter a name and course (up to 100 characters each).' };
  if (!Number.isInteger(academicYear) || academicYear < 1 || academicYear > 4) return { error: 'Academic year must be from 1 to 4.' };
  if (gpa === undefined) return { error: 'GPA must be between 0 and 10.' };
  if (attendance === undefined) return { error: 'Attendance must be between 0 and 100.' };
  if (!['Active', 'Inactive', 'Probation'].includes(status)) return { error: 'Choose a valid enrollment status.' };
  if (gender && gender.length > 30) return { error: 'Gender must be 30 characters or fewer.' };
  if (phone && phone.length > 30 || guardianPhone && guardianPhone.length > 30) return { error: 'Phone numbers must be 30 characters or fewer.' };
  if (guardianName && guardianName.length > 100 || address && address.length > 500) return { error: 'Guardian name or address is too long.' };
  for (const date of [dateOfBirth, admissionDate]) if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: 'Enter dates in a valid format.' };
  return { record: { id, fullName, course, academicYear, gpa, attendance, status, dateOfBirth, gender, phone, guardianName, guardianPhone, address, admissionDate } };
}

module.exports = async function students(req, res) {
  try {
    const user = await requireRole(req, res, ['admin', 'teacher', 'student']);
    if (!user) return;
    if (['POST', 'PATCH', 'DELETE'].includes(req.method) && !requireSameOrigin(req, res)) return;
    const db = getDb();

    if (req.method === 'GET') {
      const sql = user.role === 'student'
        ? `${SELECT_STUDENTS} WHERE s.student_id = ? ORDER BY s.full_name`
        : user.role === 'teacher'
          ? `${SELECT_TEACHER_STUDENTS} ORDER BY s.full_name`
          : `${SELECT_STUDENTS} ORDER BY s.full_name`;
      const [rows] = user.role === 'student'
        ? await db.execute(sql, [user.student_id || 0])
        : await db.execute(sql);
      return sendJson(res, 200, { students: rows });
    }

    if (req.method === 'POST' || req.method === 'PATCH') {
      if (user.role !== 'admin') return sendJson(res, 403, { error: 'Only Admin can create or edit student records. Teachers can add marks only.' });
      const body = await readBody(req);
      const validated = validateRecord(body);
      if (validated.error) return sendJson(res, 400, { error: validated.error });
      const s = validated.record;
      if (req.method === 'POST') {
        await db.execute(
          `INSERT INTO students (student_id, full_name, course, academic_year, gpa, attendance_percent, enrollment_status,
             date_of_birth, gender, phone, guardian_name, guardian_phone, address, admission_date)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [s.id, s.fullName, s.course, s.academicYear, s.gpa, s.attendance, s.status, s.dateOfBirth, s.gender, s.phone, s.guardianName, s.guardianPhone, s.address, s.admissionDate],
        );
        return sendJson(res, 201, { ok: true, student_id: s.id });
      }

      await db.execute(
        `UPDATE students SET full_name = ?, course = ?, academic_year = ?, gpa = ?,
         attendance_percent = ?, enrollment_status = ?, date_of_birth = ?, gender = ?, phone = ?,
         guardian_name = ?, guardian_phone = ?, address = ?, admission_date = ? WHERE student_id = ?`,
        [s.fullName, s.course, s.academicYear, s.gpa, s.attendance, s.status, s.dateOfBirth, s.gender, s.phone, s.guardianName, s.guardianPhone, s.address, s.admissionDate, s.id],
      );
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'DELETE') {
      if (user.role !== 'admin') return sendJson(res, 403, { error: 'Only Admin can remove a student record.' });
      const id = Number(req.query?.student_id);
      if (!Number.isSafeInteger(id) || id < 1) return sendJson(res, 400, { error: 'A valid student_id is required.' });
      const connection = await db.getConnection();
      let result;
      try {
        await connection.beginTransaction();
        await connection.execute('UPDATE users SET is_active = 0, session_version = session_version + 1, student_id = NULL WHERE student_id = ?', [id]);
        [result] = await connection.execute('DELETE FROM students WHERE student_id = ?', [id]);
        if (!result.affectedRows) { await connection.rollback(); return sendJson(res, 404, { error: 'Student record not found.' }); }
        await connection.commit();
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally { connection.release(); }
      return sendJson(res, 200, { ok: true });
    }

    return methodNotAllowed(res, ['GET', 'POST', 'PATCH', 'DELETE']);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return sendJson(res, 409, { error: 'That Student ID is already in use.' });
    if (error.code === 'ER_NO_REFERENCED_ROW_2') return sendJson(res, 409, { error: 'Remove or unlink the student account before deleting this record.' });
    return handleError(res, error);
  }
};
