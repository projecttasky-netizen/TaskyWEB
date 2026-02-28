
/**
 * Extracts the dominant color from an image URL.
 * Uses a small canvas to sample the image.
 */
export const extractDominantColor = (url: string): Promise<string> => {
  return new Promise((resolve) => {
    if (!url || !url.startsWith('http')) {
      return resolve('#ea580c'); // Default orange for invalid URLs
    }

    const img = new Image();
    img.crossOrigin = "Anonymous";
    
    // Add a cache-busting parameter to help with some CORS issues
    const proxiedUrl = url.includes('?') ? `${url}&t=${Date.now()}` : `${url}?t=${Date.now()}`;
    img.src = url; 

    const timeout = setTimeout(() => {
      resolve('#ea580c');
    }, 3000);

    img.onload = () => {
      clearTimeout(timeout);
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve('#ea580c');

        canvas.width = 50;
        canvas.height = 50;
        ctx.drawImage(img, 0, 0, 50, 50);

        const data = ctx.getImageData(0, 0, 50, 50).data;
        let r = 0, g = 0, b = 0, count = 0;

        for (let i = 0; i < data.length; i += 4) {
          const alpha = data[i + 3];
          if (alpha < 128) continue; 

          const pixelR = data[i];
          const pixelG = data[i + 1];
          const pixelB = data[i + 2];

          const brightness = (pixelR + pixelG + pixelB) / 3;
          // Avoid pure white, pure black, or extreme greys
          if (brightness > 230 || brightness < 25) continue;
          
          // Check for "greyness" (low saturation)
          const max = Math.max(pixelR, pixelG, pixelB);
          const min = Math.min(pixelR, pixelG, pixelB);
          if (max - min < 20) continue; 

          r += pixelR;
          g += pixelG;
          b += pixelB;
          count++;
        }

        if (count === 0) return resolve('#ea580c');

        r = Math.floor(r / count);
        g = Math.floor(g / count);
        b = Math.floor(b / count);

        const hex = "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
        resolve(hex);
      } catch (e) {
        resolve('#ea580c');
      }
    };

    img.onerror = () => {
      clearTimeout(timeout);
      resolve('#ea580c');
    };
  });
};
