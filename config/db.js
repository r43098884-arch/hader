require('dotenv').config();

const mongoose = require('mongoose');

async function connectDB(uri = process.env.MONGODB_URI, options = {}) {
  if (!uri) {
    throw new Error('متغير البيئة MONGODB_URI غير مضبوط. يرجى تحديده في ملف .env أو متغيرات البيئة.');
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
    ...options
  });
  return mongoose.connection;
}

async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

module.exports = { connectDB, disconnectDB };
