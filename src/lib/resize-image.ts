/** Downscale + re-encode to a small JPEG in the browser before upload. Fixes
 *  huge phone photos (>5MB) and normalises format, so the server always gets a
 *  tidy JPEG. Throws a friendly message if the file can't be decoded (e.g. HEIC
 *  on browsers that can't read it). */
export async function resizeImage(file: File, maxDim = 800, quality = 0.85): Promise<File> {
  let bitmap: ImageBitmap
  try { bitmap = await createImageBitmap(file) }
  catch { throw new Error("Couldn't read this image — try a JPEG or PNG (HEIC isn't supported).") }
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height))
  const w = Math.max(1, Math.round(bitmap.width * scale))
  const h = Math.max(1, Math.round(bitmap.height * scale))
  const canvas = document.createElement("canvas")
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Your browser can't process images here.")
  ctx.drawImage(bitmap, 0, 0, w, h)
  bitmap.close()
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", quality))
  if (!blob) throw new Error("Couldn't process this image.")
  return new File([blob], "photo.jpg", { type: "image/jpeg" })
}
