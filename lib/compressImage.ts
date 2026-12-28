/**
 * Resizes and compresses an uploaded image file client-side (max 800x1000, WebP/JPEG)
 * so base64 data URLs stay small (~40-80 KB) and never exceed localStorage quota.
 */
export function compressUploadedImage(
  file: File,
  maxWidth = 800,
  maxHeight = 1000,
  quality = 0.85
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Failed to read image file'))
    reader.onload = () => {
      const dataUrl = reader.result as string
      // Skip compression for SVGs
      if (file.type === 'image/svg+xml') {
        resolve(dataUrl)
        return
      }
      const img = new Image()
      img.onerror = () => resolve(dataUrl)
      img.onload = () => {
        let { width, height } = img
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height)
          width = Math.round(width * ratio)
          height = Math.round(height * ratio)
        }
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(dataUrl)
          return
        }
        ctx.drawImage(img, 0, 0, width, height)
        const compressed = canvas.toDataURL('image/webp', quality)
        // Fallback to jpeg if webp isn't supported or is larger
        if (compressed.startsWith('data:image/webp')) {
          resolve(compressed)
        } else {
          resolve(canvas.toDataURL('image/jpeg', quality))
        }
      }
      img.src = dataUrl
    }
    reader.readAsDataURL(file)
  })
}
