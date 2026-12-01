require('dotenv').config();

const { connectDB, disconnectDB } = require('../config/db');
const Event = require('../models/Event');
const Registration = require('../models/Registration');

function daysFromNow(days, hour = 18, minute = 0) {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  date.setHours(hour, minute, 0, 0);
  return date;
}

const sampleEvents = [
  {
    title: 'قمة التحول الرقمي والابتكار التقني',
    description:
      'ملتقى متخصص يجمع قادة التقنية ورواد الأعمال لمناقشة أحدث تطبيقات الحوسبة السحابية، والأمن السيبراني، وبناء المنتجات الرقمية القابلة للتوسع في العالم العربي.',
    date: daysFromNow(10, 17, 30),
    location: 'الرياض - مركز الملك عبدالله المالي (كافد)',
    capacity: 150,
    registeredCount: 0
  },
  {
    title: 'ورشة عمل تصميم تجربة المستخدم (UX/UI) المتقدمة',
    description:
      'ورشة عملية مكثفة تركز على أبحاث المستخدمين، وبناء أنظمة التصميم العربية المتوافقة مع الاتجاه من اليمين إلى اليسار (RTL)، وتحسين قابلية الوصول.',
    date: daysFromNow(18, 18, 0),
    location: 'جدة - مركز حي جميل الثقافي',
    capacity: 40,
    registeredCount: 0
  },
  {
    title: 'منتدى ريادة الأعمال والاستثمار الجريء',
    description:
      'جلسات حوارية وعروض تقديمية للشركات الناشئة أمام مستثمرين وصناديق رأس المال الجريء، مع فرص للتواصل وبناء الشراكات الاستراتيجية.',
    date: daysFromNow(26, 16, 0),
    location: 'الخبر - مركز إثراء للمؤتمرات',
    capacity: 100,
    registeredCount: 0
  },
  {
    title: 'ندوة الذكاء الاصطناعي وتطبيقاته في قطاع الأعمال',
    description:
      'استعراض عملي لحالات استخدام نماذج الذكاء الاصطناعي التوليدي في أتمتة العمليات، وتحليل البيانات، ورفع كفاءة فرق العمل.',
    date: daysFromNow(35, 19, 0),
    location: 'أونلاين (بث مباشر تفاعلي)',
    capacity: 250,
    registeredCount: 0
  }
];

async function runSeed() {
  const shouldReset = process.argv.includes('--reset');

  try {
    await connectDB();

    if (shouldReset) {
      await Registration.deleteMany({});
      await Event.deleteMany({});
      console.log('Cleared existing events and registrations.');
    }

    const existingCount = await Event.countDocuments();
    if (existingCount > 0 && !shouldReset) {
      console.log(`Database already contains ${existingCount} event(s). Use --reset to replace sample data.`);
      return;
    }

    const inserted = await Event.insertMany(sampleEvents);
    console.log(`Seeded ${inserted.length} Arabic sample events successfully.`);
  } finally {
    await disconnectDB();
  }
}

runSeed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
