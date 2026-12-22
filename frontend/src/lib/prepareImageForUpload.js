const MAX_SOURCE_BYTES = 25 * 1024 * 1024;
const MAX_DATA_URL_LENGTH = 10 * 1024 * 1024;
const MAX_IMAGE_EDGE = 1920;

const readAsDataUrl = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(new Error("Could not read this image"));
  reader.readAsDataURL(file);
});

export async function prepareImageForUpload(file) {
  if (file.size > MAX_SOURCE_BYTES) {
    throw new Error("Image is too large. Choose an image under 25 MB.");
  }

  const useOriginal = file.type === "image/gif" || file.type === "image/svg+xml";
  if (useOriginal) {
    const original = await readAsDataUrl(file);
    if (original.length > MAX_DATA_URL_LENGTH) {
      throw new Error("Image is too large to send. Choose a smaller image.");
    }
    return original;
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error("Could not open this image"));
      image.src = objectUrl;
    });

    const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not prepare this image");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    let result = canvas.toDataURL("image/webp", 0.84);
    if (!result.startsWith("data:image/webp,")) {
      const fallbackType = file.type === "image/png" ? "image/png" : "image/jpeg";
      result = canvas.toDataURL(fallbackType, fallbackType === "image/jpeg" ? 0.82 : undefined);
    }
    if (result.length > MAX_DATA_URL_LENGTH) {
      throw new Error("Image is too large to send. Choose a smaller image.");
    }
    return result;
  } catch (error) {
    if (error.message === "Could not open this image") {
      const original = await readAsDataUrl(file);
      if (original.length <= MAX_DATA_URL_LENGTH) return original;
      throw new Error("Image is too large to send. Choose a smaller image.");
    }
    throw error;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
