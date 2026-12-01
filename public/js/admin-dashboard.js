import { apiRequest, clearElement, createEl, formatShortDate } from './api.js';

const authCheckingState = document.getElementById('authCheckingState');
const dashboardRoot = document.getElementById('dashboardRoot');
const logoutBtn = document.getElementById('logoutBtn');
const openCreateModalBtn = document.getElementById('openCreateModalBtn');
const dashboardAlert = document.getElementById('dashboardAlert');

const statTotalEvents = document.getElementById('statTotalEvents');
const statUpcomingEvents = document.getElementById('statUpcomingEvents');
const statTotalRegistrations = document.getElementById('statTotalRegistrations');
const statFullEvents = document.getElementById('statFullEvents');

const adminSearchInput = document.getElementById('adminSearchInput');
const adminStatusFilter = document.getElementById('adminStatusFilter');
const reloadEventsBtn = document.getElementById('reloadEventsBtn');
const eventsEmptyState = document.getElementById('eventsEmptyState');
const eventsTableWrap = document.getElementById('eventsTableWrap');
const eventsTableBody = document.getElementById('eventsTableBody');

const eventModal = document.getElementById('eventModal');
const eventModalTitle = document.getElementById('eventModalTitle');
const closeEventModalBtn = document.getElementById('closeEventModalBtn');
const cancelEventModalBtn = document.getElementById('cancelEventModalBtn');
const eventFormError = document.getElementById('eventFormError');
const eventForm = document.getElementById('eventForm');
const eventIdInput = document.getElementById('eventIdInput');
const eventTitleInput = document.getElementById('eventTitleInput');
const eventDescInput = document.getElementById('eventDescInput');
const eventDateInput = document.getElementById('eventDateInput');
const eventLocationInput = document.getElementById('eventLocationInput');
const eventCapacityInput = document.getElementById('eventCapacityInput');
const saveEventBtn = document.getElementById('saveEventBtn');

const registrationsModal = document.getElementById('registrationsModal');
const regModalTitle = document.getElementById('regModalTitle');
const regModalSubtitle = document.getElementById('regModalSubtitle');
const closeRegModalBtn = document.getElementById('closeRegModalBtn');
const regLoading = document.getElementById('regLoading');
const regError = document.getElementById('regError');
const regEmpty = document.getElementById('regEmpty');
const regTableWrap = document.getElementById('regTableWrap');
const regTableBody = document.getElementById('regTableBody');

const deleteModal = document.getElementById('deleteModal');
const closeDeleteModalBtn = document.getElementById('closeDeleteModalBtn');
const cancelDeleteBtn = document.getElementById('cancelDeleteBtn');
const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');
const deleteModalMessage = document.getElementById('deleteModalMessage');

let adminEvents = [];
let pendingDeleteEventId = null;

function showDashboardAlert(message, type = 'success') {
  dashboardAlert.textContent = message;
  dashboardAlert.className = `alert ${type === 'error' ? 'alert-error' : 'alert-success'}`;
  dashboardAlert.classList.remove('hidden');
  setTimeout(() => {
    dashboardAlert.classList.add('hidden');
  }, 4500);
}

function toLocalDateTimeInputValue(isoDate) {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

function updateStats(events) {
  const upcoming = events.filter((ev) => !ev.isPast).length;
  const totalRegs = events.reduce((acc, ev) => acc + (ev.registeredCount || 0), 0);
  const full = events.filter((ev) => ev.isFull).length;

  statTotalEvents.textContent = String(events.length);
  statUpcomingEvents.textContent = String(upcoming);
  statTotalRegistrations.textContent = String(totalRegs);
  statFullEvents.textContent = String(full);
}

function getEventStatusBadge(event) {
  if (event.isPast) {
    return { text: 'منتهية', className: 'badge badge-neutral' };
  }
  if (event.isFull) {
    return { text: 'مكتملة', className: 'badge badge-danger' };
  }
  return { text: 'قادمة', className: 'badge badge-success' };
}

function renderEventsTable() {
  const query = adminSearchInput.value.trim().toLowerCase();
  const statusFilter = adminStatusFilter.value;

  const filtered = adminEvents.filter((event) => {
    const matchesSearch =
      !query ||
      event.title.toLowerCase().includes(query) ||
      event.location.toLowerCase().includes(query);

    if (!matchesSearch) {
      return false;
    }
    if (statusFilter === 'upcoming') {
      return !event.isPast;
    }
    if (statusFilter === 'past') {
      return event.isPast;
    }
    return true;
  });

  clearElement(eventsTableBody);

  if (filtered.length === 0) {
    eventsTableWrap.classList.add('hidden');
    eventsEmptyState.classList.remove('hidden');
    return;
  }

  eventsEmptyState.classList.add('hidden');
  eventsTableWrap.classList.remove('hidden');

  const fragment = document.createDocumentFragment();
  filtered.forEach((event) => {
    const tr = document.createElement('tr');

    const titleCell = createEl('td', '', event.title);
    titleCell.style.fontWeight = '700';

    const dateCell = createEl('td', '', formatShortDate(event.date));
    const locationCell = createEl('td', '', event.location);
    const seatsCell = createEl('td', '', `${event.registeredCount} / ${event.capacity}`);

    const statusCell = document.createElement('td');
    const badgeInfo = getEventStatusBadge(event);
    statusCell.appendChild(createEl('span', badgeInfo.className, badgeInfo.text));

    const actionsCell = document.createElement('td');
    const actionsWrap = createEl('div', 'table-actions');

    const viewRegsBtn = createEl('button', 'btn btn-outline btn-sm', 'المسجلون');
    viewRegsBtn.type = 'button';
    viewRegsBtn.addEventListener('click', () => openRegistrationsModal(event));

    const editBtn = createEl('button', 'btn btn-primary btn-sm', 'تعديل');
    editBtn.type = 'button';
    editBtn.addEventListener('click', () => openEditModal(event));

    const deleteBtn = createEl('button', 'btn btn-danger btn-sm', 'حذف');
    deleteBtn.type = 'button';
    deleteBtn.addEventListener('click', () => openDeleteModal(event));

    actionsWrap.append(viewRegsBtn, editBtn, deleteBtn);
    actionsCell.appendChild(actionsWrap);

    tr.append(titleCell, dateCell, locationCell, seatsCell, statusCell, actionsCell);
    fragment.appendChild(tr);
  });

  eventsTableBody.appendChild(fragment);
}

async function fetchAdminEvents() {
  try {
    const data = await apiRequest('/api/admin/events');
    adminEvents = data.events || [];
    updateStats(adminEvents);
    renderEventsTable();
  } catch (err) {
    if (err.status === 401) {
      window.location.href = '/admin-login.html';
      return;
    }
    showDashboardAlert(err.message || 'تعذر تحميل الفعاليات.', 'error');
  }
}

function openCreateModal() {
  eventIdInput.value = '';
  eventModalTitle.textContent = 'إضافة فعالية جديدة';
  saveEventBtn.textContent = 'إنشاء الفعالية';
  eventForm.reset();
  eventFormError.classList.add('hidden');
  eventModal.classList.remove('hidden');
}

function openEditModal(event) {
  eventIdInput.value = event.id;
  eventModalTitle.textContent = 'تعديل بيانات الفعالية';
  saveEventBtn.textContent = 'حفظ التعديلات';
  eventTitleInput.value = event.title;
  eventDescInput.value = event.description;
  eventDateInput.value = toLocalDateTimeInputValue(event.date);
  eventLocationInput.value = event.location;
  eventCapacityInput.value = String(event.capacity);
  eventFormError.classList.add('hidden');
  eventModal.classList.remove('hidden');
}

function closeEventModal() {
  eventModal.classList.add('hidden');
}

async function openRegistrationsModal(event) {
  regModalTitle.textContent = `المسجلون: ${event.title}`;
  regModalSubtitle.textContent = `المسجلون: ${event.registeredCount} من أصل ${event.capacity} مقعد`;
  regLoading.classList.remove('hidden');
  regError.classList.add('hidden');
  regEmpty.classList.add('hidden');
  regTableWrap.classList.add('hidden');
  clearElement(regTableBody);
  registrationsModal.classList.remove('hidden');

  try {
    const data = await apiRequest(`/api/admin/events/${encodeURIComponent(event.id)}/registrations`);
    regLoading.classList.add('hidden');
    const regs = data.registrations || [];

    if (regs.length === 0) {
      regEmpty.classList.remove('hidden');
      return;
    }

    const fragment = document.createDocumentFragment();
    regs.forEach((reg, index) => {
      const tr = document.createElement('tr');
      tr.append(
        createEl('td', '', String(index + 1)),
        createEl('td', '', reg.name),
        createEl('td', 'ltr-cell', reg.email),
        createEl('td', 'ltr-cell', reg.phone),
        createEl('td', 'ltr-cell', reg.code),
        createEl('td', '', formatShortDate(reg.createdAt))
      );
      fragment.appendChild(tr);
    });

    regTableBody.appendChild(fragment);
    regTableWrap.classList.remove('hidden');
  } catch (err) {
    regLoading.classList.add('hidden');
    if (err.status === 401) {
      window.location.href = '/admin-login.html';
      return;
    }
    regError.textContent = err.message || 'تعذر تحميل قائمة المسجلين.';
    regError.classList.remove('hidden');
  }
}

function closeRegistrationsModal() {
  registrationsModal.classList.add('hidden');
}

function openDeleteModal(event) {
  pendingDeleteEventId = event.id;
  deleteModalMessage.textContent = `هل أنت متأكد من حذف فعالية "${event.title}"؟ سيتم حذف جميع التسجيلات المرتبطة بها نهائياً.`;
  deleteModal.classList.remove('hidden');
}

function closeDeleteModal() {
  pendingDeleteEventId = null;
  deleteModal.classList.add('hidden');
}

eventForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  eventFormError.classList.add('hidden');

  const id = eventIdInput.value.trim();
  const payload = {
    title: eventTitleInput.value.trim(),
    description: eventDescInput.value.trim(),
    date: eventDateInput.value ? new Date(eventDateInput.value).toISOString() : '',
    location: eventLocationInput.value.trim(),
    capacity: Number(eventCapacityInput.value)
  };

  saveEventBtn.disabled = true;
  saveEventBtn.textContent = 'جاري الحفظ...';

  try {
    if (id) {
      await apiRequest(`/api/admin/events/${encodeURIComponent(id)}`, {
        method: 'PUT',
        body: payload
      });
      showDashboardAlert('تم تحديث الفعالية بنجاح.');
    } else {
      await apiRequest('/api/admin/events', {
        method: 'POST',
        body: payload
      });
      showDashboardAlert('تم إنشاء الفعالية بنجاح.');
    }

    closeEventModal();
    await fetchAdminEvents();
  } catch (err) {
    if (err.status === 401) {
      window.location.href = '/admin-login.html';
      return;
    }
    eventFormError.textContent = err.message || 'تعذر حفظ بيانات الفعالية.';
    eventFormError.classList.remove('hidden');
  } finally {
    saveEventBtn.disabled = false;
    saveEventBtn.textContent = id ? 'حفظ التعديلات' : 'إنشاء الفعالية';
  }
});

confirmDeleteBtn.addEventListener('click', async () => {
  if (!pendingDeleteEventId) {
    return;
  }

  confirmDeleteBtn.disabled = true;
  confirmDeleteBtn.textContent = 'جاري الحذف...';

  try {
    await apiRequest(`/api/admin/events/${encodeURIComponent(pendingDeleteEventId)}`, {
      method: 'DELETE'
    });
    closeDeleteModal();
    showDashboardAlert('تم حذف الفعالية بنجاح.');
    await fetchAdminEvents();
  } catch (err) {
    if (err.status === 401) {
      window.location.href = '/admin-login.html';
      return;
    }
    closeDeleteModal();
    showDashboardAlert(err.message || 'تعذر حذف الفعالية.', 'error');
  } finally {
    confirmDeleteBtn.disabled = false;
    confirmDeleteBtn.textContent = 'نعم، احذف الفعالية';
  }
});

logoutBtn.addEventListener('click', async () => {
  try {
    await apiRequest('/api/admin/logout', { method: 'POST' });
  } finally {
    window.location.href = '/admin-login.html';
  }
});

openCreateModalBtn.addEventListener('click', openCreateModal);
closeEventModalBtn.addEventListener('click', closeEventModal);
cancelEventModalBtn.addEventListener('click', closeEventModal);
closeRegModalBtn.addEventListener('click', closeRegistrationsModal);
closeDeleteModalBtn.addEventListener('click', closeDeleteModal);
cancelDeleteBtn.addEventListener('click', closeDeleteModal);
reloadEventsBtn.addEventListener('click', fetchAdminEvents);
adminSearchInput.addEventListener('input', renderEventsTable);
adminStatusFilter.addEventListener('change', renderEventsTable);

async function initDashboard() {
  try {
    const session = await apiRequest('/api/admin/session');
    if (!session || !session.authenticated) {
      window.location.href = '/admin-login.html';
      return;
    }

    authCheckingState.classList.add('hidden');
    dashboardRoot.classList.remove('hidden');
    await fetchAdminEvents();
  } catch {
    window.location.href = '/admin-login.html';
  }
}

initDashboard();
