function escapeCalendarText(value = '') {
  return String(value).replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[character]);
}

function createReservationCalendar({ calendarId, titleId, previousId, nextId, summaryId }) {
  const calendar = document.querySelector(`#${calendarId}`);
  const title = document.querySelector(`#${titleId}`);
  const summary = summaryId ? document.querySelector(`#${summaryId}`) : null;
  let month = new Date();
  month = new Date(month.getFullYear(), month.getMonth(), 1);
  let reservations = [];

  const render = () => {
    const year = month.getFullYear();
    const monthIndex = month.getMonth();
    title.textContent = month.toLocaleString(undefined, { month: 'long', year: 'numeric' });
    const firstWeekday = new Date(year, monthIndex, 1).getDay();
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    const byDay = new Map();
    reservations.filter((request) => {
      const date = new Date(`${request.startDate}T00:00:00`);
      return date.getFullYear() === year && date.getMonth() === monthIndex;
    }).forEach((request) => {
      const day = new Date(`${request.startDate}T00:00:00`).getDate();
      byDay.set(day, [...(byDay.get(day) || []), request]);
    });
    const weekdays = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
    const cells = weekdays.map((day) => `<div class="weekday">${day}</div>`);
    for (let index = 0; index < firstWeekday; index += 1) cells.push('<div></div>');
    for (let day = 1; day <= daysInMonth; day += 1) {
      const events = (byDay.get(day) || []).map((request) => `<span title="${escapeCalendarText(request.facility)}">${escapeCalendarText(request.event)}</span>`).join('');
      cells.push(`<div class="calendar-day${events ? ' event approved-event' : ''}">${day}${events}</div>`);
    }
    calendar.innerHTML = cells.join('');
    if (summary) summary.textContent = `${reservations.length} approved reservation${reservations.length === 1 ? '' : 's'}`;
  };

  const load = async () => {
    try { reservations = (await api('/api/calendar')).reservations; render(); } catch (_) { calendar.innerHTML = '<p class="calendar-error">Unable to load calendar.</p>'; }
  };
  document.querySelector(`#${previousId}`)?.addEventListener('click', () => { month = new Date(month.getFullYear(), month.getMonth() - 1, 1); render(); });
  document.querySelector(`#${nextId}`)?.addEventListener('click', () => { month = new Date(month.getFullYear(), month.getMonth() + 1, 1); render(); });
  return { load };
}
