const crypto = require('crypto');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const { AppError } = require('../middleware/errorHandler');
const { formatEvent } = require('./eventController');

function generateConfirmationCode() {
  const token = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `HDR-${token}`;
}

async function createRegistrationWithUniqueCode(payload) {
  const maxAttempts = 3;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      const registration = await Registration.create({
        ...payload,
        code: generateConfirmationCode()
      });
      return registration;
    } catch (err) {
      const isCodeCollision =
        err && err.code === 11000 && err.keyPattern && Object.prototype.hasOwnProperty.call(err.keyPattern, 'code');
      if (isCodeCollision && attempt < maxAttempts - 1) {
        continue;
      }
      throw err;
    }
  }
  throw new AppError('تعذر إنشاء رمز التأكيد، يرجى المحاولة مرة أخرى.', 500);
}

async function registerForEvent(req, res, next) {
  const eventId = req.params.id;
  const { name, email, phone } = req.validatedRegistration;
  let seatReserved = false;

  try {
    const existingEvent = await Event.findById(eventId).lean();
    if (!existingEvent) {
      throw new AppError('الفعالية المطلوبة غير موجودة.', 404);
    }

    if (new Date(existingEvent.date).getTime() <= Date.now()) {
      throw new AppError('عذراً، لا يمكن التسجيل في فعالية انتهى موعدها.', 400);
    }

    const duplicate = await Registration.findOne({ eventId, email }).lean();
    if (duplicate) {
      throw new AppError('هذا البريد الإلكتروني مسجل مسبقاً في هذه الفعالية.', 409);
    }

    // Atomic seat reservation: guarantees only one concurrent request can claim the last seat.
    const now = new Date();
    const updatedEvent = await Event.findOneAndUpdate(
      {
        _id: eventId,
        date: { $gt: now },
        $expr: { $lt: ['$registeredCount', '$capacity'] }
      },
      { $inc: { registeredCount: 1 } },
      { new: true }
    );

    if (!updatedEvent) {
      const latestEvent = await Event.findById(eventId).lean();
      if (!latestEvent) {
        throw new AppError('الفعالية المطلوبة غير موجودة.', 404);
      }
      if (new Date(latestEvent.date).getTime() <= Date.now()) {
        throw new AppError('عذراً، لا يمكن التسجيل في فعالية انتهى موعدها.', 400);
      }
      throw new AppError('عذراً، اكتمل العدد ولا توجد مقاعد متاحة في هذه الفعالية.', 409);
    }

    seatReserved = true;

    const registration = await createRegistrationWithUniqueCode({
      eventId,
      name,
      email,
      phone
    });

    return res.status(201).json({
      message: 'تم تسجيلك في الفعالية بنجاح.',
      registration: {
        id: String(registration._id),
        code: registration.code,
        name: registration.name,
        email: registration.email,
        phone: registration.phone,
        createdAt: registration.createdAt
      },
      event: formatEvent(updatedEvent)
    });
  } catch (err) {
    if (seatReserved) {
      await Event.updateOne(
        { _id: eventId, registeredCount: { $gt: 0 } },
        { $inc: { registeredCount: -1 } }
      ).catch((rollbackErr) => {
        console.error('Seat rollback failed:', rollbackErr);
      });
    }

    if (err && err.code === 11000) {
      return next(new AppError('هذا البريد الإلكتروني مسجل مسبقاً في هذه الفعالية.', 409));
    }

    return next(err);
  }
}

module.exports = { registerForEvent };
