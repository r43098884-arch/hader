import { apiRequest, clearElement, createEl, formatArabicDate } from './api.js';

const searchInput = document.getElementById('searchInput');
const availabilityFilter = document.getElementById('availabilityFilter');
const refreshBtn = document.getElementById('refreshBtn');
const resultsCount = document.getElementById('resultsCount');
const loadingState = document.getElementById('loadingState');
const errorState = document.getElementById('errorState');
const emptyState = document.getElementById('emptyState');
const eventsGrid = document.getElementById('eventsGrid');

let allUpcomingEvents = [];

function getStatusBadge(event) {
  if (event.isFull || event.availableSeats <= 0) {
    return { text: 'اكتمل العدد', className: 'badge badge-danger' };
  }
  if (event.availableSeats <= 5) {
    return { text: 'مقاعد محدودة', className: 'badge badge-warning' };
  }
  return { text: 'متاح للتسجيل', className: 'badge badge-success' };
}

function buildEventCard(event) {
  const card = createEl('article', 'event-card');

  const top = createEl('div', 'event-card-top');
  const title = createEl('h3', 'event-card-title', event.title);
  const badgeInfo = getStatusBadge(event);
  const badge = createEl('span', badgeInfo.className, badgeInfo.text);
  top.append(title, badge);

  const desc = createEl('p', 'event-card-desc', event.description);

  const meta = createEl('div', 'event-meta');
  const dateRow = createEl('div', 'meta-row');
  dateRow.append(
    createEl('span', 'meta-label', 'التاريخ:'),
    createEl('span', '', formatArabicDate(event.date))
  );

  const locRow = createEl('div', 'meta-row');
  locRow.append(
    createEl('span', 'meta-label', 'الموقع:'),
    createEl('span', '', event.location)
  );
  meta.append(dateRow, locRow);

  const seatsWrap = createEl('div', 'seats-progress');
  const seatsText = createEl('div', 'seats-text');
  seatsText.append(
    createEl('span', '', `المقاعد المتاحة: ${event.availableSeats}`),
    createEl('span', '', `السعة: ${event.capacity}`)
  );

  const track = createEl('div', 'progress-track');
  const pct = event.capacity > 0 ? Math.min(100, Math.round((event.registeredCount / event.capacity) * 100)) : 0;
  const fill = createEl('div', event.isFull ? 'progress-fill is-full' : 'progress-fill');
  fill.style.width = `${pct}%`;
  track.append(fill);

  seatsWrap.append(seatsText, track);

  const cta = createEl('a', 'btn btn-navy btn-block', 'عرض التفاصيل والتسجيل');
  cta.href = `/event.html?id=${encodeURIComponent(event.id)}`;

  card.append(top, desc, meta, seatsWrap, cta);
  return card;
}

function renderFilteredEvents() {
  const query = searchInput.value.trim().toLowerCase();
  const filterMode = availabilityFilter.value;

  const filtered = allUpcomingEvents.filter((event) => {
    const matchesSearch =
      !query ||
      event.title.toLowerCase().includes(query) ||
      event.location.toLowerCase().includes(query);

    if (!matchesSearch) {
      return false;
    }

    if (filterMode === 'available') {
      return event.availableSeats > 0;
    }
    if (filterMode === 'full') {
      return event.availableSeats === 0;
    }
    return true;
  });

  clearElement(eventsGrid);

  if (filtered.length === 0) {
    eventsGrid.classList.add('hidden');
    emptyState.classList.remove('hidden');
    resultsCount.textContent = '0 فعالية';
    return;
  }

  emptyState.classList.add('hidden');
  eventsGrid.classList.remove('hidden');
  resultsCount.textContent = `${filtered.length} فعالية قادمة`;

  const fragment = document.createDocumentFragment();
  filtered.forEach((event) => {
    fragment.appendChild(buildEventCard(event));
  });
  eventsGrid.appendChild(fragment);
}

async function loadUpcomingEvents() {
  loadingState.classList.remove('hidden');
  errorState.classList.add('hidden');
  emptyState.classList.add('hidden');
  eventsGrid.classList.add('hidden');

  try {
    const data = await apiRequest('/api/events');
    allUpcomingEvents = data.events || [];
    loadingState.classList.add('hidden');
    renderFilteredEvents();
  } catch (err) {
    loadingState.classList.add('hidden');
    errorState.textContent = err.message || 'تعذر تحميل الفعاليات حالياً.';
    errorState.classList.remove('hidden');
  }
}

searchInput.addEventListener('input', renderFilteredEvents);
availabilityFilter.addEventListener('change', renderFilteredEvents);
refreshBtn.addEventListener('click', loadUpcomingEvents);

loadUpcomingEvents();
