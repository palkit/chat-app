const MAX_IMAGE_EDGE = 1920;
const MAX_DATA_URL_LENGTH = 10 * 1024 * 1024;

const loadImage = (src) => new Promise((resolve, reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = () => reject(new Error("Could not open this image for editing"));
  image.src = src;
});

export async function cropImageForUpload(src, { aspectRatio, zoom = 1, panX = 0, panY = 0, freeRect }) {
  const image = await loadImage(src);
  const width = image.naturalWidth;
  const height = image.naturalHeight;
  const sourceRatio = width / height;

  if (freeRect) {
    const cropX = width * freeRect.x;
    const cropY = height * freeRect.y;
    const cropWidth = width * freeRect.width;
    const cropHeight = height * freeRect.height;
    const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(cropWidth, cropHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(cropWidth * scale));
    canvas.height = Math.max(1, Math.round(cropHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not prepare this image");
    context.drawImage(image, cropX, cropY, cropWidth, cropHeight, 0, 0, canvas.width, canvas.height);
    let result = canvas.toDataURL("image/webp", 0.84);
    if (!result.startsWith("data:image/webp,")) result = canvas.toDataURL("image/jpeg", 0.84);
    if (result.length > MAX_DATA_URL_LENGTH) throw new Error("This edited photo is too large to send");
    return result;
  }

  if (Math.abs(sourceRatio - aspectRatio) < 0.001 && zoom === 1 && panX === 0 && panY === 0) {
    return src;
  }

  let cropWidth = width;
  let cropHeight = height;
  if (sourceRatio > aspectRatio) cropWidth = height * aspectRatio;
  else cropHeight = width / aspectRatio;
  cropWidth /= zoom;
  cropHeight /= zoom;

  const maxX = Math.max(0, width - cropWidth);
  const maxY = Math.max(0, height - cropHeight);
  const cropX = Math.max(0, Math.min(maxX, maxX / 2 - panX * maxX / 2));
  const cropY = Math.max(0, Math.min(maxY, maxY / 2 - panY * maxY / 2));
  const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(cropWidth, cropHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(cropWidth * scale));
  canvas.height = Math.max(1, Math.round(cropHeight * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not prepare this image");
  context.drawImage(image, cropX, cropY, cropWidth, cropHeight, 0, 0, canvas.width, canvas.height);

  let result = canvas.toDataURL("image/webp", 0.84);
  if (!result.startsWith("data:image/webp,")) result = canvas.toDataURL("image/jpeg", 0.84);
  if (result.length > MAX_DATA_URL_LENGTH) throw new Error("This edited photo is too large to send");
  return result;
}
