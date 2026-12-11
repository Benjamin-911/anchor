/**
 * Downscales a photo before it leaves the phone.
 *
 * A 12MP camera photo is several megabytes; 1600px at JPEG 0.7 is a few hundred
 * kilobytes and still legible for reading a syllabus. On a metered connection in
 * Sierra Leone that difference is the feature.
 */
export async function downscaleImage(
  file: File,
  maxEdge = 1600,
  quality = 0.7,
): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Not an image");

  if (typeof createImageBitmap !== "function") {
    throw new Error("This browser cannot resize images");
  }

  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");
    if (!context) throw new Error("No canvas context");
    context.drawImage(bitmap, 0, 0, width, height);

    return canvas.toDataURL("image/jpeg", quality);
  } finally {
    bitmap.close?.();
  }
}
