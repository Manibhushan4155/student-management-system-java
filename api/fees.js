const { getDb } = require('../lib/db');
const { sendJson, methodNotAllowed, requireSameOrigin, readBody, handleError } = require('../lib/http');
const { requireRole } = require('../lib/auth');

module.exports = async function fees(req, res) {
  try {
    const user = await requireRole(req, res, ['admin', 'student']);
    if (!user) return;
    if (['POST', 'PATCH'].includes(req.method) && !requireSameOrigin(req, res)) return;
    const db = getDb();

    if (req.method === 'GET') {
      const [rows] = user.role === 'admin'
        ? await db.execute(
          `SELECT f.fee_id, f.student_id, s.full_name, f.fee_title, f.amount, f.due_date,
                  f.status, f.payment_method, f.reference_note, f.created_at, f.updated_at
           FROM fee_invoices f JOIN students s ON s.student_id = f.student_id
           ORDER BY f.created_at DESC, s.full_name`,
        )
        : await db.execute(
          `SELECT f.fee_id, f.student_id, s.full_name, f.fee_title, f.amount, f.due_date,
                  f.status, f.payment_method, f.reference_note, f.created_at, f.updated_at
           FROM fee_invoices f JOIN students s ON s.student_id = f.student_id
           WHERE f.student_id = ? ORDER BY f.created_at DESC`,
          [user.student_id || 0],
        );
      return sendJson(res, 200, { fees: rows });
    }

    if (req.method === 'POST') {
      const body = await readBody(req);
      if (user.role === 'admin') {
        const studentId = Number(body.student_id);
        const title = String(body.fee_title || '').trim();
        const amount = Number(body.amount);
        const dueDate = body.due_date ? String(body.due_date) : null;
        if (!Number.isSafeInteger(studentId) || studentId < 1) return sendJson(res, 400, { error: 'Choose a student.' });
        if (!title || title.length > 100) return sendJson(res, 400, { error: 'Enter a fee name up to 100 characters.' });
        if (!Number.isFinite(amount) || amount <= 0 || amount > 10000000) return sendJson(res, 400, { error: 'Enter a valid fee amount.' });
        if (dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) return sendJson(res, 400, { error: 'Choose a valid due date.' });
        const [students] = await db.execute('SELECT student_id FROM students WHERE student_id = ? LIMIT 1', [studentId]);
        if (!students.length) return sendJson(res, 404, { error: 'Student record not found.' });
        const [result] = await db.execute(
          'INSERT INTO fee_invoices (student_id, fee_title, amount, due_date) VALUES (?, ?, ?, ?)',
          [studentId, title, amount, dueDate],
        );
        return sendJson(res, 201, { fee_id: result.insertId });
      }

      const feeId = Number(body.fee_id);
      const paymentMethod = String(body.payment_method || '');
      if (!Number.isSafeInteger(feeId) || feeId < 1) return sendJson(res, 400, { error: 'Choose a valid fee.' });
      if (!['UPI Demo', 'Bank Demo'].includes(paymentMethod)) return sendJson(res, 400, { error: 'Choose one of the demo payment methods.' });
      const note = String(body.reference_note || '').trim();
      if (note.length > 100) return sendJson(res, 400, { error: 'Reference note must be 100 characters or less.' });
      const [result] = await db.execute(
        `UPDATE fee_invoices SET status = 'Submitted', payment_method = ?, reference_note = ?, updated_at = CURRENT_TIMESTAMP
         WHERE fee_id = ? AND student_id = ? AND status = 'Due'`,
        [paymentMethod, note || null, feeId, user.student_id || 0],
      );
      if (!result.affectedRows) return sendJson(res, 409, { error: 'This fee is not available to submit. Refresh the page and check its status.' });
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'PATCH') {
      if (user.role !== 'admin') return sendJson(res, 403, { error: 'Only Admin can review a submitted demo fee.' });
      const body = await readBody(req);
      const feeId = Number(body.fee_id);
      const status = String(body.status || '');
      if (!Number.isSafeInteger(feeId) || feeId < 1) return sendJson(res, 400, { error: 'Choose a valid fee.' });
      if (!['Due', 'Verified'].includes(status)) return sendJson(res, 400, { error: 'Choose a valid demo fee status.' });
      const [result] = await db.execute(
        'UPDATE fee_invoices SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE fee_id = ?',
        [status, feeId],
      );
      if (!result.affectedRows) return sendJson(res, 404, { error: 'Fee record not found.' });
      return sendJson(res, 200, { ok: true });
    }

    return methodNotAllowed(res, ['GET', 'POST', 'PATCH']);
  } catch (error) { return handleError(res, error); }
};
