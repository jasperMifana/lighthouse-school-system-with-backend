requireSignIn();
Promise.all([api('/api/me'), api('/api/requests')]).then(([user, requests]) => {
  document.querySelector('#welcome-name').textContent = user.name;
  const pendingReservations = requests.reservations.filter((request) => request.status === 'Pending').length;
  const pendingRepairs = requests.repairs.filter((request) => request.status === 'Pending').length;
  document.querySelector('#reservation-count').textContent = `${pendingReservations} request${pendingReservations === 1 ? '' : 's'} pending`;
  document.querySelector('#repair-count').textContent = `${pendingRepairs} request${pendingRepairs === 1 ? '' : 's'} pending`;

  const latest = (items) => [...items].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];
  const statusMessage = (type, status) => {
    const subject = type === 'Reservation' ? 'reservation request' : 'maintenance request';
    if (status === 'Approved') return `Your ${subject} has been approved.`;
    if (status === 'Rejected') return `Your ${subject} was not approved.`;
    if (status === 'Completed') return `Your ${subject} has been completed.`;
    return `Your ${subject} is ${type === 'Reservation' ? 'pending approval' : 'pending review'}.`;
  };
  const createCard = (type, request) => request
    ? `<article><strong>${type} request</strong><p>${statusMessage(type, request.status)}</p><span>${request.status}</span></article>`
    : `<article><strong>${type} request</strong><p>No ${type.toLowerCase()} requests yet.</p><span>None</span></article>`;

  document.querySelector('#request-statuses').innerHTML = [
    createCard('Reservation', latest(requests.reservations)),
    createCard('Maintenance', latest(requests.repairs))
  ].join('');
}).catch(signOut);

const dashboardCalendar = createReservationCalendar({ calendarId: 'dashboard-calendar', titleId: 'calendar-month-title', summaryId: 'calendar-summary' });
dashboardCalendar.load();
window.setInterval(() => dashboardCalendar.load(), 15000);
