const STORAGE_KEY = 'studio-unhas-agendamentos';
const SETTINGS_KEY = 'studio-unhas-config';
const DEFAULT_PASSWORD = '123';
const DEFAULT_TIMES = ['09:00', '10:30', '12:00', '14:00', '16:00', '18:30'];
const DEFAULT_WORKING_DAYS = [2, 3, 4, 5, 6];

const bookingSection = document.getElementById('booking-section');
const openBookingButton = document.getElementById('open-booking');
const bookingForm = document.getElementById('booking-form');
const successMessage = document.getElementById('success-message');
const phoneInput = document.getElementById('phone');
const selectedTimeInput = document.getElementById('selected-time');
const timeButtons = Array.from(document.querySelectorAll('.time-card'));

const adminLink = document.getElementById('admin-link');
const adminModal = document.getElementById('admin-modal');
const closeAdminButton = document.getElementById('close-admin');
const adminAuthForm = document.getElementById('admin-auth-form');
const adminPasswordInput = document.getElementById('admin-password');
const adminError = document.getElementById('admin-error');
const adminAuthSection = document.getElementById('admin-auth');
const adminDashboardSection = document.getElementById('admin-dashboard');
const adminList = document.getElementById('admin-list');
const logoutAdminButton = document.getElementById('logout-admin');
const calendarDays = document.getElementById('calendar-days');
const calendarMonth = document.getElementById('calendar-month');
const prevMonthButton = document.getElementById('prev-month');
const nextMonthButton = document.getElementById('next-month');
const timeGrid = document.getElementById('time-grid');
const selectedDateInput = document.getElementById('selected-date');
const lookupPhoneInput = document.getElementById('lookup-phone');
const lookupBookingButton = document.getElementById('lookup-booking');
const lookupResult = document.getElementById('lookup-result');
const workingDaysSelect = document.getElementById('working-days');
const workingTimesInput = document.getElementById('working-times');
const saveSettingsButton = document.getElementById('save-settings');

let bookingRevealed = false;
let currentMonth = new Date();
let currentSelectedDate = '';
let currentSelectedTime = '';

function revealBookingSection() {
  bookingRevealed = true;
  bookingSection.hidden = false;

  window.requestAnimationFrame(() => {
    const targetY = bookingSection.getBoundingClientRect().top + window.scrollY - 90;
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  });
}

function showSuccess(message) {
  successMessage.textContent = message;
  successMessage.classList.add('show');
  window.setTimeout(() => {
    successMessage.classList.remove('show');
  }, 2600);
}

function formatPhoneValue(value) {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length === 0) return '';
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

phoneInput.addEventListener('input', (event) => {
  event.target.value = formatPhoneValue(event.target.value);
});

openBookingButton.addEventListener('click', () => {
  revealBookingSection();
});

function getSettings() {
  const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
  return saved || { workingDays: DEFAULT_WORKING_DAYS, times: DEFAULT_TIMES };
}

function saveSettings(settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

function getSettingsFromInputs() {
  const selectedDays = Array.from(workingDaysSelect.selectedOptions).map((option) => Number(option.value));
  const times = workingTimesInput.value.split(',').map((time) => time.trim()).filter(Boolean);
  return {
    workingDays: selectedDays.length ? selectedDays : DEFAULT_WORKING_DAYS,
    times: times.length ? times : DEFAULT_TIMES,
  };
}

function persistSettingsFromInputs() {
  const settings = getSettingsFromInputs();
  saveSettings(settings);
  renderCalendar();
  renderTimeButtons();
  return settings;
}

function toLocalDateString(date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getAvailableTimesForDate(dateString) {
  const settings = getSettings();
  const appointments = getAppointments().filter((appointment) => appointment.date === dateString);
  const occupiedTimes = new Set(appointments.map((appointment) => appointment.time));
  return settings.times.filter((time) => !occupiedTimes.has(time));
}

function renderCalendar() {
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  calendarMonth.textContent = currentMonth.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const leadingDays = firstDay.getDay();
  const totalDays = lastDay.getDate();
  const settings = getSettings();
  const days = [];

  for (let i = 0; i < leadingDays; i += 1) {
    days.push('<div class="calendar-day inactive"></div>');
  }

  for (let day = 1; day <= totalDays; day += 1) {
    const date = new Date(year, month, day);
    const iso = toLocalDateString(date);
    const isToday = iso === toLocalDateString(new Date());
    const isWorkingDay = settings.workingDays.includes(date.getDay());
    const hasSlots = isWorkingDay && getAvailableTimesForDate(iso).length > 0;
    const isSelected = iso === currentSelectedDate;
    days.push(`
      <button class="calendar-day ${isWorkingDay ? 'has-slots' : 'inactive'} ${hasSlots ? '' : 'inactive'} ${isSelected ? 'active' : ''}" data-date="${iso}" type="button" ${isWorkingDay ? '' : 'disabled'}>
        ${day}
      </button>
    `);
  }

  calendarDays.innerHTML = days.join('');
  calendarDays.querySelectorAll('.calendar-day[data-date]').forEach((button) => {
    button.addEventListener('click', () => {
      currentSelectedDate = button.dataset.date;
      selectedDateInput.value = currentSelectedDate;
      renderCalendar();
      renderTimeButtons();
    });
  });
}

function renderTimeButtons() {
  const times = currentSelectedDate ? getAvailableTimesForDate(currentSelectedDate) : [];
  timeGrid.innerHTML = '';
  if (!currentSelectedDate) {
    timeGrid.innerHTML = '<p class="empty-state">Escolha um dia para ver os horários.</p>';
    return;
  }

  if (!times.length) {
    timeGrid.innerHTML = '<p class="empty-state">Não há horários disponíveis neste dia.</p>';
    return;
  }

  timeGrid.innerHTML = times.map((time) => `
    <button class="time-card ${currentSelectedTime === time ? 'active' : ''}" data-time="${time}" type="button">${time}</button>
  `).join('');

  timeGrid.querySelectorAll('.time-card').forEach((button) => {
    button.addEventListener('click', () => {
      currentSelectedTime = button.dataset.time;
      selectedTimeInput.value = currentSelectedTime;
      Array.from(timeGrid.querySelectorAll('.time-card')).forEach((item) => item.classList.remove('active'));
      button.classList.add('active');
    });
  });
}

prevMonthButton.addEventListener('click', () => {
  currentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1);
  renderCalendar();
});

nextMonthButton.addEventListener('click', () => {
  currentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1);
  renderCalendar();
});

bookingForm.addEventListener('submit', (event) => {
  event.preventDefault();

  const formData = new FormData(bookingForm);
  const appointment = {
    id: Date.now(),
    name: formData.get('name').toString().trim(),
    whatsapp: formData.get('whatsapp').toString().trim(),
    service: formData.get('service').toString().trim(),
    date: formData.get('date').toString().trim(),
    time: formData.get('time').toString().trim(),
  };

  if (!appointment.name || !appointment.whatsapp || !appointment.service || !appointment.date || !appointment.time) {
    showSuccess('Preencha todos os campos para concluir o agendamento.');
    return;
  }

  const appointments = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  appointments.push(appointment);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(appointments));

  bookingForm.reset();
  selectedTimeInput.value = '';
  selectedDateInput.value = '';
  currentSelectedDate = '';
  currentSelectedTime = '';
  renderCalendar();
  renderTimeButtons();
  showSuccess('Agendamento confirmado com sucesso!');
});

function getAppointments() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
}

function renderAdminList() {
  const appointments = getAppointments().sort((a, b) => {
    const dateCompare = a.date.localeCompare(b.date);
    if (dateCompare !== 0) return dateCompare;
    return a.time.localeCompare(b.time);
  });

  if (!appointments.length) {
    adminList.innerHTML = '<div class="empty-state">Nenhum horário marcado ainda.</div>';
    return;
  }

  const today = new Date().toISOString().split('T')[0];

  adminList.innerHTML = appointments
    .map((appointment) => {
      const isToday = appointment.date === today;
      const whatsappLink = `https://wa.me/55${appointment.whatsapp.replace(/\D/g, '')}`;
      return `
        <article class="admin-card-item ${isToday ? 'today' : ''}">
          <div class="row">
            <strong>${appointment.name}</strong>
            <span>${appointment.date} • ${appointment.time}</span>
          </div>
          <div class="row">
            <span>${appointment.service}</span>
            <span>${appointment.whatsapp}</span>
          </div>
          <div class="admin-actions">
            <button class="complete-btn" data-id="${appointment.id}" type="button">Concluído</button>
            <button class="cancel-btn" data-id="${appointment.id}" type="button">Cancelar</button>
            <a class="whatsapp-btn" href="${whatsappLink}" target="_blank" rel="noreferrer">Chamar no WhatsApp</a>
          </div>
        </article>
      `;
    })
    .join('');

  adminList.querySelectorAll('.complete-btn').forEach((button) => {
    button.addEventListener('click', () => {
      const id = Number(button.dataset.id);
      const updated = getAppointments().filter((appointment) => appointment.id !== id);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      renderAdminList();
      renderCalendar();
    });
  });

  adminList.querySelectorAll('.cancel-btn').forEach((button) => {
    button.addEventListener('click', () => {
      const id = Number(button.dataset.id);
      const updated = getAppointments().filter((appointment) => appointment.id !== id);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      renderAdminList();
      renderCalendar();
    });
  });
}

function resetAdminView() {
  adminAuthSection.hidden = false;
  adminDashboardSection.hidden = true;
  adminPasswordInput.value = '';
  adminError.hidden = true;
}

function setAdminVisibility(isOpen) {
  adminModal.hidden = !isOpen;
  adminModal.classList.toggle('open', isOpen);
  adminModal.style.display = isOpen ? 'grid' : 'none';
  adminModal.style.opacity = isOpen ? '1' : '0';
  adminModal.style.pointerEvents = isOpen ? 'auto' : 'none';
  adminModal.setAttribute('aria-hidden', String(!isOpen));
}

window.addEventListener('load', () => {
  setAdminVisibility(false);
  const settings = getSettings();
  workingDaysSelect.value = '';
  Array.from(workingDaysSelect.options).forEach((option) => {
    option.selected = settings.workingDays.includes(Number(option.value));
  });
  workingTimesInput.value = settings.times.join(',');
  currentMonth = new Date();
  currentSelectedDate = '';
  currentSelectedTime = '';
  renderCalendar();
  renderTimeButtons();
});

function openAdmin() {
  setAdminVisibility(true);
  resetAdminView();
  adminPasswordInput.focus();
}

function closeAdmin() {
  setAdminVisibility(false);
  resetAdminView();
}

resetAdminView();
setAdminVisibility(false);

adminLink.addEventListener('click', (event) => {
  event.preventDefault();
  openAdmin();
});

closeAdminButton.addEventListener('click', closeAdmin);
adminModal.addEventListener('click', (event) => {
  if (event.target === adminModal) {
    closeAdmin();
  }
});

adminAuthForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (adminPasswordInput.value === DEFAULT_PASSWORD) {
    adminAuthSection.hidden = true;
    adminDashboardSection.hidden = false;
    const settings = getSettings();
    workingDaysSelect.value = '';
    Array.from(workingDaysSelect.options).forEach((option) => {
      option.selected = settings.workingDays.includes(Number(option.value));
    });
    workingTimesInput.value = settings.times.join(',');
    renderAdminList();
  } else {
    adminError.textContent = 'Senha incorreta. Tente novamente.';
    adminError.hidden = false;
  }
});

logoutAdminButton.addEventListener('click', () => {
  resetAdminView();
});

saveSettingsButton.addEventListener('click', () => {
  persistSettingsFromInputs();
  showSuccess('Agenda atualizada com sucesso!');
});

workingDaysSelect.addEventListener('change', () => {
  persistSettingsFromInputs();
});

workingTimesInput.addEventListener('change', () => {
  persistSettingsFromInputs();
});

workingTimesInput.addEventListener('blur', () => {
  persistSettingsFromInputs();
});

lookupBookingButton.addEventListener('click', () => {
  const phone = lookupPhoneInput.value.replace(/\D/g, '');
  const appointments = getAppointments().filter((appointment) => appointment.whatsapp.replace(/\D/g, '') === phone);
  if (!appointments.length) {
    lookupResult.innerHTML = '<p>Nenhum agendamento encontrado para este WhatsApp.</p>';
    return;
  }

  lookupResult.innerHTML = appointments
    .map((appointment) => `
      <div class="appointment-box">
        <strong>${appointment.name}</strong><br />
        ${appointment.service}<br />
        ${appointment.date} • ${appointment.time}
        <button class="cancel-btn" data-id="${appointment.id}" type="button">Cancelar este horário</button>
      </div>
    `)
    .join('');

  lookupResult.querySelectorAll('.cancel-btn').forEach((button) => {
    button.addEventListener('click', () => {
      const id = Number(button.dataset.id);
      const updated = getAppointments().filter((appointment) => appointment.id !== id);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      lookupBookingButton.click();
      renderCalendar();
      renderAdminList();
    });
  });
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && adminModal.classList.contains('open')) {
    closeAdmin();
  }
});
