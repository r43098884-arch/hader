require('dotenv').config();

const path = require('path');
const express = require('express');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const helmet = require('helmet');

const { connectDB } = require('./config/db');
const { sanitizeInput } = require('./middleware/sanitize');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const eventRoutes = require('./routes/eventRoutes');
const adminRoutes = require('./routes/adminRoutes');

function createApp(options = {}) {
  const app = express();
  const isProduction = process.env.NODE_ENV === 'production';
  const mongoUrl = options.mongoUrl || process.env.MONGODB_URI;
  const sessionSecret = options.sessionSecret || process.env.SESSION_SECRET;

  if (!mongoUrl) {
    throw new Error('متغير البيئة MONGODB_URI مطلوب لتشغيل الخادم.');
  }
  if (!sessionSecret) {
    throw new Error('متغير البيئة SESSION_SECRET مطلوب لتأمين الجلسات.');
  }

  // Required behind Railway's reverse proxy so secure cookies work accurately in production.
  if (isProduction) {
    app.set('trust proxy', 1);
  }

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com'],
          imgSrc: ["'self'", 'data:'],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"]
        }
      }
    })
  );

  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: false, limit: '100kb' }));
  app.use(sanitizeInput);

  const sessionStore = MongoStore.create({
    mongoUrl,
    ...(options.dbName ? { dbName: options.dbName } : {}),
    collectionName: 'sessions',
    ttl: 60 * 60 * 12 // 12 hours
  });
  app.locals.sessionStore = sessionStore;

  app.use(
    session({
      name: 'hader.sid',
      secret: sessionSecret,
      resave: false,
      saveUninitialized: false,
      store: sessionStore,
      cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: isProduction,
        maxAge: 1000 * 60 * 60 * 12
      }
    })
  );

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'hader-events-platform' });
  });

  app.use('/api/events', eventRoutes);
  app.use('/api/admin', adminRoutes);

  app.use('/api', notFoundHandler);

  const publicDir = path.join(__dirname, 'public');
  app.use(express.static(publicDir));

  app.get('/admin', (_req, res) => {
    res.redirect('/admin-login.html');
  });

  app.use((req, res) => {
    res.status(404).sendFile(path.join(publicDir, 'index.html'));
  });

  app.use(errorHandler);

  return app;
}

async function startServer() {
  await connectDB();
  const app = createApp();
  const port = Number(process.env.PORT) || 3000;

  return new Promise((resolve) => {
    const server = app.listen(port, () => {
      console.log(`Hader server running on port ${port}`);
      resolve(server);
    });
  });
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('Failed to start Hader server:', err);
    process.exit(1);
  });
}

module.exports = { createApp, startServer };
