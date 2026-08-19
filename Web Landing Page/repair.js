requireSignIn();
const photoInput = document.querySelector('#photos');
const fileName = document.querySelector('#file-name');
const uploadBox = document.querySelector('#upload-box');

function setSelectedPhotos(files) {
  const selected = [...files];
  const invalidFile = selected.find((file) => !['image/png', 'image/jpeg', 'image/avif'].includes(file.type) || file.size > 2 * 1024 * 1024);
  if (selected.length > 3 || invalidFile) {
    photoInput.value = '';
    fileName.textContent = 'Choose up to 3 JPG, PNG, or AVIF photos, each no larger than 2 MB.';
    return false;
  }
  const transfer = new DataTransfer();
  selected.forEach((file) => transfer.items.add(file));
  photoInput.files = transfer.files;
  fileName.textContent = selected.length ? `${selected.length} photo(s) selected` : 'No photos selected';
  return true;
}

photoInput.addEventListener('change', () => setSelectedPhotos(photoInput.files));
['dragenter', 'dragover'].forEach((eventName) => uploadBox.addEventListener(eventName, (event) => { event.preventDefault(); uploadBox.classList.add('drag-over'); }));
['dragleave', 'drop'].forEach((eventName) => uploadBox.addEventListener(eventName, (event) => { event.preventDefault(); uploadBox.classList.remove('drag-over'); }));
uploadBox.addEventListener('drop', (event) => setSelectedPhotos(event.dataTransfer.files));

document.querySelector('#repair-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  if (form.checkValidity()) {
    try {
      const photos = await Promise.all([...photoInput.files].map(imageFileToDataUrl));
      await api('/api/repairs', { method: 'POST', body: JSON.stringify({ building: document.querySelector('#building').value, floor: document.querySelector('#floor').value, room: document.querySelector('#room').value, description: document.querySelector('#description').value, photos }) });
      updateNotificationBadges();
      document.querySelector('#form-message').textContent = 'Your repair request has been sent for review.';
      form.reset(); fileName.textContent = 'No photos selected';
    } catch (error) { document.querySelector('#form-message').textContent = error.message; }
  } else { form.reportValidity(); }
});
