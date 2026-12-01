const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'عنوان الفعالية مطلوب'],
      trim: true,
      minlength: [3, 'عنوان الفعالية يجب أن لا يقل عن 3 أحرف'],
      maxlength: [150, 'عنوان الفعالية يجب أن لا يتجاوز 150 حرفاً']
    },
    description: {
      type: String,
      required: [true, 'وصف الفعالية مطلوب'],
      trim: true,
      minlength: [10, 'وصف الفعالية يجب أن لا يقل عن 10 أحرف'],
      maxlength: [3000, 'وصف الفعالية يجب أن لا يتجاوز 3000 حرف']
    },
    date: {
      type: Date,
      required: [true, 'تاريخ الفعالية ووقتها مطلوبان']
    },
    location: {
      type: String,
      required: [true, 'موقع الفعالية مطلوب'],
      trim: true,
      minlength: [2, 'موقع الفعالية يجب أن لا يقل عن حرفين'],
      maxlength: [200, 'موقع الفعالية يجب أن لا يتجاوز 200 حرف']
    },
    capacity: {
      type: Number,
      required: [true, 'السعة الاستيعابية مطلوبة'],
      min: [1, 'السعة الاستيعابية يجب أن تكون 1 على الأقل'],
      max: [100000, 'السعة الاستيعابية تتجاوز الحد المسموح'],
      validate: {
        validator: Number.isInteger,
        message: 'السعة الاستيعابية يجب أن تكون عدداً صحيحاً'
      }
    },
    registeredCount: {
      type: Number,
      default: 0,
      min: [0, 'عدد المسجلين لا يمكن أن يكون سالباً']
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

eventSchema.index({ date: 1 });

eventSchema.virtual('availableSeats').get(function getAvailableSeats() {
  return Math.max(0, this.capacity - (this.registeredCount || 0));
});

module.exports = mongoose.model('Event', eventSchema);
