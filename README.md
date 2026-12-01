# منصة حاضر (Hader) — منصة إدارة الفعاليات والتسجيل الإلكتروني

منصة ويب متكاملة (Full Stack) باللغة العربية وباتجاه من اليمين إلى اليسار (`RTL`) لإدارة الفعاليات والتسجيل الإلكتروني الفوري، مبنية باستخدام Node.js وExpress.js وMongoDB/Mongoose وواجهات HTML5/CSS3/Vanilla JavaScript.

---

## نظرة عامة على المشروع

تتيح منصة **حاضر** للزوار استعراض الفعاليات القادمة، والاطلاع على تفاصيل كل فعالية وعدد المقاعد المتبقية، والتسجيل عبر الإنترنت للحصول على **رمز تأكيد فريد**. كما توفر لوحة تحكم محمية للمشرف لإنشاء الفعاليات وتعديلها وحذفها واستعراض قوائم المسجلين لكل فعالية.

### المميزات الرئيسية
- واجهة عربية بالكامل (`lang="ar" dir="rtl"`) بتصميم متجاوب للكمبيوتر والأجهزة اللوحية والهواتف.
- منع التسجيل في الفعاليات المنتهية أو مكتملة السعة على مستوى الخادم وقاعدة البيانات.
- منع تكرار التسجيل بنفس البريد الإلكتروني في نفس الفعالية (فهرس فريد مركّب `{ eventId, email }`).
- حماية ذرية (Atomic Update) للمقعد الأخير لمنع تضارب الطلبات المتزامنة (Race Conditions).
- جلسات مشرف آمنة مخزنة في MongoDB عبر `express-session` + `connect-mongo` مع ملفات تعريف ارتباط `httpOnly`.
- مقارنة كلمة مرور المشرف بتقنية Constant-time (`crypto.timingSafeEqual`)، وحماية الرؤوس عبر `helmet`، وتحديد معدل الطلبات عبر `express-rate-limit`، وتنقية المدخلات من حقن NoSQL.

---

## التقنيات المستخدمة

- **الواجهة الأمامية (Frontend):** HTML5, CSS3, Vanilla JavaScript (ES Modules)
- **الخادم (Backend):** Node.js, Express.js
- **قاعدة البيانات (Database):** MongoDB + Mongoose
- **المصادقة والأمان:** `express-session`, `connect-mongo`, `helmet`, `express-rate-limit`, `crypto.timingSafeEqual`
- **النشر والتحكم بالإصدارات:** Git, GitHub, Railway

---

## هيكل المشروع

```text
hader-events-platform/
├── server.js
├── package.json
├── .env.example
├── .gitignore
├── README.md
├── docs/
│   └── BRD.md
├── config/
│   └── db.js
├── models/
│   ├── Event.js
│   └── Registration.js
├── middleware/
│   ├── auth.js
│   ├── errorHandler.js
│   ├── sanitize.js
│   └── validate.js
├── controllers/
│   ├── adminController.js
│   ├── eventController.js
│   └── registrationController.js
├── routes/
│   ├── adminRoutes.js
│   └── eventRoutes.js
├── scripts/
│   └── seed.js
├── tests/
│   └── app.test.js
└── public/
    ├── index.html
    ├── event.html
    ├── confirmation.html
    ├── admin-login.html
    ├── admin-dashboard.html
    ├── css/
    │   └── styles.css
    └── js/
        ├── api.js
        ├── home.js
        ├── event.js
        ├── confirmation.js
        ├── admin-login.js
        └── admin-dashboard.js
```

---

## متطلبات التشغيل والتثبيت المحلي

### المتطلبات المسبقة
- Node.js الإصدار 18 أو أحدث (`node >= 18`)
- قاعدة بيانات MongoDB (محلية أو عبر MongoDB Atlas)

### خطوات التثبيت
1. استنساخ المستودع أو الانتقال إلى مجلد المشروع:
   ```bash
   git clone <رابط-المستودع>
   cd <مجلد-المشروع>
   ```
2. تثبيت الحزم الاعتمادية:
   ```bash
   npm install
   ```
3. إنشاء ملف البيئة `.env` انطلاقاً من `.env.example`:
   ```bash
   cp .env.example .env
   ```
   (على Windows PowerShell: `Copy-Item .env.example .env`)

---

## متغيرات البيئة (Environment Variables)

| المتغير | الوصف | مثال |
| :--- | :--- | :--- |
| `MONGODB_URI` | رابط الاتصال بقاعدة بيانات MongoDB | `mongodb://127.0.0.1:27017/hader_events` |
| `ADMIN_PASSWORD` | كلمة مرور لوحة تحكم المشرف | `StrongPassword#2026` |
| `SESSION_SECRET` | مفتاح سري طويل لتوقيع جلسات الدخول | نص عشوائي بطول 32 محرفاً فأكثر |
| `PORT` | منفذ التشغيل (يحدده Railway تلقائياً) | `3000` |
| `NODE_ENV` | بيئة التشغيل (`development` أو `production`) | `development` |

> **تنبيه أمني:** لا تقم برفع ملف `.env` أو أي كلمات مرور إلى GitHub مطلقاً. الملف `.gitignore` يستبعد `.env` و`node_modules` تلقائياً.

---

## إعداد قاعدة البيانات والبيانات التجريبية

لإدخال 4 فعاليات عربية تجريبية بتاريخ مستقبلي وسعات واقعية:
```bash
npm run seed
```
وإذا أردت إعادة ضبط البيانات التجريبية من جديد:
```bash
node scripts/seed.js --reset
```

---

## التشغيل المحلي

- للتشغيل العادي:
  ```bash
  npm start
  ```
- للتشغيل في وضع التطوير (مع إعادة التشغيل التلقائي):
  ```bash
  npm run dev
  ```
ثم افتح المتصفح على:
- الصفحة الرئيسية: `http://localhost:3000`
- صفحة دخول المشرف: `http://localhost:3000/admin-login.html`

---

## الاختبار وضمان الجودة

يتضمن المشروع اختبارات تكامل شاملة في `tests/app.test.js` تتحقق من:
- عرض الفعاليات القادمة واستبعاد المنتهية.
- صحة صفحات الواجهة العربية (`lang="ar" dir="rtl"`).
- نجاح التسجيل وإصدار رمز تأكيد فريد `HDR-XXXXXXXX`.
- رفض البريد الإلكتروني المكرر، والفعاليات الممتلئة، والفعاليات المنتهية، والبيانات غير الصالحة.
- اختبار السباق المتزامن (Race Condition) عند التنافس على المقعد الأخير.
- حماية مسارات المشرف، وتسجيل الدخول، وعمليات الإنشاء والتعديل والحذف وعرض المسجلين، واستمرار البيانات بعد إعادة التشغيل.

لتشغيل الاختبارات:
```bash
npm test
```

---

## الرفع إلى GitHub

```bash
git init
git add .
git commit -m "Initial release of Hader Events Platform"
git branch -M main
git remote add origin https://github.com/<username>/<repo-name>.git
git push -u origin main
```

---

## النشر على منصة Railway

1. أنشئ حساباً أو سجّل الدخول إلى [Railway](https://railway.app/).
2. أنشئ مشروعاً جديداً (**New Project**) واختر **Deploy from GitHub repo** وحدد مستودع المشروع.
3. أضف قاعدة بيانات **MongoDB** من داخل نفس المشروع (أو استخدم رابط MongoDB Atlas).
4. من تبويب **Variables** في خدمة التطبيق، أضف المتغيرات المطلوبة:
   - `MONGODB_URI`: رابط الاتصال بـ MongoDB.
   - `ADMIN_PASSWORD`: كلمة مرور قوية للمشرف.
   - `SESSION_SECRET`: نص سري عشوائي طويل.
   - `NODE_ENV`: `production`
   *(ملاحظة: يوفّر Railway متغير `PORT` تلقائياً، والتطبيق يقرأ `process.env.PORT`).*
5. تأكد أن أمر التشغيل في الإعدادات هو `npm start`.
6. بعد نجاح النشر، يمكنك تشغيل أمر البذر لمرة واحدة عبر Railway CLI أو Shell لإدخال الفعاليات الأولية:
   ```bash
   npm run seed
   ```
7. تحقق من جاهزية التطبيق عبر زيارة الرابط العام وإضافة `/api/health`.
