const API_TOKEN = 'lighthouseToken';
function authHeaders() { const token = localStorage.getItem(API_TOKEN); return token ? { Authorization: `Bearer ${token}` } : {}; }
async function api(url, options = {}) {
  const response = await fetch(url, { ...options, headers: { 'Content-Type': 'application/json', ...authHeaders(), ...options.headers } });
  const body = response.status === 204 ? {} : await response.json();
  if (!response.ok) throw new Error(body.error || 'Something went wrong.');
  return body;
}
function requireSignIn() { if (!localStorage.getItem(API_TOKEN)) window.location.replace('signin.html'); }
function signOut() { localStorage.removeItem(API_TOKEN); window.location.replace('signin.html'); }
function initialsFor(name = '') {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return (words.slice(0, 2).map((word) => word[0]).join('') || 'U').toUpperCase();
}
function initialsAvatar(name) {
  const initials = initialsFor(name);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#0a276e"/><text x="50" y="55" text-anchor="middle" dominant-baseline="middle" font-family="Arial, sans-serif" font-size="42" font-weight="700" fill="#ffdc00">${initials}</text></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}
function renderProfilePictures(user) {
  const image = user.profilePicture || initialsAvatar(user.name);
  document.querySelectorAll('.profile-image, .settings-profile-image').forEach((element) => {
    element.src = image;
    element.alt = user.profilePicture ? `${user.name}'s profile picture` : `${initialsFor(user.name)} initials avatar`;
  });
  document.querySelectorAll('.admin-only').forEach((element) => element.classList.toggle('hidden', user.role !== 'admin'));
}
function imageFileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('The selected image could not be read.'));
    reader.readAsDataURL(file);
  });
}
async function updateNotificationBadges() {
  if (!localStorage.getItem(API_TOKEN)) return;
  try {
    const { unreadCount } = await api('/api/notifications');
    document.querySelectorAll('.nav-badge').forEach((badge) => {
      badge.textContent = unreadCount;
      badge.hidden = unreadCount === 0;
    });
  } catch (_) {}
}
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.signout').forEach((link) => link.addEventListener('click', (event) => { event.preventDefault(); signOut(); }));
  if (localStorage.getItem(API_TOKEN)) {
    api('/api/me').then(renderProfilePictures).catch(() => {});
    updateNotificationBadges();
    window.setInterval(updateNotificationBadges, 15000);
  }
});
