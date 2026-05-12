/* ===== APPOINTMENT WEB APP — script.js ===== */
 
// ── State ──────────────────────────────────────────────
let appointments = JSON.parse(localStorage.getItem('appt_data') || '[]');
let currentYear, currentMonth, selectedDate = null;
let viewMode = 'day';
let editingId = null;
 
const today = new Date();
 
// Seed data
if (appointments.length === 0) {
  const pad = n => String(n).padStart(2, '0');
  const d = today;
  const ym = `${d.getFullYear()}-${pad(d.getMonth()+1)}`;
  appointments = [
    { id: 1, client: 'Ana García', date: `${ym}-${pad(d.getDate())}`, time: '09:00', duration: 60, type: 'Consulta', notes: 'Primera visita' },
    { id: 2, client: 'Carlos López', date: `${ym}-${pad(d.getDate())}`, time: '10:30', duration: 30, type: 'Seguimiento', notes: '' },
    { id: 3, client: 'María Rodríguez', date: `${ym}-${pad(d.getDate()+1)}`, time: '14:00', duration: 60, type: 'Reunión', notes: 'Revisión proyecto' },
  ];
  save();
}
 
function save() { localStorage.setItem('appt_data', JSON.stringify(appointments)); }
function genId() { return Date.now(); }
 
// ── Date Helpers ───────────────────────────────────────
function fmt(date) {
  return new Date(date + 'T00:00').toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}
 
function getApptsForDate(date) {
  return appointments.filter(a => a.date === date).sort((a, b) => a.time.localeCompare(b.time));
}
 
function hasAppts(date) { return appointments.some(a => a.date === date); }
 
function dateStr(y, m, d) {
  return `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
}
 
// ── Calendar Render ────────────────────────────────────
function renderCalendar() {
  const months = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
  document.getElementById('calTitle').textContent = `${months[currentMonth]} ${currentYear}`;
 
  const container = document.getElementById('calDays');
  container.innerHTML = '';
 
  const firstDay = new Date(currentYear, currentMonth, 1).getDay();
  const offset = firstDay === 0 ? 6 : firstDay - 1; // Mon-first
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const daysInPrev = new Date(currentYear, currentMonth, 0).getDate();
 
  // Previous month filler
  for (let i = offset - 1; i >= 0; i--) {
    const el = makeDay(daysInPrev - i, 'empty other-month');
    container.appendChild(el);
  }
 
  for (let d = 1; d <= daysInMonth; d++) {
    const ds = dateStr(currentYear, currentMonth, d);
    let cls = '';
    if (ds === dateStr(today.getFullYear(), today.getMonth(), today.getDate())) cls += ' today';
    if (ds === selectedDate) cls += ' selected';
    if (hasAppts(ds)) cls += ' has-appts';
    const el = makeDay(d, cls.trim());
    el.addEventListener('click', () => selectDate(ds));
    container.appendChild(el);
  }
 
  // Trailing
  const total = offset + daysInMonth;
  const trailing = total % 7 === 0 ? 0 : 7 - (total % 7);
  for (let d = 1; d <= trailing; d++) {
    container.appendChild(makeDay(d, 'empty other-month'));
  }
 
  updateTodayCount();
}
 
function makeDay(n, cls) {
  const el = document.createElement('div');
  el.className = 'cal-day ' + cls;
  el.textContent = n;
  return el;
}
 
function selectDate(ds) {
  selectedDate = ds;
  renderCalendar();
  renderAppts();
  document.getElementById('selectedDateTitle').textContent = fmt(ds);
  document.querySelector('.selected-date-label').textContent = 'Agenda del día';
  viewMode = 'day';
  document.querySelectorAll('.pill').forEach(p => p.classList.remove('active'));
  document.querySelector('[data-view="day"]').classList.add('active');
 
  // On mobile, collapse the calendar after selecting a date
  if (window.innerWidth <= 768) {
    const collapsible = document.getElementById('calendarCollapsible');
    const toggle = document.getElementById('toggleCalendar');
    collapsible.classList.add('collapsed');
    toggle.classList.remove('open');
  }
}
 
function updateTodayCount() {
  const ds = dateStr(today.getFullYear(), today.getMonth(), today.getDate());
  document.getElementById('todayCount').textContent = getApptsForDate(ds).length;
}
 
// ── Appointments Render ────────────────────────────────
function renderAppts() {
  const container = document.getElementById('apptsList');
  let list = [];
 
  if (viewMode === 'all') {
    list = [...appointments].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  } else if (selectedDate) {
    list = getApptsForDate(selectedDate);
  }
 
  if (list.length === 0) {
    container.innerHTML = `
      <div class="empty-placeholder">
        <div class="empty-icon">${viewMode === 'all' ? '📋' : '🗓️'}</div>
        <p>${viewMode === 'all' ? 'No hay citas registradas.' : 'No hay citas para este día.'}</p>
      </div>`;
    return;
  }
 
  const badgeClass = type => {
    const m = { 'Consulta': 'badge-consulta', 'Seguimiento': 'badge-seguimiento', 'Urgencia': 'badge-urgencia', 'Reunión': 'badge-reunión' };
    return m[type] || 'badge-consulta';
  };
 
  container.innerHTML = list.map(a => `
    <div class="appt-card" id="appt-${a.id}">
      <div class="appt-card-body">
        <div class="appt-time-block">
          <div class="appt-time">${a.time}</div>
          <div class="appt-duration">${a.duration}min</div>
        </div>
        <div class="appt-divider"></div>
        <div class="appt-info">
          <div class="appt-client">${a.client}</div>
          <div class="appt-meta">
            <span class="appt-badge ${badgeClass(a.type)}">${a.type}</span>
            ${viewMode === 'all' ? `<span class="appt-date-label">${fmt(a.date)}</span>` : ''}
          </div>
          ${a.notes ? `<div class="appt-notes">${a.notes}</div>` : ''}
        </div>
        <div class="appt-actions">
          <button class="appt-btn" onclick="openEdit(${a.id})" title="Editar">✏</button>
          <button class="appt-btn del" onclick="deleteAppt(${a.id})" title="Eliminar">✕</button>
        </div>
      </div>
    </div>
  `).join('');
}
 
// ── CRUD ───────────────────────────────────────────────
function openEdit(id) {
  const a = appointments.find(x => x.id === id);
  if (!a) return;
  editingId = id;
  document.getElementById('modalTitle').textContent = 'Editar Cita';
  document.getElementById('fClient').value = a.client;
  document.getElementById('fDate').value = a.date;
  document.getElementById('fTime').value = a.time;
  document.getElementById('fDuration').value = a.duration;
  document.getElementById('fType').value = a.type;
  document.getElementById('fNotes').value = a.notes;
  document.getElementById('modal').classList.add('open');
}
 
function deleteAppt(id) {
  if (!confirm('¿Eliminar esta cita?')) return;
  appointments = appointments.filter(x => x.id !== id);
  save();
  renderAppts();
  renderCalendar();
}
 
// ── Modal ──────────────────────────────────────────────
function openNewModal() {
  editingId = null;
  document.getElementById('modalTitle').textContent = 'Nueva Cita';
  document.getElementById('apptForm').reset();
  if (selectedDate) document.getElementById('fDate').value = selectedDate;
  document.getElementById('modal').classList.add('open');
}
 
function closeModal() { document.getElementById('modal').classList.remove('open'); }
 
document.getElementById('openNewAppt').addEventListener('click', openNewModal);
document.getElementById('closeModal').addEventListener('click', closeModal);
document.getElementById('cancelModal').addEventListener('click', closeModal);
document.getElementById('modal').addEventListener('click', e => {
  if (e.target === document.getElementById('modal')) closeModal();
});
 
document.getElementById('apptForm').addEventListener('submit', e => {
  e.preventDefault();
  const a = {
    client: document.getElementById('fClient').value.trim(),
    date: document.getElementById('fDate').value,
    time: document.getElementById('fTime').value,
    duration: parseInt(document.getElementById('fDuration').value),
    type: document.getElementById('fType').value,
    notes: document.getElementById('fNotes').value.trim(),
  };
 
  if (editingId) {
    const idx = appointments.findIndex(x => x.id === editingId);
    appointments[idx] = { ...appointments[idx], ...a };
  } else {
    appointments.push({ id: genId(), ...a });
    if (!selectedDate) selectDate(a.date);
  }
 
  save();
  closeModal();
  renderCalendar();
  renderAppts();
});
 
// ── View Pill ──────────────────────────────────────────
document.querySelectorAll('.pill').forEach(p => {
  p.addEventListener('click', () => {
    document.querySelectorAll('.pill').forEach(x => x.classList.remove('active'));
    p.classList.add('active');
    viewMode = p.dataset.view;
    if (viewMode === 'all') {
      document.getElementById('selectedDateTitle').textContent = 'Todas las citas';
      document.querySelector('.selected-date-label').textContent = 'Agenda completa';
    } else if (selectedDate) {
      document.getElementById('selectedDateTitle').textContent = fmt(selectedDate);
    }
    renderAppts();
  });
});
 
// ── Nav ────────────────────────────────────────────────
document.getElementById('prevMonth').addEventListener('click', () => {
  currentMonth--; if (currentMonth < 0) { currentMonth = 11; currentYear--; }
  renderCalendar();
});
document.getElementById('nextMonth').addEventListener('click', () => {
  currentMonth++; if (currentMonth > 11) { currentMonth = 0; currentYear++; }
  renderCalendar();
});
 
// ── Mobile calendar toggle ─────────────────────────────
document.getElementById('toggleCalendar').addEventListener('click', () => {
  const collapsible = document.getElementById('calendarCollapsible');
  const toggle = document.getElementById('toggleCalendar');
  const isCollapsed = collapsible.classList.contains('collapsed');
  collapsible.classList.toggle('collapsed', !isCollapsed);
  toggle.classList.toggle('open', !isCollapsed);
});
 
// ── Init ───────────────────────────────────────────────
currentYear = today.getFullYear();
currentMonth = today.getMonth();
selectedDate = dateStr(currentYear, currentMonth, today.getDate());
renderCalendar();
document.getElementById('selectedDateTitle').textContent = fmt(selectedDate);
renderAppts();