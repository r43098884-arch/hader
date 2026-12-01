class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    this.name = 'AppError';
  }
}

function notFoundHandler(req, res) {
  res.status(404).json({
    error: 'نقطة النهاية المطلوبة غير موجودة.'
  });
}

function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ error: err.message });
  }

  if (err && err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((item) => item.message);
    return res.status(400).json({
      error: messages[0] || 'البيانات المدخلة غير صالحة.',
      details: messages
    });
  }

  if (err && err.name === 'CastError') {
    return res.status(400).json({
      error: 'صيغة المعرّف أو القيمة المدخلة غير صالحة.'
    });
  }

  if (err && err.code === 11000) {
    return res.status(409).json({
      error: 'هذا السجل مسجل مسبقاً.'
    });
  }

  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'تنسيق بيانات الطلب غير صالح.'
    });
  }

  console.error('Unhandled error:', err);
  return res.status(500).json({
    error: 'حدث خطأ داخلي في الخادم. يرجى المحاولة لاحقاً.'
  });
}

module.exports = { AppError, notFoundHandler, errorHandler };
