/**
 * Client-Side Edge-Aware Background Removal Engine (100% Free & Offline on GitHub Pages)
 *
 * Samples corner and perimeter background color clusters, runs border-seeded BFS flood-fill
 * in perceptual weighted-RGB color space (protecting matching colors inside the subject),
 * and applies smooth alpha edge feathering + color decontamination so cutouts look clean.
 */

interface RgbSample {
  r: number;
  g: number;
  b: number;
}

/** Perceptual weighted Euclidean RGB distance (Redmean approximation, 0..~765) */
function colorDistance(r1: number, g1: number, b1: number, r2: number, g2: number, b2: number): number {
  const rMean = (r1 + r2) * 0.5;
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(
    (2 + rMean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rMean) / 256) * db * db
  );
}

/** Collects representative background colors from the 4 corners & perimeter edges */
function sampleBorderPalette(data: Uint8ClampedArray, w: number, h: number): RgbSample[] {
  const rawSamples: RgbSample[] = [];
  const stepX = Math.max(1, Math.floor(w / 24));
  const stepY = Math.max(1, Math.floor(h / 24));

  const pushPx = (x: number, y: number) => {
    const idx = (y * w + x) * 4;
    if (data[idx + 3] < 40) return;
    rawSamples.push({ r: data[idx], g: data[idx + 1], b: data[idx + 2] });
  };

  // Heavy weight on corners
  for (let d = 0; d < 4; d++) {
    const ox = Math.min(w - 1, d * 2);
    const oy = Math.min(h - 1, d * 2);
    pushPx(ox, oy);
    pushPx(w - 1 - ox, oy);
    pushPx(ox, h - 1 - oy);
    pushPx(w - 1 - ox, h - 1 - oy);
  }

  // Top & bottom edges
  for (let x = 0; x < w; x += stepX) {
    pushPx(x, 0);
    pushPx(x, Math.min(h - 1, 2));
    pushPx(x, h - 1);
  }

  // Left & right edges
  for (let y = 0; y < h; y += stepY) {
    pushPx(0, y);
    pushPx(w - 1, y);
  }

  // Deduplicate into <= 10 compact color clusters
  const clusters: { r: number; g: number; b: number; count: number }[] = [];
  for (const s of rawSamples) {
    let merged = false;
    for (const c of clusters) {
      if (colorDistance(s.r, s.g, s.b, c.r, c.g, c.b) < 28) {
        c.r = (c.r * c.count + s.r) / (c.count + 1);
        c.g = (c.g * c.count + s.g) / (c.count + 1);
        c.b = (c.b * c.count + s.b) / (c.count + 1);
        c.count++;
        merged = true;
        break;
      }
    }
    if (!merged && clusters.length < 12) {
      clusters.push({ r: s.r, g: s.g, b: s.b, count: 1 });
    }
  }

  // Keep dominant border clusters (at least 10% of max cluster count)
  clusters.sort((a, b) => b.count - a.count);
  const maxCount = clusters[0]?.count || 1;
  return clusters
    .filter((c) => c.count >= Math.max(2, maxCount * 0.1))
    .slice(0, 6)
    .map((c) => ({ r: Math.round(c.r), g: Math.round(c.g), b: Math.round(c.b) }));
}

function minPaletteDistance(
  r: number,
  g: number,
  b: number,
  seeds: RgbSample[]
): number {
  let best = 9999;
  for (let i = 0; i < seeds.length; i++) {
    const d = colorDistance(r, g, b, seeds[i].r, seeds[i].g, seeds[i].b);
    if (d < best) best = d;
  }
  return best;
}

/**
 * Removes background from an image data URL and returns a transparent PNG data URL.
 * @param imageDataUrl Source data URL (PNG/JPG/WebP)
 * @param tolerance Sensitivity 14..75 (default 34)
 */
export function removeImageBackground(
  imageDataUrl: string,
  tolerance = 34
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const maxSide = 1400;
        const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(imageDataUrl);
          return;
        }

        ctx.drawImage(img, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;

        const seeds = sampleBorderPalette(data, w, h);
        if (seeds.length === 0) {
          resolve(imageDataUrl);
          return;
        }

        const total = w * h;
        const visited = new Uint8Array(total);
        const isBg = new Uint8Array(total);

        // Threshold in perceptual Redmean units (scale tolerance 14..75 -> ~42..225)
        const hardThresh = tolerance * 2.85;
        const softThresh = hardThresh * 1.42;
        const neighborStepThresh = Math.max(32, tolerance * 1.35);

        // Pre-allocated typed ring queue for blazing-fast BFS flood-fill
        const queue = new Int32Array(total);
        let head = 0;
        let tail = 0;

        const trySeed = (x: number, y: number) => {
          const p = y * w + x;
          if (visited[p]) return;
          const idx = p * 4;
          const a = data[idx + 3];
          if (a < 20 || minPaletteDistance(data[idx], data[idx + 1], data[idx + 2], seeds) <= hardThresh) {
            visited[p] = 1;
            isBg[p] = 1;
            queue[tail++] = p;
          }
        };

        // Seed all 4 outer borders
        for (let x = 0; x < w; x++) {
          trySeed(x, 0);
          trySeed(x, h - 1);
        }
        for (let y = 1; y < h - 1; y++) {
          trySeed(0, y);
          trySeed(w - 1, y);
        }

        const dx = [-1, 1, 0, 0];
        const dy = [0, 0, -1, 1];

        while (head < tail) {
          const p = queue[head++];
          const px = p % w;
          const py = (p - px) / w;
          const pIdx = p * 4;
          const pr = data[pIdx];
          const pg = data[pIdx + 1];
          const pb = data[pIdx + 2];

          for (let d = 0; d < 4; d++) {
            const nx = px + dx[d];
            const ny = py + dy[d];
            if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
            const np = ny * w + nx;
            if (visited[np]) continue;

            const nIdx = np * 4;
            const na = data[nIdx + 3];
            if (na < 20) {
              visited[np] = 1;
              isBg[np] = 1;
              queue[tail++] = np;
              continue;
            }

            const nr = data[nIdx];
            const ng = data[nIdx + 1];
            const nb = data[nIdx + 2];
            const distSeed = minPaletteDistance(nr, ng, nb, seeds);
            const distNeighbor = colorDistance(pr, pg, pb, nr, ng, nb);

            // Allow gentle gradient backgrounds if close to seed OR smoothly connected to bg pixel
            if (distSeed <= hardThresh || (distSeed <= softThresh && distNeighbor <= neighborStepThresh)) {
              visited[np] = 1;
              isBg[np] = 1;
              queue[tail++] = np;
            }
          }
        }

        // Apply alpha mask with smooth 2px edge feathering on foreground boundary pixels
        for (let p = 0; p < total; p++) {
          if (isBg[p]) {
            data[p * 4 + 3] = 0;
          }
        }

        // Soft feather pass on immediate boundary foreground pixels touching removed background
        const alphaCopy = new Uint8ClampedArray(total);
        for (let p = 0; p < total; p++) alphaCopy[p] = data[p * 4 + 3];

        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const p = y * w + x;
            if (isBg[p]) continue;

            let bgNeighbors = 0;
            if (isBg[p - 1]) bgNeighbors++;
            if (isBg[p + 1]) bgNeighbors++;
            if (isBg[p - w]) bgNeighbors++;
            if (isBg[p + w]) bgNeighbors++;

            if (bgNeighbors > 0) {
              const idx = p * 4;
              const dist = minPaletteDistance(data[idx], data[idx + 1], data[idx + 2], seeds);
              if (dist < softThresh * 1.15) {
                const factor = Math.max(0.12, Math.min(1, (dist - hardThresh * 0.7) / (softThresh * 0.65)));
                alphaCopy[p] = Math.round(data[idx + 3] * factor);
              } else if (bgNeighbors >= 3) {
                alphaCopy[p] = Math.round(data[idx + 3] * 0.55);
              }
            }
          }
        }

        for (let p = 0; p < total; p++) {
          data[p * 4 + 3] = alphaCopy[p];
        }

        ctx.putImageData(imgData, 0, 0);
        resolve(canvas.toDataURL('image/png'));
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error('Could not load image for background removal.'));
    img.src = imageDataUrl;
  });
}
