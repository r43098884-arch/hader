const Event = require('../models/Event');
const { AppError } = require('../middleware/errorHandler');

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function formatEvent(doc) {
  const registeredCount = doc.registeredCount || 0;
  const availableSeats = Math.max(0, doc.capacity - registeredCount);
  const eventTime = new Date(doc.date).getTime();

  return {
    id: String(doc._id),
    title: doc.title,
    description: doc.description,
    date: doc.date,
    location: doc.location,
    capacity: doc.capacity,
    registeredCount,
    availableSeats,
    isFull: availableSeats === 0,
    isPast: eventTime <= Date.now(),
    createdAt: doc.createdAt
  };
}

async function getUpcomingEvents(req, res, next) {
  try {
    const query = { date: { $gt: new Date() } };
    const searchText = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    if (searchText) {
      const pattern = new RegExp(escapeRegex(searchText), 'i');
      query.$or = [{ title: pattern }, { location: pattern }];
    }

    const events = await Event.find(query).sort({ date: 1 }).lean();
    return res.json({
      events: events.map(formatEvent)
    });
  } catch (err) {
    return next(err);
  }
}

async function getEventById(req, res, next) {
  try {
    const event = await Event.findById(req.params.id).lean();
    if (!event) {
      throw new AppError('الفعالية المطلوبة غير موجودة.', 404);
    }

    return res.json({
      event: formatEvent(event)
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  formatEvent,
  getUpcomingEvents,
  getEventById
};
