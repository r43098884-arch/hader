const mongoose = require('mongoose');

const registrationSchema = new mongoose.Schema(
  {
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: [true, 'معرّف الفعالية مطلوب']
    },
    name: {
      type: String,
      required: [true, 'الاسم الكامل مطلوب'],
      trim: true,
      minlength: [2, 'الاسم الكامل يجب أن لا يقل عن حرفين'],
      maxlength: [120, 'الاسم الكامل يجب أن لا يتجاوز 120 حرفاً']
    },
    email: {
      type: String,
      required: [true, 'البريد الإلكتروني مطلوب'],
      trim: true,
      lowercase: true,
      maxlength: [254, 'البريد الإلكتروني طويل جداً'],
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'صيغة البريد الإلكتروني غير صحيحة']
    },
    phone: {
      type: String,
      required: [true, 'رقم الجوال مطلوب'],
      trim: true,
      minlength: [7, 'رقم الجوال يجب أن لا يقل عن 7 أرقام'],
      maxlength: [20, 'رقم الجوال يجب أن لا يتجاوز 20 خانة']
    },
    code: {
      type: String,
      required: [true, 'رمز التأكيد مطلوب'],
      unique: true,
      trim: true,
      uppercase: true
    },
    createdAt: {
      type: Date,
      default: Date.now,
      immutable: true
    }
  },
  {
    versionKey: false
  }
);

registrationSchema.index({ eventId: 1, email: 1 }, { unique: true });
registrationSchema.index({ eventId: 1, createdAt: -1 });

module.exports = mongoose.model('Registration', registrationSchema);
