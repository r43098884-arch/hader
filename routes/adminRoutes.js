const express = require('express');
const rateLimit = require('express-rate-limit');
const {
  login,
  logout,
  getSessionStatus,
  getAllEvents,
  createEvent,
  updateEvent,
  deleteEvent,
  getEventRegistrations
} = require('../controllers/adminController');
const { requireAdmin } = require('../middleware/auth');
const { validateObjectId, validateEventPayload } = require('../middleware/validate');

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 1000 : 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'تم تجاوز عدد محاولات تسجيل الدخول المسموحة. يرجى الانتظار 15 دقيقة.'
  }
});

router.post('/login', loginLimiter, login);
router.post('/logout', logout);
router.get('/session', getSessionStatus);

router.use(requireAdmin);

router.get('/events', getAllEvents);
router.post('/events', validateEventPayload(false), createEvent);
router.put('/events/:id', validateObjectId('id'), validateEventPayload(true), updateEvent);
router.delete('/events/:id', validateObjectId('id'), deleteEvent);
router.get('/events/:id/registrations', validateObjectId('id'), getEventRegistrations);

module.exports = router;
