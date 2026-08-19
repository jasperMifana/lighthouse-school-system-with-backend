requireSignIn();

const escapeHtml = (value = '') => String(value).replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[character]);
const notificationMessage = (type, request) => {
  const subject = type === 'Reservation' ? `reservation for ${request.facility}` : `maintenance request for Room ${request.room}`;
  if (request.status === 'Approved') return `Your ${subject} has been approved.`;
  if (request.status === 'Rejected') return `Your ${subject} was not approved.`;
  if (request.status === 'Completed') return `Your ${subject} has been completed.`;
  return `Your ${subject} has been submitted and is pending review.`;
};

async function loadNotifications() {
  try {
    const { reservations, repairs } = await api('/api/requests');
    const container = document.querySelector('#notification-items');
    const requests = [
      ...reservations.map((request) => ({ title: 'Reservation request', message: notificationMessage('Reservation', request), status: request.status, date: request.createdAt, read: request.notificationRead === true })),
      ...repairs.map((request) => ({ title: 'Maintenance request', message: notificationMessage('Maintenance', request), status: request.status, date: request.createdAt, read: request.notificationRead === true }))
    ].sort((a, b) => new Date(b.date) - new Date(a.date));
    if (!requests.length) { container.innerHTML = '<p class="empty-state">No notifications yet.</p>'; return; }
    container.innerHTML = requests.map((item) => `<article class="full-notification${item.read ? '' : ' unread'}"><span class="notice-mark${item.read ? ' read' : ''}" aria-hidden="true"></span><div><strong>${item.title}</strong><p>${escapeHtml(item.message)}</p><time>${new Date(item.date).toLocaleString()}</time></div><span class="status-chip">${escapeHtml(item.status)}</span></article>`).join('');
  } catch (_) { signOut(); }
}

document.querySelector('#mark-all-read').addEventListener('click', async (event) => {
  event.currentTarget.disabled = true;
  try {
    await api('/api/notifications/read-all', { method: 'PATCH' });
    await updateNotificationBadges();
    await loadNotifications();
  } finally { event.currentTarget.disabled = false; }
});

loadNotifications();
