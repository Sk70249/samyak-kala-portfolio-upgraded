import avatarSkUrl from '../assets/images/avatar_sk_monogram_1795372299146.jpg';

export const AVATAR_IMAGE_URL = avatarSkUrl;

export interface KeyedAvatarAsset {
  canvas: HTMLCanvasElement;
  dataUrl: string;
  width: number;
  height: number;
}

let cachedPromise: Promise<KeyedAvatarAsset> | null = null;

/**
 * Removes the solid white studio backdrop around the 3D avatar using a
 * border-seeded flood-fill + anti-aliased edge decontamination pass.
 * Because keying starts strictly from image borders, bright highlights on
 * the avatar's shirt, buttons, face, and laptop remain 100% intact.
 */
export function loadKeyedAvatar(): Promise<KeyedAvatarAsset> {
  if (cachedPromise) return cachedPromise;

  cachedPromise = new Promise<KeyedAvatarAsset>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';

    img.onload = () => {
      try {
        const maxDim = 960;
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
        const width = Math.max(1, Math.round(img.naturalWidth * scale));
        const height = Math.max(1, Math.round(img.naturalHeight * scale));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          reject(new Error('2D canvas context unavailable'));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        const imageData = ctx.getImageData(0, 0, width, height);
        const data = imageData.data;
        const total = width * height;

        // 0 = unvisited, 1 = pure background, 2 = soft edge fringe
        const mask = new Uint8Array(total);
        const queue = new Int32Array(total);
        let head = 0;
        let tail = 0;

        const isNearWhite = (idx: number) => {
          const p = idx * 4;
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];
          const minC = Math.min(r, g, b);
          const maxC = Math.max(r, g, b);
          const chroma = maxC - minC;
          return minC >= 232 && chroma <= 24;
        };

        const enqueue = (idx: number) => {
          if (mask[idx] === 0 && isNearWhite(idx)) {
            mask[idx] = 1;
            queue[tail++] = idx;
          }
        };

        // Seed all 4 borders
        for (let x = 0; x < width; x++) {
          enqueue(x);
          enqueue((height - 1) * width + x);
        }
        for (let y = 1; y < height - 1; y++) {
          enqueue(y * width);
          enqueue(y * width + (width - 1));
        }

        // 4-connected BFS flood fill across exterior white background
        while (head < tail) {
          const idx = queue[head++];
          const x = idx % width;
          const y = (idx - x) / width;

          if (x > 0) enqueue(idx - 1);
          if (x < width - 1) enqueue(idx + 1);
          if (y > 0) enqueue(idx - width);
          if (y < height - 1) enqueue(idx + width);
        }

        // Clear exterior white pixels to full transparency
        for (let i = 0; i < total; i++) {
          if (mask[i] === 1) {
            data[i * 4 + 3] = 0;
          }
        }

        // Two-ring anti-aliased edge feathering + white fringe decontamination
        for (let pass = 0; pass < 2; pass++) {
          const fringeIndices: number[] = [];
          for (let y = 1; y < height - 1; y++) {
            for (let x = 1; x < width - 1; x++) {
              const idx = y * width + x;
              if (mask[idx] !== 0) continue;

              // Check 8-neighborhood for cleared/fringe background
              let touchesBg = false;
              for (let dy = -1; dy <= 1 && !touchesBg; dy++) {
                for (let dx = -1; dx <= 1; dx++) {
                  if (dx === 0 && dy === 0) continue;
                  const nIdx = (y + dy) * width + (x + dx);
                  if (mask[nIdx] === 1 || (pass === 1 && mask[nIdx] === 2)) {
                    touchesBg = true;
                    break;
                  }
                }
              }

              if (!touchesBg) continue;

              const p = idx * 4;
              const r = data[p];
              const g = data[p + 1];
              const b = data[p + 2];
              const minC = Math.min(r, g, b);
              const maxC = Math.max(r, g, b);
              const chroma = maxC - minC;

              // Softly attenuate bright neutral anti-aliasing fringe pixels
              if (minC > 195 && chroma < 42) {
                const whiteness = Math.min(1, Math.max(0, (minC - 195) / 56));
                const alphaFactor = Math.max(0, 1 - whiteness * (pass === 0 ? 0.92 : 0.52));
                const nextAlpha = Math.round(data[p + 3] * alphaFactor);
                data[p + 3] = nextAlpha;

                // Remove white background contamination from semi-transparent border pixels
                if (nextAlpha > 12 && alphaFactor < 0.98) {
                  const invA = Math.min(2.2, 1 / Math.max(0.45, alphaFactor));
                  data[p] = Math.max(0, Math.min(255, Math.round((r - 255 * (1 - alphaFactor)) * invA)));
                  data[p + 1] = Math.max(0, Math.min(255, Math.round((g - 255 * (1 - alphaFactor)) * invA)));
                  data[p + 2] = Math.max(0, Math.min(255, Math.round((b - 255 * (1 - alphaFactor)) * invA)));
                }
                fringeIndices.push(idx);
              }
            }
          }

          for (let i = 0; i < fringeIndices.length; i++) {
            mask[fringeIndices[i]] = 2;
          }
        }

        ctx.putImageData(imageData, 0, 0);

        resolve({
          canvas,
          dataUrl: canvas.toDataURL('image/png'),
          width,
          height,
        });
      } catch (err) {
        reject(err);
      }
    };

    img.onerror = () => {
      cachedPromise = null;
      reject(new Error('Failed to load avatar image'));
    };

    img.src = AVATAR_IMAGE_URL;
  });

  return cachedPromise;
}
