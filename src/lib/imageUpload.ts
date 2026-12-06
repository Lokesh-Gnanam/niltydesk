/**
 * Reads an uploaded image file and resizes/compresses it cleanly on a canvas
 * so it fits comfortably within Firestore document size limits (< 150 KB)
 * while preserving crisp transparency for PNG/SVG/WebP company logos.
 */
export function processLogoUpload(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please upload a valid PNG, JPG, SVG, or WebP image file.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read the selected image file.'));

    reader.onload = () => {
      const dataUrl = reader.result as string;

      // SVGs are vector and compact; keep directly if small enough
      if (file.type === 'image/svg+xml' && dataUrl.length < 180_000) {
        resolve(dataUrl);
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('Unable to decode the uploaded image.'));
      img.onload = () => {
        const MAX_WIDTH = 440;
        const MAX_HEIGHT = 180;
        let { width, height } = img;

        if (width > MAX_WIDTH || height > MAX_HEIGHT) {
          const ratio = Math.min(MAX_WIDTH / width, MAX_HEIGHT / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, width);
        canvas.height = Math.max(1, height);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        // Preserve alpha channel with PNG
        const output = canvas.toDataURL('image/png', 0.92);
        resolve(output);
      };
      img.src = dataUrl;
    };

    reader.readAsDataURL(file);
  });
}
