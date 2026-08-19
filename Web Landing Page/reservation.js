requireSignIn();
const fields = {
  event: document.querySelector('#event-name'),
  facility: document.querySelector('#facility'),
  startDate: document.querySelector('#start-date'),
  endDate: document.querySelector('#end-date'),
  startTime: document.querySelector('#start-time'),
  endTime: document.querySelector('#end-time')
};

const summary = {
  event: document.querySelector('#summary-event'),
  facility: document.querySelector('#summary-facility'),
  equipment: document.querySelector('#summary-equipment'),
  startDate: document.querySelector('#summary-start-date'),
  endDate: document.querySelector('#summary-end-date'),
  startTime: document.querySelector('#summary-start-time'),
  endTime: document.querySelector('#summary-end-time')
};

function updateRemoveButtons() {
  const removeButtons = document.querySelectorAll('.remove-equipment');
  const hasOnlyOneRow = removeButtons.length === 1;
  removeButtons.forEach((button) => { button.disabled = hasOnlyOneRow; });
}

function updateSummary() {
  summary.event.textContent = fields.event.value || '—';
  summary.facility.textContent = fields.facility.value || '—';
  summary.startDate.textContent = fields.startDate.value || '—';
  summary.endDate.textContent = fields.endDate.value || '—';
  summary.startTime.textContent = fields.startTime.value || '—';
  summary.endTime.textContent = fields.endTime.value || '—';

  const rows = document.querySelectorAll('.equipment-row');
  summary.equipment.replaceChildren();
  let hasEquipment = false;

  rows.forEach((row, index) => {
    const name = row.querySelector('.equipment').value;
    const quantity = row.querySelector('.equipment-quantity').value;
    if (!name) return;

    const line = document.createElement('span');
    line.className = 'equipment-summary-line';
    line.textContent = `${index + 1}. ${name}${quantity ? ` (${quantity})` : ''}`;
    summary.equipment.appendChild(line);
    hasEquipment = true;
  });

  if (!hasEquipment) summary.equipment.textContent = '—';
}

function connectEquipmentRow(row) {
  row.querySelectorAll('input, select').forEach((field) => field.addEventListener('input', updateSummary));
  row.querySelector('.remove-equipment').addEventListener('click', () => {
    row.remove();
    updateRemoveButtons();
    updateSummary();
  });
}

function addEquipmentRow() {
  const newRow = document.createElement('div');
  newRow.className = 'equipment-row';
  newRow.innerHTML = `
    <select class="equipment" required><option value="">Select equipment</option><option>Tables and Chairs</option><option>Projector</option><option>Sound System</option></select>
    <input class="equipment-quantity" type="number" min="1" placeholder="Quantity" required>
    <button class="remove-equipment" type="button" aria-label="Remove equipment">Remove</button>
  `;
  document.querySelector('#equipment-list').appendChild(newRow);
  connectEquipmentRow(newRow);
  updateRemoveButtons();
}

Object.values(fields).forEach((field) => field.addEventListener('input', updateSummary));
document.querySelectorAll('.equipment-row').forEach(connectEquipmentRow);
document.querySelector('#add-equipment').addEventListener('click', addEquipmentRow);
updateRemoveButtons();

document.querySelector('#reservation-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;

  if (form.checkValidity()) {
    const equipment = [...document.querySelectorAll('.equipment-row')].map((row) => ({ name: row.querySelector('.equipment').value, quantity: Number(row.querySelector('.equipment-quantity').value) }));
    try {
      await api('/api/reservations', { method: 'POST', body: JSON.stringify({ event: fields.event.value, facility: fields.facility.value, equipment, startDate: fields.startDate.value, startTime: fields.startTime.value, endDate: fields.endDate.value, endTime: fields.endTime.value }) });
      updateNotificationBadges();
      document.querySelector('#form-message').textContent = 'Your reservation request has been sent for approval.';
      form.reset(); updateSummary();
    } catch (error) { document.querySelector('#form-message').textContent = error.message; }
  } else {
    form.reportValidity();
  }
});
