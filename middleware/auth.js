const crypto = require('crypto');

function verifyAdminPassword(inputPassword) {
  const configuredPassword = process.env.ADMIN_PASSWORD;
  if (!configuredPassword || typeof inputPassword !== 'string' || inputPassword.length === 0) {
    return false;
  }

  const inputDigest = crypto.createHash('sha256').update(inputPassword, 'utf8').digest();
  const expectedDigest = crypto.createHash('sha256').update(configuredPassword, 'utf8').digest();

  return crypto.timingSafeEqual(inputDigest, expectedDigest);
}

function requireAdmin(req, res, next) {
  if (req.session && req.session.isAdmin === true) {
    return next();
  }

  return res.status(401).json({
    error: 'غير مصرح لك بالوصول. يرجى تسجيل الدخول كمسؤول أولاً.'
  });
}

module.exports = { verifyAdminPassword, requireAdmin };
