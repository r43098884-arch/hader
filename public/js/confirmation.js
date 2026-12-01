import { formatArabicDate, formatShortDate, getQueryParam } from './api.js';

const missingState = document.getElementById('missingState');
const confirmationCard = document.getElementById('confirmationCard');

const confirmCode = document.getElementById('confirmCode');
const copyCodeBtn = document.getElementById('copyCodeBtn');
const copyFeedback = document.getElementById('copyFeedback');
const summaryEventTitle = document.getElementById('summaryEventTitle');
const summaryEventDate = document.getElementById('summaryEventDate');
const summaryEventLocation = document.getElementById('summaryEventLocation');
const summaryName = document.getElementById('summaryName');
const summaryEmail = document.getElementById('summaryEmail');
const summaryPhone = document.getElementById('summaryPhone');
const summaryCreatedAt = document.getElementById('summaryCreatedAt');
const printBtn = document.getElementById('printBtn');

function initConfirmation() {
  const raw = sessionStorage.getItem('hader_last_confirmation');
  if (!raw) {
    missingState.classList.remove('hidden');
    return;
  }

  let data = null;
  try {
    data = JSON.parse(raw);
  } catch {
    missingState.classList.remove('hidden');
    return;
  }

  if (!data || !data.registration || !data.event) {
    missingState.classList.remove('hidden');
    return;
  }

  const queryCode = getQueryParam('code');
  if (queryCode && data.registration.code !== queryCode) {
    missingState.classList.remove('hidden');
    return;
  }

  confirmCode.textContent = data.registration.code;
  summaryEventTitle.textContent = data.event.title;
  summaryEventDate.textContent = formatArabicDate(data.event.date);
  summaryEventLocation.textContent = data.event.location;
  summaryName.textContent = data.registration.name;
  summaryEmail.textContent = data.registration.email;
  summaryPhone.textContent = data.registration.phone;
  summaryCreatedAt.textContent = formatShortDate(data.registration.createdAt);

  confirmationCard.classList.remove('hidden');

  copyCodeBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(data.registration.code);
      copyFeedback.classList.remove('hidden');
      setTimeout(() => copyFeedback.classList.add('hidden'), 2500);
    } catch {
      copyFeedback.textContent = 'يرجى تحديد الرمز ونسخه يدوياً.';
      copyFeedback.classList.remove('hidden');
    }
  });

  printBtn.addEventListener('click', () => {
    window.print();
  });
}

initConfirmation();
