import { apiRequest, formatArabicDate, getQueryParam } from './api.js';

const loadingState = document.getElementById('loadingState');
const pageError = document.getElementById('pageError');
const eventContent = document.getElementById('eventContent');

const eventTitle = document.getElementById('eventTitle');
const eventStatusBadge = document.getElementById('eventStatusBadge');
const eventDescription = document.getElementById('eventDescription');
const eventDate = document.getElementById('eventDate');
const eventLocation = document.getElementById('eventLocation');
const eventCapacity = document.getElementById('eventCapacity');
const eventAvailable = document.getElementById('eventAvailable');
const occupancyText = document.getElementById('occupancyText');
const occupancyBar = document.getElementById('occupancyBar');

const closedAlert = document.getElementById('closedAlert');
const formError = document.getElementById('formError');
const registrationForm = document.getElementById('registrationForm');
const nameInput = document.getElementById('nameInput');
const emailInput = document.getElementById('emailInput');
const phoneInput = document.getElementById('phoneInput');
const nameError = document.getElementById('nameError');
const emailError = document.getElementById('emailError');
const phoneError = document.getElementById('phoneError');
const submitBtn = document.getElementById('submitBtn');

const eventId = getQueryParam('id');
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+\d\s()-]{7,20}$/;

function setFormDisabled(disabled, message) {
  nameInput.disabled = disabled;
  emailInput.disabled = disabled;
  phoneInput.disabled = disabled;
  submitBtn.disabled = disabled;

  if (disabled && message) {
    closedAlert.textContent = message;
    closedAlert.classList.remove('hidden');
  } else {
    closedAlert.classList.add('hidden');
  }
}

function renderEventDetails(event) {
  document.title = `${event.title} | حاضر`;
  eventTitle.textContent = event.title;
  eventDescription.textContent = event.description;
  eventDate.textContent = formatArabicDate(event.date);
  eventLocation.textContent = event.location;
  eventCapacity.textContent = `${event.capacity} مقعد`;
  eventAvailable.textContent = `${event.availableSeats} مقعد متاح`;

  const pct = event.capacity > 0 ? Math.min(100, Math.round((event.registeredCount / event.capacity) * 100)) : 0;
  occupancyText.textContent = `${event.registeredCount} / ${event.capacity} (${pct}%)`;
  occupancyBar.style.width = `${pct}%`;

  if (event.isPast) {
    eventStatusBadge.textContent = 'فعالية منتهية';
    eventStatusBadge.className = 'badge badge-neutral';
    occupancyBar.classList.add('is-full');
    setFormDisabled(true, 'عذراً، انتهى موعد هذه الفعالية ولم يعد التسجيل متاحاً.');
  } else if (event.isFull || event.availableSeats <= 0) {
    eventStatusBadge.textContent = 'اكتمل العدد';
    eventStatusBadge.className = 'badge badge-danger';
    occupancyBar.classList.add('is-full');
    setFormDisabled(true, 'عذراً، اكتملت جميع المقاعد المتاحة في هذه الفعالية.');
  } else {
    eventStatusBadge.textContent = 'متاح للتسجيل';
    eventStatusBadge.className = 'badge badge-success';
    occupancyBar.classList.remove('is-full');
    setFormDisabled(false, '');
  }
}

function clearValidationErrors() {
  nameError.textContent = '';
  emailError.textContent = '';
  phoneError.textContent = '';
  nameInput.classList.remove('is-invalid');
  emailInput.classList.remove('is-invalid');
  phoneInput.classList.remove('is-invalid');
  formError.classList.add('hidden');
}

function validateForm() {
  clearValidationErrors();
  let isValid = true;

  const name = nameInput.value.trim();
  const email = emailInput.value.trim();
  const phone = phoneInput.value.trim();
  const digitsOnly = phone.replace(/\D/g, '');

  if (name.length < 2) {
    nameError.textContent = 'الاسم الكامل مطلوب ويجب أن لا يقل عن حرفين.';
    nameInput.classList.add('is-invalid');
    isValid = false;
  }

  if (!EMAIL_REGEX.test(email)) {
    emailError.textContent = 'يرجى إدخال بريد إلكتروني صحيح.';
    emailInput.classList.add('is-invalid');
    isValid = false;
  }

  if (!PHONE_REGEX.test(phone) || digitsOnly.length < 7 || digitsOnly.length > 15) {
    phoneError.textContent = 'يرجى إدخال رقم جوال صحيح (من 7 إلى 15 رقماً).';
    phoneInput.classList.add('is-invalid');
    isValid = false;
  }

  return isValid;
}

async function loadEvent() {
  if (!eventId) {
    loadingState.classList.add('hidden');
    pageError.textContent = 'معرّف الفعالية غير موجود في الرابط.';
    pageError.classList.remove('hidden');
    return;
  }

  try {
    const data = await apiRequest(`/api/events/${encodeURIComponent(eventId)}`);
    loadingState.classList.add('hidden');
    renderEventDetails(data.event);
    eventContent.classList.remove('hidden');
  } catch (err) {
    loadingState.classList.add('hidden');
    pageError.textContent = err.message || 'تعذر تحميل تفاصيل الفعالية.';
    pageError.classList.remove('hidden');
  }
}

registrationForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!validateForm()) {
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'جاري تأكيد التسجيل...';
  formError.classList.add('hidden');

  try {
    const payload = {
      name: nameInput.value.trim(),
      email: emailInput.value.trim(),
      phone: phoneInput.value.trim()
    };

    const result = await apiRequest(`/api/events/${encodeURIComponent(eventId)}/register`, {
      method: 'POST',
      body: payload
    });

    sessionStorage.setItem('hader_last_confirmation', JSON.stringify(result));
    window.location.href = `/confirmation.html?code=${encodeURIComponent(result.registration.code)}`;
  } catch (err) {
    formError.textContent = err.message || 'تعذر إتمام التسجيل. يرجى المحاولة مرة أخرى.';
    formError.classList.remove('hidden');
    submitBtn.disabled = false;
    submitBtn.textContent = 'تأكيد التسجيل الآن';

    if (err.status === 409 || err.status === 400) {
      loadEvent();
    }
  }
});

loadEvent();
