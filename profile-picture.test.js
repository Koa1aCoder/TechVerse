import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { readProfilePicture } from './profile-picture.js';

test('profile pictures reject unsupported, empty and oversized files', async () => {
  for (const file of [
    { name: 'photo.svg', type: 'image/svg+xml', size: 100 },
    { name: 'photo.png', type: 'image/png', size: 0 },
    { name: 'photo.jpg', type: 'image/jpeg', size: 25 * 1024 * 1024 + 1 },
    { name: 'document.txt', type: '', size: 100 }
  ]) {
    await assert.rejects(readProfilePicture(file), /Choose an image/);
  }
});
