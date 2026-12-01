const express = require('express');
const rateLimit = require('express-rate-limit');
const { getUpcomingEvents, getEventById } = require('../controllers/eventController');
const { registerForEvent } = require('../controllers/registrationController');
const { validateObjectId, validateRegistrationPayload } = require('../middleware/validate');

const router = express.Router();

const registrationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 1000 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'تم تجاوز الحد المسموح من محاولات التسجيل. يرجى المحاولة بعد قليل.'
  }
});

router.get('/', getUpcomingEvents);
router.get('/:id', validateObjectId('id'), getEventById);
router.post(
  '/:id/register',
  registrationLimiter,
  validateObjectId('id'),
  validateRegistrationPayload,
  registerForEvent
);

module.exports = router;
