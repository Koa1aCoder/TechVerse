const maxInputSize = 25 * 1024 * 1024;
const maxStoredSize = 200 * 1024;
const supportedTypes = new Set([
  'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp',
  'image/heic', 'image/heif', 'image/heic-sequence', 'image/heif-sequence'
]);
const storedTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

function readDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reader.onabort = () => reject(new Error('The image could not be read. Please choose another file.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('This image could not be opened. Try a JPEG, PNG or WebP photo.'));
    };
    image.src = url;
  });
}

export async function readProfilePicture(file) {
  const knownExtension = typeof file?.name === 'string' && /\.(?:jpe?g|png|webp|gif|bmp|heic|heif)$/i.test(file.name);
  if (!file || !file.size || file.size > maxInputSize || !(supportedTypes.has(file.type) || (!file.type && knownExtension))) {
    throw new Error('Choose an image from your gallery or files, up to 25 MB. SVG files are not supported.');
  }
  const image = await loadImage(file);
  if (!image.naturalWidth || !image.naturalHeight) {
    throw new Error('This image could not be opened. Try another photo.');
  }
  if (storedTypes.has(file.type) && file.size <= maxStoredSize && Math.max(image.naturalWidth, image.naturalHeight) <= 2048) {
    return readDataUrl(file);
  }

  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser could not resize the image. Try another browser or a smaller photo.');
  let scale = Math.min(1, 1024 / Math.max(image.naturalWidth, image.naturalHeight));
  for (let attempt = 0; attempt < 8; attempt++) {
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const data = canvas.toDataURL('image/webp', 0.82);
    const base64 = data.slice(data.indexOf(',') + 1);
    const bytes = base64.length * 3 / 4 - (base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0);
    if (bytes <= maxStoredSize && /^data:image\/(?:png|jpeg|webp);base64,/.test(data)) return data;
    scale *= 0.7;
  }
  throw new Error('This image could not be made small enough to save. Try another photo.');
}
