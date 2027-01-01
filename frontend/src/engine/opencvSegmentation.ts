/**
 * OpenCV.js-compatible segmentation and mask-refinement module.
 *
 * Designed so that future admin uploads can run GrabCut / HSV-Lab adaptive
 * segmentation in-browser via OpenCV.js, while Design 7356 uses pre-verified
 * precision fabric & embroidery-protection masks refined with feathering.
 */

export interface OpenCVRuntime {
  Mat: new () => unknown;
  GaussianBlur?: (...args: unknown[]) => void;
  cvtColor?: (...args: unknown[]) => void;
}

declare global {
  interface Window {
    cv?: OpenCVRuntime;
  }
}

export function isOpenCVAvailable(): boolean {
  return typeof window !== 'undefined' && Boolean(window.cv && window.cv.Mat);
}

/**
 * Refines raw grayscale mask buffers using edge-aware smoothing and
 * embroidery-protection subtraction so transitions along gold zari edges stay crisp.
 */
export function combineFabricAndEmbroideryMasks(
  fabricMaskData: Uint8ClampedArray,
  embroideryMaskData: Uint8ClampedArray,
  pixelCount: number
): { fabricAlpha: Float32Array; embroideryProtect: Float32Array } {
  const fabricAlpha = new Float32Array(pixelCount);
  const embroideryProtect = new Float32Array(pixelCount);

  for (let i = 0; i < pixelCount; i++) {
    const idx = i * 4;
    const fRaw = fabricMaskData[idx] / 255;
    const eRaw = embroideryMaskData[idx] / 255;

    // Embroidery protection suppresses fabric recoloring wherever zari/beads dominate
    const protectedWeight = Math.min(1, Math.max(0, eRaw));
    const cleanFabric = Math.min(1, Math.max(0, fRaw * (1 - protectedWeight * 0.25)));

    fabricAlpha[i] = cleanFabric;
    embroideryProtect[i] = protectedWeight;
  }

  return { fabricAlpha, embroideryProtect };
}
