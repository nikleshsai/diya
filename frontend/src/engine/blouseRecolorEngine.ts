import type { ColorSwatch } from '../types/boutique';
import { combineFabricAndEmbroideryMasks } from './opencvSegmentation';
import { prepareAutoSegmentedBlouse, rgbToLab } from './autoBlouseSegmenter';

export interface PreparedBlouseBuffers {
  width: number;
  height: number;
  originalPixels: Uint8ClampedArray;
  fabricAlpha: Float32Array;
  embroideryProtect: Float32Array;
  origLuminance: Float32Array;
  origLabL: Float32Array;
  /** Pre-neutralized luminance-matched silk base for mud-free partial transitions */
  neutralWarmBase: Uint8ClampedArray;
  /** Reference mid-luminance [0..1] and CIE L* [0..100] of the detected/master silk fabric */
  baseRefLum?: number;
  baseRefLabL?: number;
}

export type RecolorDebugView = 'recolored' | 'original' | 'fabric-mask' | 'embroidery-mask';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image asset: ${src}`));
    img.src = src;
  });
}

function extractImageData(img: HTMLImageElement, width: number, height: number): Uint8ClampedArray {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Unable to acquire 2D canvas context');
  ctx.drawImage(img, 0, 0, width, height);
  return ctx.getImageData(0, 0, width, height).data;
}

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function labToRgb(l: number, a: number, b: number): [number, number, number] {
  const fy = (l + 16) / 116;
  const fx = a / 500 + fy;
  const fz = fy - b / 200;

  const invF = (t: number) => {
    const t3 = t * t * t;
    return t3 > 0.008856 ? t3 : (t - 16 / 116) / 7.787;
  };

  const x = invF(fx) * 0.95047;
  const y = invF(fy) * 1.0;
  const z = invF(fz) * 1.08883;

  let lr = x * 3.2404542 - y * 1.5371385 - z * 0.4985314;
  let lg = -x * 0.969266 + y * 1.8760108 + z * 0.041556;
  let lb = x * 0.0556434 - y * 0.2040259 + z * 1.0572252;

  const gamma = (c: number) => {
    const clamped = c < 0 ? 0 : c > 1 ? 1 : c;
    return clamped > 0.0031308
      ? 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055
      : 12.92 * clamped;
  };

  lr = gamma(lr);
  lg = gamma(lg);
  lb = gamma(lb);

  return [
    Math.round(lr * 255),
    Math.round(lg * 255),
    Math.round(lb * 255),
  ];
}

/**
 * Loads and prepares the cropped master photograph alongside its
 * fabric-region mask and embroidery-protection mask.
 * Cached in memory so switching between all 15 shades is instantaneous.
 */
export async function prepareBlouseBuffers(
  masterUrl: string,
  fabricMaskUrl: string,
  embroideryMaskUrl: string,
  autoSegment = false
): Promise<PreparedBlouseBuffers> {
  if (autoSegment || fabricMaskUrl === 'auto' || embroideryMaskUrl === 'auto') {
    return prepareAutoSegmentedBlouse(masterUrl);
  }

  const [masterImg, fabricImg, embroideryImg] = await Promise.all([
    loadImage(masterUrl),
    loadImage(fabricMaskUrl),
    loadImage(embroideryMaskUrl),
  ]);

  const width = masterImg.naturalWidth;
  const height = masterImg.naturalHeight;
  const pixelCount = width * height;

  const originalPixels = extractImageData(masterImg, width, height);
  const fabricPixels = extractImageData(fabricImg, width, height);
  const embroideryPixels = extractImageData(embroideryImg, width, height);

  const { fabricAlpha, embroideryProtect } = combineFabricAndEmbroideryMasks(
    fabricPixels,
    embroideryPixels,
    pixelCount
  );

  const origLuminance = new Float32Array(pixelCount);
  const origLabL = new Float32Array(pixelCount);
  const neutralWarmBase = new Uint8ClampedArray(pixelCount * 3);

  let sumLabL = 0;
  let maskWeightSum = 0;

  for (let i = 0; i < pixelCount; i++) {
    const p = i * 4;
    const r = originalPixels[p];
    const g = originalPixels[p + 1];
    const b = originalPixels[p + 2];
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    origLuminance[i] = lum;

    const [l] = rgbToLab(r, g, b);
    origLabL[i] = l;
    if (fabricAlpha[i] > 0.7) {
      sumLabL += l;
      maskWeightSum++;
    }

    const lumByte = Math.round(lum * 255);
    const nIdx = i * 3;
    neutralWarmBase[nIdx] = lumByte;
    neutralWarmBase[nIdx + 1] = lumByte;
    neutralWarmBase[nIdx + 2] = lumByte;
  }

  const baseRefLabL = maskWeightSum > 0 ? sumLabL / maskWeightSum : 42;

  return {
    width,
    height,
    originalPixels,
    fabricAlpha,
    embroideryProtect,
    origLuminance,
    origLabL,
    neutralWarmBase,
    baseRefLum: 0.38,
    baseRefLabL,
  };
}

/**
 * Renders the blouse with the specified target RGB colour using CIELAB chromatic replacement
 * and luminance-preserving fold/highlight/texture retention.
 */
export function renderBlouseColorToCanvas(
  buffers: PreparedBlouseBuffers,
  canvas: HTMLCanvasElement,
  targetRgb: [number, number, number],
  silkTone: ColorSwatch['silkTone'] = 'rich',
  reusableImageData?: ImageData
): ImageData {
  const { width, height, originalPixels, fabricAlpha, origLabL, neutralWarmBase } = buffers;

  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Unable to acquire target 2D canvas context');

  const outImageData = reusableImageData ?? ctx.createImageData(width, height);
  const out = outImageData.data;

  const [tr, tg, tb] = targetRgb;
  const [tL, tA, tB] = rgbToLab(tr, tg, tb);
  const baseRefLabL = buffers.baseRefLabL ?? 42;

  const isPastel = silkTone === 'pastel' || tL > 68;
  const isDark = silkTone === 'dark' || tL < 22;

  // Preserve fold contrast gently calibrated for dark/pastel vs rich tones
  const contrastGain = isDark ? 0.72 : isPastel ? 0.76 : 0.92;

  const totalPixels = width * height;
  for (let i = 0; i < totalPixels; i++) {
    const p = i * 4;
    const m = fabricAlpha[i];

    const r = originalPixels[p];
    const g = originalPixels[p + 1];
    const b = originalPixels[p + 2];

    if (m <= 0.004) {
      out[p] = r;
      out[p + 1] = g;
      out[p + 2] = b;
      out[p + 3] = 255;
      continue;
    }

    const deltaL = origLabL[i] - baseRefLabL;
    let newL = tL + deltaL * contrastGain;
    if (newL < 3) newL = 3;
    else if (newL > 98) newL = 98;

    // Taper chroma slightly on extreme specular silk highlights so sheen looks natural
    const highlightTaper = newL > 82 ? Math.max(0.25, 1 - (newL - 82) / 22) : 1;
    const newA = tA * highlightTaper;
    const newB = tB * highlightTaper;

    const [nr, ng, nb] = labToRgb(newL, newA, newB);

    // On boundary transition pixels, neutralize original hue so turquoise/blue edges never bleed
    let baseR = r;
    let baseG = g;
    let baseB = b;
    if (m > 0.08 && m < 0.92) {
      const nIdx = i * 3;
      const neutralMix = Math.min(1, (m - 0.08) * 1.35) * 0.75;
      baseR = r * (1 - neutralMix) + neutralWarmBase[nIdx] * neutralMix;
      baseG = g * (1 - neutralMix) + neutralWarmBase[nIdx + 1] * neutralMix;
      baseB = b * (1 - neutralMix) + neutralWarmBase[nIdx + 2] * neutralMix;
    }

    const inv = 1 - m;
    out[p] = Math.round(baseR * inv + nr * m);
    out[p + 1] = Math.round(baseG * inv + ng * m);
    out[p + 2] = Math.round(baseB * inv + nb * m);
    out[p + 3] = 255;
  }

  ctx.putImageData(outImageData, 0, 0);
  return outImageData;
}

/**
 * Development-only debug visualizer for inspecting segmentation quality:
 * - 'original': untouched source pixels
 * - 'fabric-mask': white = selected fabric, black = protected/background
 * - 'embroidery-mask': gold/amber = protected embroidery/borders/beads
 */
export function renderDebugMaskToCanvas(
  buffers: PreparedBlouseBuffers,
  canvas: HTMLCanvasElement,
  mode: Exclude<RecolorDebugView, 'recolored'>,
  reusableImageData?: ImageData
): ImageData {
  const { width, height, originalPixels, fabricAlpha, embroideryProtect } = buffers;
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Unable to acquire target 2D canvas context');

  const outImageData = reusableImageData ?? ctx.createImageData(width, height);
  const out = outImageData.data;

  if (mode === 'original') {
    out.set(originalPixels);
    ctx.putImageData(outImageData, 0, 0);
    return outImageData;
  }

  const totalPixels = width * height;
  for (let i = 0; i < totalPixels; i++) {
    const p = i * 4;
    if (mode === 'fabric-mask') {
      const v = Math.round(fabricAlpha[i] * 255);
      out[p] = v;
      out[p + 1] = v;
      out[p + 2] = v;
      out[p + 3] = 255;
    } else {
      const e = embroideryProtect[i];
      out[p] = Math.round(e * 212);
      out[p + 1] = Math.round(e * 165);
      out[p + 2] = Math.round(e * 62);
      out[p + 3] = 255;
    }
  }

  ctx.putImageData(outImageData, 0, 0);
  return outImageData;
}

export function captureCanvasThumbnail(canvas: HTMLCanvasElement, maxDim = 180): string {
  const scale = Math.min(1, maxDim / Math.max(canvas.width, canvas.height));
  const thumb = document.createElement('canvas');
  thumb.width = Math.round(canvas.width * scale);
  thumb.height = Math.round(canvas.height * scale);
  const ctx = thumb.getContext('2d');
  if (!ctx) return '';
  ctx.drawImage(canvas, 0, 0, thumb.width, thumb.height);
  return thumb.toDataURL('image/webp', 0.82);
}
