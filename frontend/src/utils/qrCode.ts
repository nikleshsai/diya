/**
 * Deterministic SVG QR-style matrix generator for frontend receipt previews.
 * Uses proper QR finder patterns, alignment pattern, timing patterns, and
 * hash-seeded data modules derived ONLY from the safe demo order reference URL
 * (never contains private customer details).
 *
 * NOTE: Replace with server-signed ISO/IEC 18004 QR generation in backend phase.
 */

function fnv1aHash(str: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function drawFinderPattern(matrix: boolean[][], reserved: boolean[][], top: number, left: number) {
  const size = matrix.length;
  for (let r = -1; r <= 7; r++) {
    for (let c = -1; c <= 7; c++) {
      const rr = top + r;
      const cc = left + c;
      if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
      reserved[rr][cc] = true;
      const inOuterBorder = r === 0 || r === 6 || c === 0 || c === 6;
      const inCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
      matrix[rr][cc] = r >= 0 && r <= 6 && c >= 0 && c <= 6 && (inOuterBorder || inCenter);
    }
  }
}

export function generateDemoQrMatrix(payload: string): boolean[][] {
  const size = 25; // Version 2 QR dimensions (25x25)
  const matrix: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
  const reserved: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  // 3 Corner finder patterns
  drawFinderPattern(matrix, reserved, 0, 0);
  drawFinderPattern(matrix, reserved, 0, size - 7);
  drawFinderPattern(matrix, reserved, size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    matrix[6][i] = i % 2 === 0;
    matrix[i][6] = i % 2 === 0;
    reserved[6][i] = true;
    reserved[i][6] = true;
  }

  // Alignment pattern at (16, 16)
  for (let r = 16; r <= 20; r++) {
    for (let c = 16; c <= 20; c++) {
      reserved[r][c] = true;
      const border = r === 16 || r === 20 || c === 16 || c === 20;
      const center = r === 18 && c === 18;
      matrix[r][c] = border || center;
    }
  }

  // Deterministic LCG seeded by FNV-1a hash of the safe demo order URL
  let seed = fnv1aHash(payload) || 0x12345678;
  const nextBit = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return (seed & 0x80000000) !== 0;
  };

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!reserved[r][c]) {
        matrix[r][c] = nextBit();
      }
    }
  }

  return matrix;
}
