requireSignIn();
document.querySelector('#back-button').addEventListener('click', () => {
  if (window.history.length > 1) window.history.back();
  else window.location.replace('dashboard.html');
});
const fullCalendar = createReservationCalendar({ calendarId: 'full-calendar', titleId: 'full-calendar-title', previousId: 'previous-month', nextId: 'next-month' });
fullCalendar.load();
window.setInterval(() => fullCalendar.load(), 15000);
