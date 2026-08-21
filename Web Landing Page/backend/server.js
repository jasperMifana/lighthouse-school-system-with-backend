const crypto = require('crypto');
const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data.json');
const APP_ROOT = path.join(__dirname, '..');
const sessions = new Map();
const ADMIN_EMAIL = 'admin@lighthouse.local';
const ADMIN_PASSWORD = 'Admin123!';

function readData() {
  if (!fs.existsSync(DATA_FILE)) return { users: [], reservations: [], repairs: [] };
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}
function saveData(data) { fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2)); }
function hash(password, salt = crypto.randomBytes(16).toString('hex')) {
  return { salt, value: crypto.scryptSync(password, salt, 64).toString('hex') };
}
function ensureAdminAccount() {
  const data = readData();
  if (data.users.some((user) => user.role === 'admin')) return;
  data.users.push({ id: crypto.randomUUID(), name: 'Lighthouse Administrator', email: ADMIN_EMAIL, passwordHash: hash(ADMIN_PASSWORD), role: 'admin', createdAt: new Date().toISOString() });
  saveData(data);
}
function currentUser(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  const userId = sessions.get(token);
  const user = readData().users.find((item) => item.id === userId);
  if (!user) return res.status(401).json({ error: 'Please sign in first.' });
  req.user = user;
  next();
}
function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Administrator access is required.' });
  next();
}

app.use(express.json({ limit: '10mb' }));
app.use(express.static(APP_ROOT));
app.use(express.static(path.join(APP_ROOT, 'public')));
app.use(express.static(path.join(APP_ROOT, 'scripts')));
app.use(express.static(path.join(APP_ROOT, 'styles')));
app.use(express.static(path.join(APP_ROOT, 'templates')));

app.get('/', (req, res) => res.sendFile(path.join(APP_ROOT, 'templates', 'index.html')));

function isImageDataUrl(value) {
  return typeof value === 'string'
    && /^data:image\/(png|jpeg|avif);base64,[A-Za-z0-9+/=]+$/.test(value)
    && value.length <= 2800000;
}

app.post('/api/auth/register', (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password || password.length < 8) return res.status(400).json({ error: 'Enter a name, valid email, and password of at least 8 characters.' });
  const data = readData();
  if (data.users.some((user) => user.email.toLowerCase() === email.toLowerCase())) return res.status(409).json({ error: 'An account already uses this email.' });
  const passwordHash = hash(password);
  const user = { id: crypto.randomUUID(), name: name.trim(), email: email.trim().toLowerCase(), passwordHash, role: 'student', createdAt: new Date().toISOString() };
  data.users.push(user); saveData(data);
  res.status(201).json({ message: 'Account created. You can now sign in.' });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  const user = readData().users.find((item) => item.email === String(email).trim().toLowerCase());
  if (!user || hash(password || '', user.passwordHash.salt).value !== user.passwordHash.value) return res.status(401).json({ error: 'Incorrect email or password.' });
  const token = crypto.randomUUID(); sessions.set(token, user.id);
  res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role || 'student' } });
});

app.post('/api/auth/logout', currentUser, (req, res) => { sessions.delete(req.headers.authorization.replace('Bearer ', '')); res.status(204).end(); });
app.get('/api/me', currentUser, (req, res) => res.json({ id: req.user.id, name: req.user.name, email: req.user.email, role: req.user.role || 'student', profilePicture: req.user.profilePicture || null }));

app.post('/api/reservations', currentUser, (req, res) => {
  const { event, facility, equipment, startDate, startTime, endDate, endTime } = req.body;
  if (!event || !facility || !startDate || !startTime || !endDate || !endTime || !Array.isArray(equipment) || !equipment.length) return res.status(400).json({ error: 'Complete all reservation fields.' });
  const data = readData();
  const request = { id: crypto.randomUUID(), userId: req.user.id, event, facility, equipment, startDate, startTime, endDate, endTime, status: 'Pending', notificationRead: false, createdAt: new Date().toISOString() };
  data.reservations.push(request); saveData(data);
  res.status(201).json({ request });
});

app.post('/api/repairs', currentUser, (req, res) => {
  const { building, floor, room, description, photos = [] } = req.body;
  if (!building || !floor || !room || !description) return res.status(400).json({ error: 'Complete all required repair fields.' });
  if (!Array.isArray(photos) || photos.length > 3 || !photos.every(isImageDataUrl)) return res.status(400).json({ error: 'Upload up to 3 JPG, PNG, or AVIF photos, each no larger than 2 MB.' });
  const data = readData();
  const request = { id: crypto.randomUUID(), userId: req.user.id, building, floor, room, description, photos, status: 'Pending', notificationRead: false, createdAt: new Date().toISOString() };
  data.repairs.push(request); saveData(data);
  res.status(201).json({ request });
});

app.get('/api/requests', currentUser, (req, res) => {
  const data = readData();
  res.json({ reservations: data.reservations.filter((r) => r.userId === req.user.id), repairs: data.repairs.filter((r) => r.userId === req.user.id) });
});

app.get('/api/calendar', currentUser, (req, res) => {
  const data = readData();
  const reservations = data.reservations
    .filter((request) => request.status === 'Approved')
    .map(({ id, event, facility, startDate, startTime, endDate, endTime }) => ({ id, event, facility, startDate, startTime, endDate, endTime }));
  res.json({ reservations });
});

app.get('/api/notifications', currentUser, (req, res) => {
  const data = readData();
  const requests = [...data.reservations, ...data.repairs].filter((request) => request.userId === req.user.id);
  res.json({ unreadCount: requests.filter((request) => request.notificationRead !== true).length });
});

app.patch('/api/notifications/read-all', currentUser, (req, res) => {
  const data = readData();
  [...data.reservations, ...data.repairs].filter((request) => request.userId === req.user.id).forEach((request) => { request.notificationRead = true; });
  saveData(data);
  res.json({ message: 'All notifications marked as read.' });
});

app.post('/api/account/password', currentUser, (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!newPassword || newPassword.length < 8 || hash(currentPassword || '', req.user.passwordHash.salt).value !== req.user.passwordHash.value) return res.status(400).json({ error: 'Check your current password; new passwords need at least 8 characters.' });
  const data = readData(); const user = data.users.find((item) => item.id === req.user.id);
  user.passwordHash = hash(newPassword); saveData(data);
  res.json({ message: 'Password changed successfully.' });
});

app.put('/api/account/profile-picture', currentUser, (req, res) => {
  const { profilePicture } = req.body;
  if (profilePicture !== null && !isImageDataUrl(profilePicture)) return res.status(400).json({ error: 'Choose a JPG, PNG, or AVIF image no larger than 2 MB.' });
  const data = readData();
  const user = data.users.find((item) => item.id === req.user.id);
  user.profilePicture = profilePicture;
  saveData(data);
  res.json({ message: profilePicture ? 'Profile picture updated.' : 'Profile picture removed.', profilePicture });
});

app.get('/api/admin/requests', currentUser, requireAdmin, (req, res) => {
  const data = readData();
  const users = new Map(data.users.map((user) => [user.id, { name: user.name, email: user.email }]));
  const addRequester = (request) => ({ ...request, requester: users.get(request.userId) || { name: 'Unknown user', email: '' } });
  res.json({
    reservations: data.reservations.map(addRequester).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    repairs: data.repairs.map(addRequester).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  });
});

app.patch('/api/admin/reservations/:id', currentUser, requireAdmin, (req, res) => {
  const allowedStatuses = ['Approved', 'Rejected'];
  if (!allowedStatuses.includes(req.body.status)) return res.status(400).json({ error: 'Choose a valid status.' });
  const data = readData();
  const request = data.reservations.find((item) => item.id === req.params.id);
  if (!request) return res.status(404).json({ error: 'Reservation request not found.' });
  request.status = req.body.status;
  request.notificationRead = false;
  saveData(data);
  res.json({ request });
});

app.patch('/api/admin/repairs/:id', currentUser, requireAdmin, (req, res) => {
  const allowedStatuses = ['Approved', 'Rejected'];
  const { status, assignedStaff = '' } = req.body;
  if (!allowedStatuses.includes(status) || typeof assignedStaff !== 'string' || assignedStaff.trim().length > 100) return res.status(400).json({ error: 'Choose a valid status and staff member.' });
  const data = readData();
  const request = data.repairs.find((item) => item.id === req.params.id);
  if (!request) return res.status(404).json({ error: 'Maintenance request not found.' });
  request.status = status;
  request.assignedStaff = assignedStaff.trim();
  request.notificationRead = false;
  saveData(data);
  res.json({ request });
});

ensureAdminAccount();
app.listen(PORT, () => console.log(`Lighthouse is running at http://localhost:${PORT}`));
