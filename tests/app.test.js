require('dotenv').config();

const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

process.env.NODE_ENV = 'test';
process.env.ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'TestAdminPass!2026';
process.env.SESSION_SECRET = process.env.SESSION_SECRET || 'test_session_secret_key_for_hader_platform_12345';

const TEST_MONGO_URI = process.env.TEST_MONGODB_URI || process.env.MONGODB_URI;
if (!TEST_MONGO_URI) {
  throw new Error(
    'MONGODB_URI (or TEST_MONGODB_URI) is missing. Configure MONGODB_URI in .env before running npm test.'
  );
}

const { connectDB, disconnectDB } = require('../config/db');
const { createApp } = require('../server');
const Event = require('../models/Event');
const Registration = require('../models/Registration');

const TEST_DB_NAME = process.env.TEST_MONGODB_URI ? undefined : 'hader_events_test';

let appInstance;
let server;
let baseUrl;
let adminCookie = '';

async function startHttpServer() {
  appInstance = createApp({
    mongoUrl: TEST_MONGO_URI,
    ...(TEST_DB_NAME ? { dbName: TEST_DB_NAME } : {}),
    sessionSecret: process.env.SESSION_SECRET
  });
  return new Promise((resolve) => {
    const srv = appInstance.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      resolve({ srv, url: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function stopHttpServer(srv) {
  if (srv) {
    await new Promise((resolve, reject) => {
      srv.close((err) => (err ? reject(err) : resolve()));
    });
  }
  if (appInstance && appInstance.locals && appInstance.locals.sessionStore) {
    await appInstance.locals.sessionStore.close();
  }
}

function futureDate(days = 15) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

function pastDate(days = 5) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

test.before(async () => {
  await connectDB(TEST_MONGO_URI, TEST_DB_NAME ? { dbName: TEST_DB_NAME } : {});
  await Registration.deleteMany({});
  await Event.deleteMany({});
  await mongoose.connection.collection('sessions').deleteMany({});

  const started = await startHttpServer();
  server = started.srv;
  baseUrl = started.url;
});

test.after(async () => {
  await stopHttpServer(server);
  if (mongoose.connection.readyState === 1) {
    await Registration.deleteMany({});
    await Event.deleteMany({});
    await mongoose.connection.collection('sessions').deleteMany({});
  }
  await disconnectDB();
});

test('Frontend pages serve Arabic RTL HTML', async () => {
  const pages = ['index.html', 'event.html', 'confirmation.html', 'admin-login.html', 'admin-dashboard.html'];
  for (const page of pages) {
    const res = await fetch(`${baseUrl}/${page}`);
    assert.equal(res.status, 200, `${page} should return 200`);
    const html = await res.text();
    assert.match(html, /<html lang="ar" dir="rtl">/);
  }
});

test('Unauthorized admin access is blocked and wrong password fails', async () => {
  const blockedRes = await fetch(`${baseUrl}/api/admin/events`);
  assert.equal(blockedRes.status, 401);

  const badLoginRes = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: 'wrong-password' })
  });
  assert.equal(badLoginRes.status, 401);
});

test('Admin login succeeds with httpOnly cookie and creates/edits events', async () => {
  const loginRes = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: process.env.ADMIN_PASSWORD })
  });
  assert.equal(loginRes.status, 200);

  const setCookie = loginRes.headers.get('set-cookie');
  assert.ok(setCookie, 'Expected Set-Cookie header on admin login');
  assert.match(setCookie, /HttpOnly/i);
  adminCookie = setCookie.split(';')[0];

  const sessionRes = await fetch(`${baseUrl}/api/admin/session`, {
    headers: { Cookie: adminCookie }
  });
  const sessionData = await sessionRes.json();
  assert.equal(sessionData.authenticated, true);

  const createRes = await fetch(`${baseUrl}/api/admin/events`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: adminCookie
    },
    body: JSON.stringify({
      title: 'مؤتمر التقنية العربي',
      description: 'فعالية تقنية متخصصة لاستعراض أحدث حلول البرمجة السحابية.',
      date: futureDate(12),
      location: 'الرياض',
      capacity: 2
    })
  });
  assert.equal(createRes.status, 201);
  const createdData = await createRes.json();
  assert.equal(createdData.event.availableSeats, 2);
});

test('Homepage lists upcoming events, hides past events, and handles registration rules', async () => {
  const pastEvent = await Event.create({
    title: 'فعالية منتهية للاختبار',
    description: 'هذه الفعالية انتهى موعدها ويجب عدم السماح بالتسجيل فيها.',
    date: pastDate(2),
    location: 'الدمام',
    capacity: 20,
    registeredCount: 0
  });

  const listRes = await fetch(`${baseUrl}/api/events`);
  assert.equal(listRes.status, 200);
  const listData = await listRes.json();
  assert.equal(listData.events.length, 1);
  const upcomingEvent = listData.events[0];
  assert.equal(upcomingEvent.title, 'مؤتمر التقنية العربي');

  // Event details
  const detailRes = await fetch(`${baseUrl}/api/events/${upcomingEvent.id}`);
  assert.equal(detailRes.status, 200);
  const detailData = await detailRes.json();
  assert.equal(detailData.event.capacity, 2);

  // Invalid form submission
  const invalidRes = await fetch(`${baseUrl}/api/events/${upcomingEvent.id}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'أ', email: 'not-an-email', phone: '123' })
  });
  assert.equal(invalidRes.status, 400);

  // Past event rejection
  const pastRegRes = await fetch(`${baseUrl}/api/events/${pastEvent._id}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'خالد محمد', email: 'khaled@example.com', phone: '0551234567' })
  });
  assert.equal(pastRegRes.status, 400);

  // Valid registration
  const regRes = await fetch(`${baseUrl}/api/events/${upcomingEvent.id}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'سارة العتيبي',
      email: 'Sara@Example.com',
      phone: '0551234567'
    })
  });
  assert.equal(regRes.status, 201);
  const regData = await regRes.json();
  assert.match(regData.registration.code, /^HDR-[A-F0-9]{8}$/);
  assert.equal(regData.event.availableSeats, 1);

  // Duplicate email rejection (case-insensitive)
  const dupRes = await fetch(`${baseUrl}/api/events/${upcomingEvent.id}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'سارة العتيبي',
      email: 'sara@example.com',
      phone: '0551234567'
    })
  });
  assert.equal(dupRes.status, 409);

  // Race condition test: 5 concurrent requests competing for the 1 remaining seat
  const concurrentAttempts = Array.from({ length: 5 }, (_, idx) =>
    fetch(`${baseUrl}/api/events/${upcomingEvent.id}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `مشارك ${idx + 1}`,
        email: `concurrent${idx + 1}@example.com`,
        phone: `055000000${idx + 1}`
      })
    })
  );

  const concurrentResults = await Promise.all(concurrentAttempts);
  const statuses = concurrentResults.map((r) => r.status);
  const successes = statuses.filter((s) => s === 201).length;
  const conflicts = statuses.filter((s) => s === 409).length;

  assert.equal(successes, 1, `Expected exactly 1 winner for last seat, got statuses: ${statuses}`);
  assert.equal(conflicts, 4, `Expected 4 full-capacity rejections, got statuses: ${statuses}`);

  // Further registration on full event must fail with 409
  const fullRes = await fetch(`${baseUrl}/api/events/${upcomingEvent.id}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'متقدم متأخر',
      email: 'late@example.com',
      phone: '0559999999'
    })
  });
  assert.equal(fullRes.status, 409);
});

test('Admin can view registrations, edit event, persist across restart, and delete event', async () => {
  const adminEventsRes = await fetch(`${baseUrl}/api/admin/events`, {
    headers: { Cookie: adminCookie }
  });
  assert.equal(adminEventsRes.status, 200);
  const adminEventsData = await adminEventsRes.json();
  const targetEvent = adminEventsData.events.find((e) => e.title === 'مؤتمر التقنية العربي');
  assert.ok(targetEvent);

  // View registrations
  const regsRes = await fetch(`${baseUrl}/api/admin/events/${targetEvent.id}/registrations`, {
    headers: { Cookie: adminCookie }
  });
  assert.equal(regsRes.status, 200);
  const regsData = await regsRes.json();
  assert.equal(regsData.registrations.length, 2);
  assert.ok(regsData.registrations[0].code);

  // Cannot shrink capacity below registeredCount
  const badShrinkRes = await fetch(`${baseUrl}/api/admin/events/${targetEvent.id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Cookie: adminCookie
    },
    body: JSON.stringify({
      title: targetEvent.title,
      description: targetEvent.description,
      date: targetEvent.date,
      location: targetEvent.location,
      capacity: 1
    })
  });
  assert.equal(badShrinkRes.status, 400);

  // Valid update
  const editRes = await fetch(`${baseUrl}/api/admin/events/${targetEvent.id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Cookie: adminCookie
    },
    body: JSON.stringify({
      title: 'مؤتمر التقنية العربي المحدّث',
      description: targetEvent.description,
      date: targetEvent.date,
      location: 'جدة',
      capacity: 10
    })
  });
  assert.equal(editRes.status, 200);

  // Restart server and verify data + session persistence in MongoDB
  await stopHttpServer(server);
  const restarted = await startHttpServer();
  server = restarted.srv;
  baseUrl = restarted.url;

  const afterRestartRes = await fetch(`${baseUrl}/api/admin/events`, {
    headers: { Cookie: adminCookie }
  });
  assert.equal(afterRestartRes.status, 200);
  const afterRestartData = await afterRestartRes.json();
  const persisted = afterRestartData.events.find((e) => e.id === targetEvent.id);
  assert.ok(persisted);
  assert.equal(persisted.title, 'مؤتمر التقنية العربي المحدّث');
  assert.equal(persisted.availableSeats, 8);

  // Delete event and verify registrations cascade-deleted
  const delRes = await fetch(`${baseUrl}/api/admin/events/${targetEvent.id}`, {
    method: 'DELETE',
    headers: { Cookie: adminCookie }
  });
  assert.equal(delRes.status, 200);

  const remainingRegs = await Registration.countDocuments({ eventId: targetEvent.id });
  assert.equal(remainingRegs, 0);
});
