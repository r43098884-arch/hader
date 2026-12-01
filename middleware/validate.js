const mongoose = require('mongoose');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_ALLOWED_REGEX = /^[+\d\s()-]{7,20}$/;

function validateObjectId(paramName = 'id') {
  return (req, res, next) => {
    const id = req.params[paramName];
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'معرّف الفعالية غير صالح.'
      });
    }
    return next();
  };
}

function validateRegistrationPayload(req, res, next) {
  const errors = [];
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const phone = typeof req.body.phone === 'string' ? req.body.phone.trim() : '';

  if (!name || name.length < 2) {
    errors.push('الاسم الكامل مطلوب ويجب أن لا يقل عن حرفين.');
  } else if (name.length > 120) {
    errors.push('الاسم الكامل يجب أن لا يتجاوز 120 حرفاً.');
  }

  if (!email) {
    errors.push('البريد الإلكتروني مطلوب.');
  } else if (!EMAIL_REGEX.test(email) || email.length > 254) {
    errors.push('يرجى إدخال بريد إلكتروني صحيح.');
  }

  const digitsOnly = phone.replace(/\D/g, '');
  if (!phone) {
    errors.push('رقم الجوال مطلوب.');
  } else if (!PHONE_ALLOWED_REGEX.test(phone) || digitsOnly.length < 7 || digitsOnly.length > 15) {
    errors.push('يرجى إدخال رقم جوال صحيح (من 7 إلى 15 رقماً).');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: errors[0],
      details: errors
    });
  }

  req.validatedRegistration = { name, email, phone };
  return next();
}

function validateEventPayload(isUpdate = false) {
  return (req, res, next) => {
    const errors = [];
    const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
    const description = typeof req.body.description === 'string' ? req.body.description.trim() : '';
    const location = typeof req.body.location === 'string' ? req.body.location.trim() : '';
    const rawDate = req.body.date;
    const rawCapacity = req.body.capacity;

    if (!title || title.length < 3) {
      errors.push('عنوان الفعالية مطلوب ويجب أن لا يقل عن 3 أحرف.');
    } else if (title.length > 150) {
      errors.push('عنوان الفعالية يجب أن لا يتجاوز 150 حرفاً.');
    }

    if (!description || description.length < 10) {
      errors.push('وصف الفعالية مطلوب ويجب أن لا يقل عن 10 أحرف.');
    } else if (description.length > 3000) {
      errors.push('وصف الفعالية يجب أن لا يتجاوز 3000 حرف.');
    }

    if (!location || location.length < 2) {
      errors.push('موقع الفعالية مطلوب ويجب أن لا يقل عن حرفين.');
    } else if (location.length > 200) {
      errors.push('موقع الفعالية يجب أن لا يتجاوز 200 حرف.');
    }

    const parsedDate = rawDate ? new Date(rawDate) : null;
    if (!parsedDate || Number.isNaN(parsedDate.getTime())) {
      errors.push('يرجى إدخال تاريخ ووقت صحيحين للفعالية.');
    } else if (!isUpdate && parsedDate.getTime() <= Date.now()) {
      errors.push('تاريخ الفعالية يجب أن يكون في المستقبل.');
    }

    const capacityNum = Number(rawCapacity);
    if (
      rawCapacity === undefined ||
      rawCapacity === null ||
      rawCapacity === '' ||
      !Number.isInteger(capacityNum) ||
      capacityNum < 1
    ) {
      errors.push('السعة الاستيعابية يجب أن تكون عدداً صحيحاً لا يقل عن 1.');
    } else if (capacityNum > 100000) {
      errors.push('السعة الاستيعابية تتجاوز الحد المسموح.');
    }

    if (errors.length > 0) {
      return res.status(400).json({
        error: errors[0],
        details: errors
      });
    }

    req.validatedEvent = {
      title,
      description,
      location,
      date: parsedDate,
      capacity: capacityNum
    };

    return next();
  };
}

module.exports = {
  validateObjectId,
  validateRegistrationPayload,
  validateEventPayload
};
