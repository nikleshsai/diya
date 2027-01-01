/**
 * Per-Design Automatic Top-Banner Cropping & Adaptive Fabric-vs-Embroidery Segmentation.
 *
 * Uses HSV Hue + CIE Lab chroma clustering, background/skin separation,
 * and local micro-contrast embroidery/zari/bead protection so every blouse design
 * receives an accurate, design-specific fabric mask and embroidery mask.
 */

export interface AutoSegmentedBlouse {
  width: number;
  height: number;
  originalPixels: Uint8ClampedArray;
  fabricAlpha: Float32Array;
  embroideryProtect: Float32Array;
  origLuminance: Float32Array;
  origLabL: Float32Array;
  neutralWarmBase: Uint8ClampedArray;
  /** Reference mid-luminance [0..1] and CIE L* [0..100] of the detected silk fabric */
  baseRefLum: number;
  baseRefLabL: number;
  croppedPreviewUrl: string;
}

export function rgbToLab(r: number, g: number, b: number): [number, number, number] {
  let sr = r / 255;
  let sg = g / 255;
  let sb = b / 255;

  sr = sr > 0.04045 ? Math.pow((sr + 0.055) / 1.055, 2.4) : sr / 12.92;
  sg = sg > 0.04045 ? Math.pow((sg + 0.055) / 1.055, 2.4) : sg / 12.92;
  sb = sb > 0.04045 ? Math.pow((sb + 0.055) / 1.055, 2.4) : sb / 12.92;

  const x = (sr * 0.4124564 + sg * 0.3575761 + sb * 0.1804375) / 0.95047;
  const y = sr * 0.2126729 + sg * 0.7151522 + sb * 0.0721750;
  const z = (sr * 0.0193339 + sg * 0.1191920 + sb * 0.9503041) / 1.08883;

  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);

  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d > 1e-5) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  return [h, s, max];
}

function hueDistanceDeg(h1: number, h2: number): number {
  const diff = Math.abs(h1 - h2) % 360;
  return diff > 180 ? 360 - diff : diff;
}

function isYCbCrSkin(r: number, g: number, b: number): boolean {
  const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
  const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
  return cb >= 77 && cb <= 129 && cr >= 133 && cr <= 176 && r > g + 12 && g >= b - 4;
}

export function detectTopBannerCropY(
  pixels: Uint8ClampedArray,
  width: number,
  height: number
): number {
  const maxScanY = Math.min(Math.round(height * 0.24), height - 20);
  let sawWhiteHeader = false;
  let consecutivePhotoRows = 0;

  for (let y = 0; y < maxScanY; y++) {
    let whiteCount = 0;
    let nonWhiteCount = 0;
    for (let x = 0; x < width; x += 2) {
      const p = (y * width + x) * 4;
      if (pixels[p] > 234 && pixels[p + 1] > 234 && pixels[p + 2] > 234) {
        whiteCount++;
      } else {
        nonWhiteCount++;
      }
    }
    const whiteRatio = whiteCount / Math.max(1, whiteCount + nonWhiteCount);
    if (y < 14 && whiteRatio > 0.72) sawWhiteHeader = true;

    if (sawWhiteHeader) {
      if (whiteRatio < 0.22) {
        consecutivePhotoRows++;
        if (consecutivePhotoRows >= 4) return Math.max(0, y - 1);
      } else {
        consecutivePhotoRows = 0;
      }
    }
  }
  return 0;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load blouse image: ${src}`));
    img.src = src;
  });
}

export async function prepareAutoSegmentedBlouse(imageUrl: string): Promise<AutoSegmentedBlouse> {
  const img = await loadImage(imageUrl);
  const rawW = img.naturalWidth;
  const rawH = img.naturalHeight;

  const rawCanvas = document.createElement('canvas');
  rawCanvas.width = rawW;
  rawCanvas.height = rawH;
  const rawCtx = rawCanvas.getContext('2d', { willReadFrequently: true });
  if (!rawCtx) throw new Error('Unable to acquire 2D canvas context');
  rawCtx.drawImage(img, 0, 0, rawW, rawH);

  const rawData = rawCtx.getImageData(0, 0, rawW, rawH).data;
  const cropY = detectTopBannerCropY(rawData, rawW, rawH);
  const croppedH = Math.max(64, rawH - cropY);

  const maxDim = 1280;
  const scale = Math.min(1, maxDim / Math.max(rawW, croppedH));
  const width = Math.max(64, Math.round(rawW * scale));
  const height = Math.max(64, Math.round(croppedH * scale));

  const workCanvas = document.createElement('canvas');
  workCanvas.width = width;
  workCanvas.height = height;
  const workCtx = workCanvas.getContext('2d', { willReadFrequently: true });
  if (!workCtx) throw new Error('Unable to acquire working 2D canvas context');

  workCtx.drawImage(img, 0, cropY, rawW, croppedH, 0, 0, width, height);
  const originalPixels = workCtx.getImageData(0, 0, width, height).data;
  const croppedPreviewUrl = workCanvas.toDataURL('image/webp', 0.88);

  const pixelCount = width * height;
  const labL = new Float32Array(pixelCount);
  const labA = new Float32Array(pixelCount);
  const labB = new Float32Array(pixelCount);
  const hueArr = new Float32Array(pixelCount);
  const satArr = new Float32Array(pixelCount);
  const valArr = new Float32Array(pixelCount);
  const origLuminance = new Float32Array(pixelCount);
  const neutralWarmBase = new Uint8ClampedArray(pixelCount * 3);

  for (let i = 0; i < pixelCount; i++) {
    const p = i * 4;
    const r = originalPixels[p];
    const g = originalPixels[p + 1];
    const b = originalPixels[p + 2];

    const [l, a, bv] = rgbToLab(r, g, b);
    labL[i] = l;
    labA[i] = a;
    labB[i] = bv;

    const [h, s, v] = rgbToHsv(r, g, b);
    hueArr[i] = h;
    satArr[i] = s;
    valArr[i] = v;

    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    origLuminance[i] = lum;

    const lumByte = Math.round(lum * 255);
    const nIdx = i * 3;
    neutralWarmBase[nIdx] = lumByte;
    neutralWarmBase[nIdx + 1] = lumByte;
    neutralWarmBase[nIdx + 2] = lumByte;
  }

  // 1. Sample dominant fabric hue across central 70% of image using circular Hue histogram (36 bins of 10 deg)
  //    Ignoring neutral white/cream fur/satin background (low saturation / very high lightness)
  const hueBins = new Array<{
    weight: number;
    sumSin: number;
    sumCos: number;
    sumL: number;
    sumA: number;
    sumB: number;
    sumSat: number;
    sumLum: number;
  }>(36);
  for (let b = 0; b < 36; b++) {
    hueBins[b] = { weight: 0, sumSin: 0, sumCos: 0, sumL: 0, sumA: 0, sumB: 0, sumSat: 0, sumLum: 0 };
  }

  let darkSilkCount = 0;
  let totalSampled = 0;

  const xStart = Math.round(width * 0.12);
  const xEnd = Math.round(width * 0.88);
  const yStart = Math.round(height * 0.12);
  const yEnd = Math.round(height * 0.88);

  for (let y = yStart; y < yEnd; y += 3) {
    for (let x = xStart; x < xEnd; x += 3) {
      const i = y * width + x;
      const l = labL[i];
      const a = labA[i];
      const bv = labB[i];
      const h = hueArr[i];
      const s = satArr[i];
      const v = valArr[i];
      const chroma = Math.hypot(a, bv);
      totalSampled++;

      if (l < 24 && chroma < 14) {
        darkSilkCount++;
      }

      // Skip neutral white/cream fur or satin highlights
      if (s < 0.14 || (l > 78 && s < 0.28)) continue;

      // Skip high-contrast embroidery stitch edges when voting for base silk colour
      const grad =
        Math.abs(origLuminance[i + 1] - origLuminance[i - 1]) +
        Math.abs(origLuminance[i + width] - origLuminance[i - width]);
      if (grad > 0.22) continue;

      const binIdx = Math.min(35, Math.floor(h / 10));
      const rad = (h * Math.PI) / 180;
      // Weight richer saturation & lower edge variance higher so base silk beats faint cream tints
      const w = Math.min(2.5, s * 2.2) * (v > 0.15 ? 1 : 0.5);

      const bucket = hueBins[binIdx];
      bucket.weight += w;
      bucket.sumSin += Math.sin(rad) * w;
      bucket.sumCos += Math.cos(rad) * w;
      bucket.sumL += l * w;
      bucket.sumA += a * w;
      bucket.sumB += bv * w;
      bucket.sumSat += s * w;
      bucket.sumLum += origLuminance[i] * w;
    }
  }

  let bestBinIdx = 0;
  let bestScore = -1;
  for (let b = 0; b < 36; b++) {
    // Combine with adjacent +/-1 bin for smooth circular peak detection
    const prev = hueBins[(b + 35) % 36].weight * 0.5;
    const next = hueBins[(b + 1) % 36].weight * 0.5;
    const score = hueBins[b].weight + prev + next;
    if (score > bestScore) {
      bestScore = score;
      bestBinIdx = b;
    }
  }

  // Merge best bin with its immediate neighbors to compute true dominant fabric stats
  let totalW = 0;
  let sumSin = 0;
  let sumCos = 0;
  let sumL = 0;
  let sumA = 0;
  let sumB = 0;
  let sumSat = 0;
  let sumLum = 0;

  for (const offset of [-1, 0, 1]) {
    const b = hueBins[(bestBinIdx + offset + 36) % 36];
    totalW += b.weight;
    sumSin += b.sumSin;
    sumCos += b.sumCos;
    sumL += b.sumL;
    sumA += b.sumA;
    sumB += b.sumB;
    sumSat += b.sumSat;
    sumLum += b.sumLum;
  }

  const isDarkBaseFabric = darkSilkCount > totalSampled * 0.32 && totalW < totalSampled * 0.2;
  let domHue = 0;
  let domL = 45;
  let domA = 0;
  let domB = 0;
  let domSat = 0.4;
  let baseRefLum = 0.42;

  if (isDarkBaseFabric) {
    domL = 18;
    baseRefLum = 0.18;
  } else if (totalW > 0) {
    domHue = ((Math.atan2(sumSin / totalW, sumCos / totalW) * 180) / Math.PI + 360) % 360;
    domL = sumL / totalW;
    domA = sumA / totalW;
    domB = sumB / totalW;
    domSat = sumSat / totalW;
    baseRefLum = Math.max(0.2, Math.min(0.72, sumLum / totalW));
  }

  const domChroma = Math.hypot(domA, domB);
  const fabricIsWarmGold = !isDarkBaseFabric && domHue >= 22 && domHue <= 58 && domSat < 0.65;
  const fabricIsPinkOrRed = !isDarkBaseFabric && (domHue >= 305 || domHue <= 20);

  // 2. Detect if photo is a back-model shot (skin in upper-center) vs flat-lay
  let skinSumL = 0;
  let skinSumA = 0;
  let skinSumB = 0;
  let skinCount = 0;
  const ySkin0 = Math.round(height * 0.2);
  const ySkin1 = Math.round(height * 0.5);
  const xSkin0 = Math.round(width * 0.35);
  const xSkin1 = Math.round(width * 0.65);
  for (let y = ySkin0; y < ySkin1; y += 3) {
    for (let x = xSkin0; x < xSkin1; x += 3) {
      const i = y * width + x;
      const p = i * 4;
      if (isYCbCrSkin(originalPixels[p], originalPixels[p + 1], originalPixels[p + 2])) {
        const dFromDom = hueDistanceDeg(hueArr[i], domHue);
        if (dFromDom > 24 || fabricIsWarmGold) {
          skinSumL += labL[i];
          skinSumA += labA[i];
          skinSumB += labB[i];
          skinCount++;
        }
      }
    }
  }
  const hasModelSkin = skinCount > 90 && !fabricIsWarmGold;
  const skinL = hasModelSkin ? skinSumL / skinCount : 60;
  const skinA = hasModelSkin ? skinSumA / skinCount : 14;
  const skinB = hasModelSkin ? skinSumB / skinCount : 20;

  // 3. Pixel-level separation of Blouse Fabric vs Protected Embroidery/Borders/Background
  const rawFabric = new Float32Array(pixelCount);
  const rawEmbroidery = new Float32Array(pixelCount);

  for (let y = 1; y < height - 1; y++) {
    const ny = y / height;
    for (let x = 1; x < width - 1; x++) {
      const nx = x / width;
      const i = y * width + x;

      const l = labL[i];
      const a = labA[i];
      const bv = labB[i];
      const h = hueArr[i];
      const s = satArr[i];
      const v = valArr[i];
      const chroma = Math.hypot(a, bv);
      const lumC = origLuminance[i];

      const grad =
        Math.abs(origLuminance[i + 1] - origLuminance[i - 1]) +
        Math.abs(origLuminance[i + width] - origLuminance[i - width]);

      // A. Background & white-fur / cream-satin exclusion
      const isWhiteOrGreyFur = s < 0.13 && l > 64;
      const isCreamBackdrop = !fabricIsWarmGold && l > 73 && s < 0.30 && bv > 4 && hueDistanceDeg(h, domHue) > 25;
      if (isWhiteOrGreyFur || isCreamBackdrop) {
        rawFabric[i] = 0;
        continue;
      }

      // B. Fabric hue & chroma match (covers highlights, midtones, and deep folds uniformly!)
      let fabricMatch = 0;
      if (isDarkBaseFabric) {
        fabricMatch = l < 32 && chroma < 18 ? Math.max(0, Math.min(1, (32 - l) / 14)) : 0;
      } else {
        const dHue = hueDistanceDeg(h, domHue);
        // Wider hue tolerance for pastel/low-sat silk folds & specular highlights, tighter for saturated hues
        const hueTol = domSat < 0.35 ? 36 : 30;
        const hueScore = Math.max(0, Math.min(1, 1 - (dHue - hueTol * 0.55) / (hueTol * 0.55)));

        // Also allow very deep shadow folds of the same dyed fabric if hue stays within 45 deg and not warm gold
        const deepShadowBonus =
          v < 0.28 && dHue < 44 && (fabricIsWarmGold || !(h >= 20 && h <= 58))
            ? 0.85
            : 0;

        // Require minimum saturation so neutral white/silver highlights on beads stay untouched
        const satGate = s < 0.09 ? 0 : s < 0.16 ? (s - 0.09) / 0.07 : 1;

        fabricMatch = Math.max(hueScore, deepShadowBonus) * satGate;

        // If base fabric is warm champagne gold, exclude reddish/pink human hands/nails & deep green leaves
        if (fabricIsWarmGold) {
          if (h < 18 || h > 320 || (a > 14 && bv < 22)) {
            fabricMatch = 0; // hand skin / red nail polish
          }
          if (h > 68 && h < 170) {
            fabricMatch = 0; // green leaf embroidery
          }
        }
      }

      // C. Model open-back skin exclusion (when model back skin was detected)
      let skinSuppress = 1;
      if (hasModelSkin) {
        const dSkin = Math.hypot(a - skinA, bv - skinB, (l - skinL) * 0.45);
        const inUpperBack = nx > 0.2 && nx < 0.74 && ny < 0.66;
        if (dSkin < (inUpperBack ? 20 : 12)) {
          skinSuppress = 0;
        }
      }

      // D. Embroidery, Gold/Silver Zari, Beads & Stones Protection
      let embProtect = 0;
      if (!fabricIsWarmGold) {
        // Protect gold zari, antique gold beads, bronze threadwork
        const isWarmMetallic = h >= 18 && h <= 60 && s > 0.16 && hueDistanceDeg(h, domHue) > 22;
        if (isWarmMetallic) {
          embProtect = Math.max(embProtect, Math.min(1, (s - 0.14) * 3.5));
        }
        // Protect red/maroon embroidered flowers on non-red blouses
        if (!fabricIsPinkOrRed && (h >= 330 || h <= 16) && s > 0.35 && hueDistanceDeg(h, domHue) > 35) {
          embProtect = 1;
        }
      }

      // Protect bright silver zari, white pearls, kundan stones & metallic sparkles
      if (l > 76 && chroma < 18 && domChroma > 18) {
        embProtect = Math.max(embProtect, Math.min(1, (l - 74) / 14));
      }

      // Protect high-frequency bead / thread stitch textures
      if (grad > 0.24 && lumC > 0.42) {
        embProtect = Math.max(embProtect, Math.min(0.92, (grad - 0.22) * 2.6));
      }

      // Suppress fabric recolouring cleanly wherever embroidery dominates
      const prob = fabricMatch * skinSuppress * (embProtect > 0.6 ? 0 : 1 - embProtect);
      rawFabric[i] = prob;
      rawEmbroidery[i] = embProtect;
    }
  }

  // 4. Smooth masks cleanly (3x3 Gaussian) while keeping protected embroidery crisp
  const fabricAlpha = new Float32Array(pixelCount);
  const embroideryProtect = new Float32Array(pixelCount);

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      const eSum =
        rawEmbroidery[i - width - 1] +
        rawEmbroidery[i - width] * 2 +
        rawEmbroidery[i - width + 1] +
        rawEmbroidery[i - 1] * 2 +
        rawEmbroidery[i] * 4 +
        rawEmbroidery[i + 1] * 2 +
        rawEmbroidery[i + width - 1] +
        rawEmbroidery[i + width] * 2 +
        rawEmbroidery[i + width + 1];
      const eVal = eSum / 16;
      embroideryProtect[i] = eVal;

      const fSum =
        rawFabric[i - width - 1] +
        rawFabric[i - width] * 2 +
        rawFabric[i - width + 1] +
        rawFabric[i - 1] * 2 +
        rawFabric[i] * 4 +
        rawFabric[i + 1] * 2 +
        rawFabric[i + width - 1] +
        rawFabric[i + width] * 2 +
        rawFabric[i + width + 1];

      // Clamp strongly where embroidery dominates so colour never bleeds onto beads/zari
      fabricAlpha[i] = eVal > 0.62 ? 0 : fSum / 16;
    }
  }

  return {
    width,
    height,
    originalPixels,
    fabricAlpha,
    embroideryProtect,
    origLuminance,
    origLabL: labL,
    neutralWarmBase,
    baseRefLum,
    baseRefLabL: domL,
    croppedPreviewUrl,
  };
}

export async function getBannerCroppedCardUrl(imageUrl: string): Promise<string> {
  const img = await loadImage(imageUrl);
  const rawW = img.naturalWidth;
  const rawH = img.naturalHeight;

  const rawCanvas = document.createElement('canvas');
  rawCanvas.width = rawW;
  rawCanvas.height = rawH;
  const rawCtx = rawCanvas.getContext('2d', { willReadFrequently: true });
  if (!rawCtx) return imageUrl;

  rawCtx.drawImage(img, 0, 0, rawW, rawH);
  const rawData = rawCtx.getImageData(0, 0, rawW, rawH).data;
  const cropY = detectTopBannerCropY(rawData, rawW, rawH);
  if (cropY <= 0) return imageUrl;

  const croppedH = Math.max(64, rawH - cropY);
  const scale = Math.min(1, 900 / Math.max(rawW, croppedH));
  const outCanvas = document.createElement('canvas');
  outCanvas.width = Math.round(rawW * scale);
  outCanvas.height = Math.round(croppedH * scale);
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) return imageUrl;

  outCtx.drawImage(img, 0, cropY, rawW, croppedH, 0, 0, outCanvas.width, outCanvas.height);
  return outCanvas.toDataURL('image/webp', 0.88);
}
