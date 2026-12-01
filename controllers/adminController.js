const Event = require('../models/Event');
const Registration = require('../models/Registration');
const { verifyAdminPassword } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');
const { formatEvent } = require('./eventController');

async function login(req, res, next) {
  try {
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    if (!password) {
      return res.status(400).json({ error: 'يرجى إدخال كلمة المرور.' });
    }

    if (!verifyAdminPassword(password)) {
      return res.status(401).json({ error: 'كلمة المرور غير صحيحة.' });
    }

    return req.session.regenerate((regenErr) => {
      if (regenErr) {
        return next(regenErr);
      }
      req.session.isAdmin = true;
      return req.session.save((saveErr) => {
        if (saveErr) {
          return next(saveErr);
        }
        return res.json({ message: 'تم تسجيل الدخول بنجاح.' });
      });
    });
  } catch (err) {
    return next(err);
  }
}

function logout(req, res, next) {
  if (!req.session) {
    res.clearCookie('hader.sid');
    return res.json({ message: 'تم تسجيل الخروج بنجاح.' });
  }

  return req.session.destroy((err) => {
    if (err) {
      return next(err);
    }
    res.clearCookie('hader.sid');
    return res.json({ message: 'تم تسجيل الخروج بنجاح.' });
  });
}

function getSessionStatus(req, res) {
  const authenticated = Boolean(req.session && req.session.isAdmin === true);
  return res.json({ authenticated });
}

async function getAllEvents(req, res, next) {
  try {
    const events = await Event.find({}).sort({ date: 1 }).lean();
    return res.json({
      events: events.map(formatEvent)
    });
  } catch (err) {
    return next(err);
  }
}

async function createEvent(req, res, next) {
  try {
    const event = await Event.create(req.validatedEvent);
    return res.status(201).json({
      message: 'تم إنشاء الفعالية بنجاح.',
      event: formatEvent(event)
    });
  } catch (err) {
    return next(err);
  }
}

async function updateEvent(req, res, next) {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      throw new AppError('الفعالية المطلوبة غير موجودة.', 404);
    }

    const { title, description, location, date, capacity } = req.validatedEvent;
    if (capacity < event.registeredCount) {
      throw new AppError(
        `لا يمكن تقليل السعة الاستيعابية عن عدد المسجلين الحاليين (${event.registeredCount}).`,
        400
      );
    }

    event.title = title;
    event.description = description;
    event.location = location;
    event.date = date;
    event.capacity = capacity;

    await event.save();

    return res.json({
      message: 'تم تحديث بيانات الفعالية بنجاح.',
      event: formatEvent(event)
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteEvent(req, res, next) {
  try {
    const event = await Event.findByIdAndDelete(req.params.id);
    if (!event) {
      throw new AppError('الفعالية المطلوبة غير موجودة.', 404);
    }

    await Registration.deleteMany({ eventId: event._id });

    return res.json({
      message: 'تم حذف الفعالية وجميع التسجيلات المرتبطة بها بنجاح.'
    });
  } catch (err) {
    return next(err);
  }
}

async function getEventRegistrations(req, res, next) {
  try {
    const event = await Event.findById(req.params.id).lean();
    if (!event) {
      throw new AppError('الفعالية المطلوبة غير موجودة.', 404);
    }

    const registrations = await Registration.find({ eventId: event._id })
      .sort({ createdAt: -1 })
      .lean();

    return res.json({
      event: formatEvent(event),
      registrations: registrations.map((reg) => ({
        id: String(reg._id),
        name: reg.name,
        email: reg.email,
        phone: reg.phone,
        code: reg.code,
        createdAt: reg.createdAt
      }))
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  login,
  logout,
  getSessionStatus,
  getAllEvents,
  createEvent,
  updateEvent,
  deleteEvent,
  getEventRegistrations
};
