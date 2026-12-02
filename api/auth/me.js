const { sendJson, methodNotAllowed, handleError } = require('../../lib/http');
const { getCurrentUser } = require('../../lib/auth');

module.exports = async function me(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);
  try {
    const user = await getCurrentUser(req);
    if (!user) return sendJson(res, 401, { error: 'Please sign in to continue.' });
    return sendJson(res, 200, { user: { id: user.user_id, email: user.email, displayName: user.display_name, role: user.role, studentId: user.student_id } });
  } catch (error) { return handleError(res, error); }
};
