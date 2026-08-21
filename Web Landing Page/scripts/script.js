// Add a Show / Hide button to a password input if that input is on this page.
function addPasswordButton(inputId, buttonId) {
  const input = document.querySelector(inputId);
  const button = document.querySelector(buttonId);

  if (!input || !button) return;

  button.addEventListener('click', () => {
    const isHidden = input.type === 'password';
    input.type = isHidden ? 'text' : 'password';
    button.textContent = isHidden ? 'Hide' : 'Show';
  });
}

addPasswordButton('#password', '#show-password');
addPasswordButton('#signin-password', '#show-signin-password');

const signupForm = document.querySelector('#signup-form');
if (signupForm) signupForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const message = document.querySelector('#message');
  try {
    await api('/api/auth/register', { method: 'POST', body: JSON.stringify({ name: document.querySelector('#name').value, email: document.querySelector('#email').value, password: document.querySelector('#password').value }) });
    message.textContent = 'Account created. Redirecting you to sign in…';
    setTimeout(() => window.location.href = 'signin.html', 700);
  } catch (error) { message.textContent = error.message; }
});

const signinForm = document.querySelector('#signin-form');
if (signinForm) signinForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const message = document.querySelector('#signin-message');
  try {
    const result = await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ email: document.querySelector('#signin-email').value, password: document.querySelector('#signin-password').value }) });
    localStorage.setItem(API_TOKEN, result.token);
    window.location.href = 'dashboard.html';
  } catch (error) { message.textContent = error.message; }
});

