/**
 * Real PSNR and SSIM visual diff calculator operating on raw RGBA/RGB/grayscale buffers
 * or PNG file paths (via pure-Node `png.js` decoder).
 */

import { decodePng, readPngFile } from './png.js';

function round(v, digits = 5) {
  if (!Number.isFinite(v)) return v;
  const f = 10 ** digits;
  return Math.round(v * f) / f;
}

function normalizeImageInput(input) {
  if (typeof input === 'string') {
    return readPngFile(input);
  }
  if (Buffer.isBuffer(input) || input instanceof Uint8Array) {
    // Auto-detect PNG magic bytes
    if (
      input.length >= 8 &&
      input[0] === 137 &&
      input[1] === 80 &&
      input[2] === 78 &&
      input[3] === 71
    ) {
      return decodePng(input);
    }
    throw new TypeError('Raw image buffer must be wrapped as { width, height, data, channels? }');
  }
  if (input && typeof input === 'object' && input.data && input.width > 0 && input.height > 0) {
    const channels = Number(input.channels ?? Math.round(input.data.length / (input.width * input.height)));
    if (![1, 3, 4].includes(channels)) {
      throw new TypeError(`Unsupported image channel count: ${channels} (expected 1, 3, or 4)`);
    }
    return {
      width: Number(input.width),
      height: Number(input.height),
      channels,
      data: input.data,
    };
  }
  throw new TypeError('Invalid image input: expected PNG path, PNG Buffer, or { width, height, data }');
}

function toLuma(data, pixelIdx, channels) {
  if (channels === 1) return data[pixelIdx];
  const o = pixelIdx * channels;
  // ITU-R BT.709 luminance weights
  return 0.2126 * data[o] + 0.7152 * data[o + 1] + 0.0722 * data[o + 2];
}

/**
 * Compute windowed Structural Similarity Index (SSIM) over luminance planes
 * using non-overlapping or strided square windows (standard Wang et al. 2004 constants).
 */
function computeSsim(lumaA, lumaB, width, height, winSize = 8) {
  const C1 = (0.01 * 255) ** 2; // 6.5025
  const C2 = (0.03 * 255) ** 2; // 58.5225

  const wSize = Math.max(2, Math.min(winSize, width, height));
  const step = Math.max(1, Math.min(wSize, 4));
  let ssimSum = 0;
  let windows = 0;

  const evalWindow = (x0, y0, ww, hh) => {
    const n = ww * hh;
    let sumA = 0;
    let sumB = 0;
    for (let y = y0; y < y0 + hh; y++) {
      const row = y * width;
      for (let x = x0; x < x0 + ww; x++) {
        sumA += lumaA[row + x];
        sumB += lumaB[row + x];
      }
    }
    const muA = sumA / n;
    const muB = sumB / n;

    let varA = 0;
    let varB = 0;
    let cov = 0;
    for (let y = y0; y < y0 + hh; y++) {
      const row = y * width;
      for (let x = x0; x < x0 + ww; x++) {
        const da = lumaA[row + x] - muA;
        const db = lumaB[row + x] - muB;
        varA += da * da;
        varB += db * db;
        cov += da * db;
      }
    }
    const denom = n > 1 ? n - 1 : 1;
    varA /= denom;
    varB /= denom;
    cov /= denom;

    const num = (2 * muA * muB + C1) * (2 * cov + C2);
    const den = (muA * muA + muB * muB + C1) * (varA + varB + C2);
    return den > 0 ? num / den : 1;
  };

  if (width < wSize || height < wSize) {
    return evalWindow(0, 0, width, height);
  }

  for (let y = 0; y <= height - wSize; y += step) {
    for (let x = 0; x <= width - wSize; x += step) {
      ssimSum += evalWindow(x, y, wSize, wSize);
      windows++;
    }
  }
  return windows > 0 ? ssimSum / windows : 1;
}

/**
 * Compute PSNR (dB), SSIM (0..1), MSE, RMSE, MAE, max channel diff, and changed pixel ratio
 * between two images (raw RGBA/RGB/Grayscale buffers or PNG file paths).
 *
 * @param {string|Buffer|Uint8Array|{width:number,height:number,data:ArrayLike<number>,channels?:number}} imgA
 * @param {string|Buffer|Uint8Array|{width:number,height:number,data:ArrayLike<number>,channels?:number}} imgB
 * @param {object} [options]
 */
export function computeVisualDiff(imgA, imgB, options = {}) {
  const t0 = performance.now();
  const a = normalizeImageInput(imgA);
  const b = normalizeImageInput(imgB);

  if (a.width !== b.width || a.height !== b.height) {
    throw new Error(
      `Image dimension mismatch: A is ${a.width}x${a.height}, B is ${b.width}x${b.height}`,
    );
  }

  const { width, height } = a;
  const pixelCount = width * height;
  const minSsim = options.minSsim !== undefined ? Number(options.minSsim) : 0.98;
  const minPsnr = options.minPsnr !== undefined ? Number(options.minPsnr) : 30;
  const pixelThreshold = Number(options.pixelThreshold ?? 2);
  const includeDiffBuffer = Boolean(options.includeDiffBuffer);
  const winSize = Number(options.windowSize ?? 8);
  const compareAlpha = Boolean(options.compareAlpha && a.channels === 4 && b.channels === 4);

  const lumaA = new Float64Array(pixelCount);
  const lumaB = new Float64Array(pixelCount);
  const diffRgba = includeDiffBuffer ? new Uint8Array(pixelCount * 4) : null;

  let sqErrSum = 0;
  let absErrSum = 0;
  let maxDiff = 0;
  let changedPixels = 0;
  let sampleCount = 0;

  for (let i = 0; i < pixelCount; i++) {
    lumaA[i] = toLuma(a.data, i, a.channels);
    lumaB[i] = toLuma(b.data, i, b.channels);

    const oa = i * a.channels;
    const ob = i * b.channels;
    const rA = a.data[oa];
    const gA = a.channels >= 3 ? a.data[oa + 1] : rA;
    const bA = a.channels >= 3 ? a.data[oa + 2] : rA;
    const rB = b.data[ob];
    const gB = b.channels >= 3 ? b.data[ob + 1] : rB;
    const bB = b.channels >= 3 ? b.data[ob + 2] : rB;

    const dR = Math.abs(rA - rB);
    const dG = Math.abs(gA - gB);
    const dB = Math.abs(bA - bB);
    sqErrSum += dR * dR + dG * dG + dB * dB;
    absErrSum += dR + dG + dB;
    sampleCount += 3;
    let pMax = Math.max(dR, dG, dB);

    if (compareAlpha) {
      const dA = Math.abs(a.data[oa + 3] - b.data[ob + 3]);
      sqErrSum += dA * dA;
      absErrSum += dA;
      sampleCount += 1;
      if (dA > pMax) pMax = dA;
    }

    if (pMax > maxDiff) maxDiff = pMax;
    if (pMax > pixelThreshold) changedPixels++;

    if (diffRgba) {
      const o = i * 4;
      diffRgba[o] = Math.min(255, dR * 4);
      diffRgba[o + 1] = Math.min(255, dG * 4);
      diffRgba[o + 2] = Math.min(255, dB * 4);
      diffRgba[o + 3] = 255;
    }
  }

  const mse = sampleCount > 0 ? sqErrSum / sampleCount : 0;
  const rmse = Math.sqrt(mse);
  const mae = sampleCount > 0 ? absErrSum / sampleCount : 0;
  const psnr = mse === 0 ? Infinity : 10 * Math.log10((255 * 255) / mse);
  const ssim = computeSsim(lumaA, lumaB, width, height, winSize);
  const changedRatio = pixelCount > 0 ? changedPixels / pixelCount : 0;

  const issues = [];
  if (ssim < minSsim) {
    issues.push({
      code: 'QA_VISUAL_SSIM_LOW',
      path: 'visualDiff/ssim',
      message: `SSIM ${round(ssim, 4)} below threshold ${minSsim}`,
      severity: 'error',
    });
  }
  if (psnr < minPsnr) {
    issues.push({
      code: 'QA_VISUAL_PSNR_LOW',
      path: 'visualDiff/psnr',
      message: `PSNR ${round(psnr, 2)}dB below threshold ${minPsnr}dB`,
      severity: 'error',
    });
  }

  const ok = issues.length === 0;
  return {
    ok,
    status: ok ? 'pass' : 'fail',
    durationMs: round(performance.now() - t0, 3),
    width,
    height,
    psnr: Number.isFinite(psnr) ? round(psnr, 4) : Infinity,
    ssim: round(ssim, 6),
    mse: round(mse, 6),
    rmse: round(rmse, 6),
    mae: round(mae, 6),
    maxDiff,
    changedPixels,
    changedRatio: round(changedRatio, 6),
    metrics: {
      width,
      height,
      psnrDb: Number.isFinite(psnr) ? round(psnr, 4) : null,
      identical: mse === 0,
      ssim: round(ssim, 6),
      mse: round(mse, 6),
      rmse: round(rmse, 6),
      mae: round(mae, 6),
      maxDiff,
      changedPixels,
      changedRatio: round(changedRatio, 6),
    },
    ...(diffRgba ? { diffBuffer: diffRgba } : {}),
    issues,
  };
}
