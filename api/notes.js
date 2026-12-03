const { getDb } = require('../lib/db');
const { sendJson, methodNotAllowed, requireSameOrigin, readBody, handleError } = require('../lib/http');
const { requireRole } = require('../lib/auth');

const MAX_FILE_BYTES = 2 * 1024 * 1024;
const SAFE_TYPES = new Set(['application/pdf', 'text/plain', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.openxmlformats-officedocument.presentationml.presentation']);

module.exports = async function notes(req, res) {
  try {
    const user = await requireRole(req, res, ['admin', 'teacher', 'student']);
    if (!user) return;
    if (req.method === 'POST' && !requireSameOrigin(req, res)) return;
    const db = getDb();

    if (req.method === 'GET' && req.query?.download) {
      const id = Number(req.query.download);
      if (!Number.isSafeInteger(id) || id < 1) return sendJson(res, 400, { error: 'Choose a valid note.' });
      const [rows] = await db.execute('SELECT file_name, mime_type, file_data FROM study_notes WHERE note_id = ? LIMIT 1', [id]);
      if (!rows.length) return sendJson(res, 404, { error: 'Study note not found.' });
      const fileName = String(rows[0].file_name).replace(/[\r\n"\\]/g, '_');
      res.statusCode = 200;
      res.setHeader('Content-Type', rows[0].mime_type);
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'no-store');
      return res.end(rows[0].file_data);
    }

    if (req.method === 'GET') {
      const [rows] = await db.execute(
        `SELECT n.note_id, n.title, n.subject, n.file_name, n.file_size, n.created_at, u.display_name AS teacher_name
         FROM study_notes n LEFT JOIN users u ON u.user_id = n.uploaded_by ORDER BY n.created_at DESC LIMIT 300`,
      );
      return sendJson(res, 200, { notes: rows });
    }

    if (req.method === 'POST') {
      if (!['admin', 'teacher'].includes(user.role)) return sendJson(res, 403, { error: 'Only Teachers or Admin can upload study notes.' });
      const body = await readBody(req, 3_000_000);
      const title = String(body.title || '').trim();
      const subject = String(body.subject || '').trim();
      const fileName = String(body.file_name || '').replace(/[\r\n"\\/]/g, '_').trim();
      const mimeType = String(body.mime_type || '');
      const encoded = String(body.file_data || '');
      if (!title || title.length > 120 || !subject || subject.length > 100) return sendJson(res, 400, { error: 'Enter a title and subject.' });
      if (!fileName || fileName.length > 180 || !SAFE_TYPES.has(mimeType)) return sendJson(res, 400, { error: 'Upload a PDF, text, DOCX, or PPTX file.' });
      if (!/^[A-Za-z0-9+/]*={0,2}$/.test(encoded)) return sendJson(res, 400, { error: 'The selected file could not be read.' });
      const data = Buffer.from(encoded, 'base64');
      if (!data.length || data.length > MAX_FILE_BYTES) return sendJson(res, 400, { error: 'Keep each study note file under 2 MB.' });
      await db.execute(
        'INSERT INTO study_notes (title, subject, file_name, mime_type, file_size, file_data, uploaded_by) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [title, subject, fileName, mimeType, data.length, data, user.user_id],
      );
      return sendJson(res, 201, { ok: true });
    }

    return methodNotAllowed(res, ['GET', 'POST']);
  } catch (error) { return handleError(res, error); }
};
