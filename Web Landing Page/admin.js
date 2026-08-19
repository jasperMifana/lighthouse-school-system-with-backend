requireSignIn();

const escapeHtml = (value = '') => String(value).replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[character]);
const approvalActions = () => '<div class="approval-actions"><button type="button" class="approval-action approve" data-status="Approved">Approve</button><button type="button" class="approval-action reject" data-status="Rejected">Reject</button></div>';
const equipmentList = (equipment = []) => equipment.length ? `<ul class="equipment-details">${equipment.map((item) => `<li>${escapeHtml(item.name)} <strong>× ${Number(item.quantity) || 0}</strong></li>`).join('')}</ul>` : '<p>No equipment requested.</p>';

function reservationCard(request) {
  return `<article class="admin-request" data-id="${request.id}" data-kind="reservation"><div class="request-info"><strong>${escapeHtml(request.event)}</strong><p>${escapeHtml(request.facility)} · ${escapeHtml(request.startDate)} ${escapeHtml(request.startTime)} to ${escapeHtml(request.endDate)} ${escapeHtml(request.endTime)}</p><small>Submitted by ${escapeHtml(request.requester.name)} (${escapeHtml(request.requester.email)})</small><details class="request-details"><summary>View full reservation details</summary><dl><div><dt>Event</dt><dd>${escapeHtml(request.event)}</dd></div><div><dt>Facility</dt><dd>${escapeHtml(request.facility)}</dd></div><div><dt>Schedule</dt><dd>${escapeHtml(request.startDate)} ${escapeHtml(request.startTime)} – ${escapeHtml(request.endDate)} ${escapeHtml(request.endTime)}</dd></div><div><dt>Equipment</dt><dd>${equipmentList(request.equipment)}</dd></div></dl></details></div><div class="request-controls"><span class="current-status">${escapeHtml(request.status)}</span>${approvalActions()}</div><p class="request-message"></p></article>`;
}
function repairCard(request) {
  const photos = (request.photos || []).map((photo, index) => `<a href="${photo}" target="_blank" rel="noopener"><img class="repair-photo" src="${photo}" alt="Submitted repair photo ${index + 1}"></a>`).join('');
  return `<article class="admin-request" data-id="${request.id}" data-kind="repair"><div class="request-info"><strong>${escapeHtml(request.building)} · Room ${escapeHtml(request.room)}</strong><p>${escapeHtml(request.description)}</p><small>Submitted by ${escapeHtml(request.requester.name)} (${escapeHtml(request.requester.email)})</small>${photos ? `<div class="submitted-photos"><b>Submitted photos</b><div class="repair-photos">${photos}</div></div>` : '<p class="no-photos">No photos attached.</p>'}</div><div class="request-controls"><label>Assigned staff<input class="assigned-staff" value="${escapeHtml(request.assignedStaff || '')}" placeholder="Staff member name"></label><span class="current-status">${escapeHtml(request.status)}</span>${approvalActions()}</div><p class="request-message"></p></article>`;
}
async function loadRequests() {
  try {
    const data = await api('/api/admin/requests');
    document.querySelector('#reservation-total').textContent = `${data.reservations.length} total`;
    document.querySelector('#repair-total').textContent = `${data.repairs.length} total`;
    document.querySelector('#admin-reservations').innerHTML = data.reservations.length ? data.reservations.map(reservationCard).join('') : '<p class="empty-state">No reservation requests yet.</p>';
    document.querySelector('#admin-repairs').innerHTML = data.repairs.length ? data.repairs.map(repairCard).join('') : '<p class="empty-state">No maintenance requests yet.</p>';
  } catch (_) { window.location.replace('dashboard.html'); }
}
document.addEventListener('click', async (event) => {
  const button = event.target.closest('.approval-action');
  if (!button) return;
  const card = button.closest('.admin-request');
  const message = card.querySelector('.request-message');
  const kind = card.dataset.kind;
  const status = button.dataset.status;
  const body = kind === 'repair' ? { status, assignedStaff: card.querySelector('.assigned-staff').value } : { status };
  card.querySelectorAll('.approval-action').forEach((action) => { action.disabled = true; });
  try {
    await api(`/api/admin/${kind === 'repair' ? 'repairs' : 'reservations'}/${card.dataset.id}`, { method: 'PATCH', body: JSON.stringify(body) });
    message.textContent = `Request ${status.toLowerCase()}.`;
    card.querySelector('.current-status').textContent = status;
  } catch (error) { message.textContent = error.message; }
  card.querySelectorAll('.approval-action').forEach((action) => { action.disabled = false; });
});
loadRequests();
const adminCalendar = createReservationCalendar({ calendarId: 'admin-calendar', titleId: 'admin-calendar-title' });
adminCalendar.load();
window.setInterval(() => { adminCalendar.load(); loadRequests(); }, 15000);
