const optionButtons = document.querySelectorAll(".option-button");
const profileSection = document.querySelector("#profile-section");
const passwordSection = document.querySelector("#password-section");
const passwordMessage = document.querySelector("#password-message");

requireSignIn();
api('/api/me').then((user) => {
  document.querySelector('#profile-name').textContent = user.name;
  document.querySelector('#profile-email').textContent = user.email;
  renderProfilePictures(user);
}).catch(signOut);

optionButtons.forEach(function(button) {
  button.addEventListener("click", function() {
    optionButtons.forEach(function(item) {
      item.classList.remove("active");
    });

    button.classList.add("active");
    profileSection.classList.add("hidden");
    passwordSection.classList.add("hidden");

    document.querySelector("#" + button.dataset.section).classList.remove("hidden");
  });
});

passwordSection.addEventListener("submit", async function(event) {
  event.preventDefault();
  if (document.querySelector('#new-password').value !== document.querySelector('#confirm-password').value) { passwordMessage.textContent = 'New passwords do not match.'; return; }
  try {
    const result = await api('/api/account/password', { method: 'POST', body: JSON.stringify({ currentPassword: document.querySelector('#current-password').value, newPassword: document.querySelector('#new-password').value }) });
    passwordMessage.textContent = result.message;
    passwordSection.reset();
  } catch (error) { passwordMessage.textContent = error.message; }
});

const pictureInput = document.querySelector('#profile-picture');
const pictureMessage = document.querySelector('#profile-picture-message');

pictureInput.addEventListener('change', async () => {
  const file = pictureInput.files[0];
  if (!file) return;
  if (file.size > 2 * 1024 * 1024) { pictureMessage.textContent = 'Choose an image no larger than 2 MB.'; return; }
  try {
    const profilePicture = await imageFileToDataUrl(file);
    const result = await api('/api/account/profile-picture', { method: 'PUT', body: JSON.stringify({ profilePicture }) });
    const user = await api('/api/me');
    renderProfilePictures(user);
    pictureMessage.textContent = result.message;
    pictureInput.value = '';
  } catch (error) { pictureMessage.textContent = error.message; }
});

document.querySelector('#remove-picture').addEventListener('click', async () => {
  try {
    const result = await api('/api/account/profile-picture', { method: 'PUT', body: JSON.stringify({ profilePicture: null }) });
    const user = await api('/api/me');
    renderProfilePictures(user);
    pictureMessage.textContent = result.message;
    pictureInput.value = '';
  } catch (error) { pictureMessage.textContent = error.message; }
});
