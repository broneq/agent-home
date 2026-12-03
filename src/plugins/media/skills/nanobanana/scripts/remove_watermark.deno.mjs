#!/usr/bin/env -S deno run --no-config --allow-read --allow-write
// Removes the Gemini sparkle watermark from the bottom-right corner of an image.
//
//   remove_watermark.deno.mjs <input> [output]
//
// Without output, writes <input stem>_clean<ext> next to the input. The output
// extension picks the format (.jpg/.jpeg or PNG). The sparkle is found as small
// bright blobs against the locally blurred background and inpainted (OpenCV,
// Navier-Stokes). Port of the earlier OpenCV Python script with pixel-identical
// output, which remove_watermark.test.deno.mjs pins.
import { Buffer } from "node:buffer";
import cvModule from "npm:@techstark/opencv-js@4.9.0-release.3";
import jpeg from "npm:jpeg-js@0.4.4";
import { PNG } from "npm:pngjs@7.0.0";

const CORNER_FRACTION = 0.22;
const BLUR_SIZE = 51;
const MIN_THRESHOLD = 5;
const MIN_BLOB_AREA = 30;
const MAX_BLOB_AREA = 5000;
const DILATE_SIZE = 9;
const DILATE_ITERATIONS = 2;
const INPAINT_RADIUS = 7;
const JPEG_QUALITY = 95;

/** The Emscripten module is a thenable that resolves to itself: awaiting it directly loops forever. */
export function loadOpenCv() {
  return new Promise((resolve) => {
    if (cvModule.Mat) resolve({ cv: cvModule });
    else cvModule.onRuntimeInitialized = () => resolve({ cv: cvModule });
  });
}

/** Decodes PNG or JPEG bytes to `{ data: RGBA, width, height }`. */
export function decodeImage(bytes) {
  const buffer = Buffer.from(bytes);
  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8;
  const { data, width, height } = isJpeg
    ? jpeg.decode(buffer, { useTArray: true })
    : PNG.sync.read(buffer);
  return { data: new Uint8ClampedArray(data.buffer, data.byteOffset, data.length), width, height };
}

function encodeImage({ data, width, height }, path) {
  const buffer = Buffer.from(data.buffer, data.byteOffset, data.length);
  if (/\.jpe?g$/i.test(path))
    return jpeg.encode({ data: buffer, width, height }, JPEG_QUALITY).data;
  const png = new PNG({ width, height });
  png.data = buffer;
  return PNG.sync.write(png);
}

/** Pixels brighter than the blurred local background by mean + 2 std of the difference. */
function brightMask(cv, cornerRgb) {
  const gray = new cv.Mat();
  cv.cvtColor(cornerRgb, gray, cv.COLOR_RGB2GRAY);
  gray.convertTo(gray, cv.CV_32F);
  const background = new cv.Mat();
  cv.GaussianBlur(gray, background, new cv.Size(BLUR_SIZE, BLUR_SIZE), 0);
  const diff = new cv.Mat();
  cv.subtract(gray, background, diff);
  const mean = new cv.Mat();
  const std = new cv.Mat();
  cv.meanStdDev(diff, mean, std);
  const threshold = Math.max(mean.doubleAt(0, 0) + 2 * std.doubleAt(0, 0), MIN_THRESHOLD);
  const mask = new cv.Mat();
  cv.threshold(diff, mask, threshold, 255, cv.THRESH_BINARY);
  mask.convertTo(mask, cv.CV_8U);
  return mask;
}

/** Keeps the connected blobs of sparkle size: drops dust and large bright areas. */
function sparkleBlobs(cv, bright) {
  const labels = new cv.Mat();
  const stats = new cv.Mat();
  const centroids = new cv.Mat();
  const count = cv.connectedComponentsWithStats(bright, labels, stats, centroids, 8, cv.CV_32S);
  const keep = new Uint8Array(count);
  for (let label = 1; label < count; label++) {
    const area = stats.intAt(label, cv.CC_STAT_AREA);
    keep[label] = area > MIN_BLOB_AREA && area < MAX_BLOB_AREA ? 1 : 0;
  }
  const mask = cv.Mat.zeros(bright.rows, bright.cols, cv.CV_8U);
  labels.data32S.forEach((label, i) => {
    if (keep[label]) mask.data[i] = 255;
  });
  return mask;
}

/** Full-size mask of the sparkle; empty when none was found. */
function sparkleMask(cv, rgb) {
  const cornerHeight = Math.trunc(rgb.rows * CORNER_FRACTION);
  const cornerWidth = Math.trunc(rgb.cols * CORNER_FRACTION);
  const corner = new cv.Rect(
    rgb.cols - cornerWidth,
    rgb.rows - cornerHeight,
    cornerWidth,
    cornerHeight,
  );
  const blobs = sparkleBlobs(cv, brightMask(cv, rgb.roi(corner)));
  const mask = cv.Mat.zeros(rgb.rows, rgb.cols, cv.CV_8U);
  if (cv.countNonZero(blobs) === 0) return mask;
  // Dilate to cover the anti-aliased edges of the sparkle.
  const kernel = cv.getStructuringElement(cv.MORPH_ELLIPSE, new cv.Size(DILATE_SIZE, DILATE_SIZE));
  cv.dilate(blobs, blobs, kernel, new cv.Point(-1, -1), DILATE_ITERATIONS);
  blobs.copyTo(mask.roi(corner));
  return mask;
}

/**
 * Returns `{ image, maskPixels }`: the image (RGBA, opaque) without the sparkle and
 * the number of inpainted pixels (0: nothing found, image unchanged).
 */
export function removeWatermark(cv, image) {
  const rgb = new cv.Mat();
  cv.cvtColor(cv.matFromImageData(image), rgb, cv.COLOR_RGBA2RGB);
  const mask = sparkleMask(cv, rgb);
  const maskPixels = cv.countNonZero(mask);
  const result = new cv.Mat();
  if (maskPixels > 0) cv.inpaint(rgb, mask, result, INPAINT_RADIUS, cv.INPAINT_NS);
  else rgb.copyTo(result);
  const rgba = new cv.Mat();
  cv.cvtColor(result, rgba, cv.COLOR_RGB2RGBA);
  return {
    image: { data: new Uint8ClampedArray(rgba.data), width: image.width, height: image.height },
    maskPixels,
  };
}

function defaultOutput(input) {
  const match = input.match(/^(.*?)(\.[^./]*)?$/);
  return `${match[1]}_clean${match[2] ?? ""}`;
}

async function main([input, output = input && defaultOutput(input)]) {
  if (!input) {
    console.error("usage: remove_watermark.deno.mjs <input> [output]");
    return 1;
  }
  const { cv } = await loadOpenCv();
  const { image, maskPixels } = removeWatermark(cv, decodeImage(await Deno.readFile(input)));
  await Deno.writeFile(output, encodeImage(image, output));
  console.log(maskPixels > 0 ? `Watermark mask: ${maskPixels} pixels` : "No watermark detected");
  console.log(`Saved: ${output}`);
  return 0;
}

if (import.meta.main) Deno.exit(await main(Deno.args));
