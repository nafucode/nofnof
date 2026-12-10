window.cleanMockupLogo = function (image) {
  const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
  const work = document.createElement('canvas');
  const width = work.width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = work.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const ctx = work.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0, width, height);
  const pixels = ctx.getImageData(0, 0, width, height);
  const data = pixels.data;
  const corners = [0, width - 1, width * (height - 1), width * height - 1].map((i) => i * 4);
  const colorDistance = (a, b) => Math.max(...[0, 1, 2].map((j) => Math.abs(data[a + j] - data[b + j])));
  const solidCorner = corners.find((a) => corners.filter((b) => colorDistance(a, b) <= 18).length >= 3);

  if (solidCorner !== undefined && corners.every((i) => data[i + 3] >= 250)) {
    const [red, green, blue] = data.subarray(solidCorner, solidCorner + 3);
    const queue = new Int32Array(width * height);
    const seen = new Uint8Array(width * height);
    let head = 0;
    let tail = 0;
    function visit(index) {
      if (seen[index]) return;
      seen[index] = 1;
      const i = index * 4;
      const distance = Math.max(Math.abs(data[i] - red), Math.abs(data[i + 1] - green), Math.abs(data[i + 2] - blue));
      if (distance <= 22) {
        data[i + 3] = 0;
        queue[tail++] = index;
      } else if (distance < 70) {
        const alpha = (distance - 22) / 48;
        for (const [channel, background] of [red, green, blue].entries()) {
          data[i + channel] = (data[i + channel] - background * (1 - alpha)) / alpha;
        }
        data[i + 3] *= alpha;
      }
    }

    // Only walk inward from the canvas border, so enclosed logo colors stay intact.
    for (let x = 0; x < width; x++) {
      visit(x);
      visit(width * (height - 1) + x);
    }
    for (let y = 0; y < height; y++) {
      visit(y * width);
      visit((y + 1) * width - 1);
    }
    while (head < tail) {
      const index = queue[head++];
      const x = index % width;
      if (x > 0) visit(index - 1);
      if (x < width - 1) visit(index + 1);
      if (index >= width) visit(index - width);
      if (index < width * (height - 1)) visit(index + width);
    }
    ctx.putImageData(pixels, 0, 0);
  }

  let left = width, right = -1, top = height, bottom = -1;
  for (let i = 0; i < width * height; i++) {
    if (data[i * 4 + 3] < 8) continue;
    const x = i % width;
    const y = Math.floor(i / width);
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  // A flat single-color image may itself be the intended mark.
  if (right < left) return image;
  const cropped = document.createElement('canvas');
  cropped.width = right - left + 1;
  cropped.height = bottom - top + 1;
  cropped.getContext('2d').drawImage(work, -left, -top);
  return cropped;
};
