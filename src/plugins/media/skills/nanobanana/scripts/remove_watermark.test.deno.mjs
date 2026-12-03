import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { decodeImage, loadOpenCv, removeWatermark } from "./remove_watermark.deno.mjs";

const FIXTURE = new URL("./testdata/watermarked.png", import.meta.url);
// SHA-256 of the RGB pixels the earlier OpenCV Python script (cv2.inpaint, INPAINT_NS)
// produced for the fixture: the port must stay pixel-identical to it.
const PYTHON_RESULT_RGB_SHA256 = "e9a15e91ff650e886bda256334a8b921c4370274f96e80368318abe0d21a8861";

function rgbSha256({ data }) {
  const rgb = new Uint8Array((data.length / 4) * 3);
  for (let src = 0, dst = 0; src < data.length; src += 4, dst += 3) {
    rgb.set(data.subarray(src, src + 3), dst);
  }
  return createHash("sha256").update(rgb).digest("hex");
}

test("removes the sparkle exactly like the Python script did", async () => {
  const { cv } = await loadOpenCv();
  const { image, maskPixels } = removeWatermark(cv, decodeImage(await Deno.readFile(FIXTURE)));
  assert.ok(maskPixels > 0);
  assert.equal(rgbSha256(image), PYTHON_RESULT_RGB_SHA256);
});

test("leaves an image without a sparkle unchanged", async () => {
  const { cv } = await loadOpenCv();
  const width = 200;
  const height = 120;
  // Opaque mid-gray: the result is always opaque, so the input must be too.
  const data = new Uint8ClampedArray(width * height * 4).map((_, i) => (i % 4 === 3 ? 255 : 128));
  const { image, maskPixels } = removeWatermark(cv, { data, width, height });
  assert.equal(maskPixels, 0);
  // Compare digests: a failing deepEqual on ~100k elements builds a diff that exhausts memory.
  assert.equal(rgbSha256(image), rgbSha256({ data }));
});
