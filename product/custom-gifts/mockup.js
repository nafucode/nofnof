(() => {
  const studio = document.querySelector('.mockup-studio');
  const canvas = studio.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const fileInput = studio.querySelector('#mockup-logo');
  const status = studio.querySelector('#mockup-status');
  const placement = studio.querySelector('#mockup-placement');
  const sizeInput = studio.querySelector('#mockup-size');
  const colorPicker = studio.querySelector('#mockup-custom-color');
  const colorHex = studio.querySelector('#mockup-color-hex');
  const swatches = Array.from(studio.querySelectorAll('[name="mockup-color"]'));
  const angleInput = studio.querySelector('#mockup-angle');
  const angleValue = studio.querySelector('#mockup-angle-value');
  const angles = new Map();
  const remove = studio.querySelector('#mockup-remove');
  const download = studio.querySelector('#mockup-download');
  const downloadLogo = studio.querySelector('#mockup-download-logo');
  const removeBackground = studio.querySelector('#mockup-background');
  const defaultStatus = status.textContent;
  const selected = (group) => studio.querySelector(`[name="mockup-${group}"]:checked`).value;
  const sideLabels = { front: 'Left chest', back: 'Upper back', sleeve: 'Left sleeve' };
  const views = {
    crew: { front: [0, 0, 512, 494, 356, 121, 49, 33], back: [523, 0, 512, 494, 301, 119, 134, 72], sleeve: [1019, 0, 512, 494, 302, 130, 51, 37] },
    polo: { front: [0, 494, 512, 530, 356, 125, 49, 33], back: [523, 494, 512, 530, 301, 119, 134, 72], sleeve: [1019, 494, 512, 530, 310, 139, 51, 37] }
  };
  const neutralColor = colorPicker.value;
  let shirtColor = neutralColor;
  const apparel = new Image();
  let apparelState = 'loading';
  const garment = document.createElement('canvas');
  garment.width = 760;
  garment.height = 730;
  const garmentCtx = garment.getContext('2d', { willReadFrequently: true });
  let garmentKey = '';
  const photo = new Image();
  let photoState = 'loading';
  const giftPreview = document.createElement('canvas');
  giftPreview.width = canvas.width;
  giftPreview.height = canvas.height;
  const giftCtx = giftPreview.getContext('2d', { willReadFrequently: true });
  let giftMask;
  let giftColor = '';
  let logo = null;
  let cleanedLogo = null;
  let uploadVersion = 0;
  let loadingLogo = false;
  let exporting = false;

  function tint(data, hex, midtone, mask) {
    const channels = hex.slice(1).match(/../g).map((value) => parseInt(value, 16));
    const slopes = channels.map((value) => .5 + value / 510);
    for (let i = 0; i < data.length; i += 4) {
      const opacity = (mask ? mask[i + 3] : data[i + 3]) / 255;
      if (opacity === 0) continue;
      const light = data[i] * .2126 + data[i + 1] * .7152 + data[i + 2] * .0722 - midtone;
      for (let c = 0; c < 3; c++) {
        const channel = channels[c] + light * slopes[c];
        data[i + c] += (channel - data[i + c]) * (mask ? opacity : 1);
      }
    }
  }

  function drawGiftSet() {
    if (shirtColor === neutralColor) {
      ctx.drawImage(photo, 0, 0, 600, 400);
      return;
    }
    if (!giftMask) {
      const mask = document.createElement('canvas');
      mask.width = giftPreview.width;
      mask.height = giftPreview.height;
      const maskCtx = mask.getContext('2d');
      // Outline of the folded shirt in the original 1536 x 1024 gift-set photo.
      maskCtx.scale(mask.width / 1536, mask.height / 1024);
      maskCtx.fill(new Path2D('M119 765 Q121 738 157 660 Q141 646 150 615 Q183 522 225 421 L296 265 Q313 223 328 193 Q338 174 369 166 Q436 151 514 143 Q538 131 553 147 Q649 211 753 202 Q789 202 819 189 Q835 189 864 204 L960 245 Q1000 263 997 288 Q995 301 991 310 Q1002 321 998 337 Q995 357 984 381 Q944 517 908 638 Q872 761 836 895 Q832 916 816 910 Q804 914 792 912 Q522 855 255 800 L136 780 Q118 777 119 765 Z'));
      giftMask = maskCtx.getImageData(0, 0, mask.width, mask.height).data;
    }
    if (giftColor !== shirtColor) {
      giftCtx.drawImage(photo, 0, 0, giftPreview.width, giftPreview.height);
      const pixels = giftCtx.getImageData(0, 0, giftPreview.width, giftPreview.height);
      tint(pixels.data, shirtColor, 175, giftMask);
      giftCtx.putImageData(pixels, 0, 0);
      giftColor = shirtColor;
    }
    ctx.drawImage(giftPreview, 0, 0, 600, 400);
  }

  function drawShirt(style, side, color) {
    const key = [style, side, color].join('/');
    if (key !== garmentKey) {
      const [x, y, width, height] = views[style][side];
      garmentCtx.clearRect(0, 0, garment.width, garment.height);
      const ratio = Math.min(garment.width / width, garment.height / height);
      const w = width * ratio;
      const h = height * ratio;
      garmentCtx.drawImage(apparel, x, y, width, height, (garment.width - w) / 2, (garment.height - h) / 2, w, h);
      const pixels = garmentCtx.getImageData(0, 0, garment.width, garment.height);
      tint(pixels.data, color, 155);
      garmentCtx.putImageData(pixels, 0, 0);
      garmentKey = key;
    }
    ctx.save();
    ctx.shadowColor = 'rgba(29,43,60,.19)';
    ctx.shadowBlur = 25;
    ctx.shadowOffsetY = 12;
    ctx.drawImage(garment, 110, 14, 380, 365);
    ctx.restore();
  }

  function drawLogo([x, y, width, height], angle = 0, shear = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle * Math.PI / 180);
    ctx.transform(1, 0, shear, 1, 0, 0);
    const artwork = removeBackground.checked ? cleanedLogo : logo;
    if (artwork) {
      const sourceWidth = artwork.naturalWidth || artwork.width;
      const sourceHeight = artwork.naturalHeight || artwork.height;
      const scale = Math.min(width / sourceWidth, height / sourceHeight) * Number(sizeInput.value) / 100;
      const w = sourceWidth * scale;
      const h = sourceHeight * scale;
      ctx.drawImage(artwork, -w / 2, -h / 2, w, h);
      ctx.restore();
      return;
    }
    ctx.fillStyle = 'rgba(246,249,255,.86)';
    ctx.strokeStyle = '#526687';
    ctx.setLineDash([3, 3]);
    ctx.fillRect(-width / 2, -height / 2, width, height);
    ctx.strokeRect(-width / 2, -height / 2, width, height);
    ctx.fillStyle = '#243a58';
    ctx.font = '600 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('LOGO', 0, 0);
    ctx.restore();
  }

  function angleKey(style, side) {
    return style === 'set' ? style : `${style}/${side}`;
  }

  function render() {
    const style = selected('style');
    const side = selected('side');
    const isSet = style === 'set';
    const angle = angles.get(angleKey(style, side)) ?? (isSet ? 11 : 0);
    placement.hidden = isSet;
    angleInput.value = angle;
    angleValue.value = `${angle}°`;
    angleInput.setAttribute('aria-valuetext', `${angle} degrees`);
    remove.disabled = !logo && !loadingLogo;
    download.disabled = !logo || loadingLogo || exporting || (isSet ? photoState !== 'ready' : apparelState !== 'ready');
    downloadLogo.disabled = !logo || loadingLogo;
    canvas.setAttribute('aria-label', isSet ? 'Gift set photo, shirt and tumbler' : `${style === 'polo' ? 'Polo' : 'Crew neck'}, ${sideLabels[side]}`);

    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.fillStyle = '#edf1f7';
    ctx.fillRect(0, 0, 600, 400);
    if (isSet) {
      if (photoState === 'ready') {
        drawGiftSet();
        drawLogo([305, 204, 53, 36], angle, -.12);
        drawLogo([460, 182, 42, 34]);
      } else {
        ctx.font = '600 16px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#243a58';
        ctx.fillText(photoState === 'error' ? 'Gift set photo unavailable' : 'Loading gift set photo', 300, 200);
      }
    } else if (apparelState === 'ready') {
      drawShirt(style, side, shirtColor);
      drawLogo(views[style][side].slice(4), angle);
    } else {
      ctx.font = '600 16px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#243a58';
      ctx.fillText(apparelState === 'error' ? 'Garment photo unavailable' : 'Loading garment photo', 300, 200);
    }
  }

  photo.addEventListener('load', () => { photoState = 'ready'; render(); });
  photo.addEventListener('error', () => { photoState = 'error'; render(); });
  photo.src = 'gift-set-blank.webp';
  apparel.addEventListener('load', () => { apparelState = 'ready'; render(); });
  apparel.addEventListener('error', () => { apparelState = 'error'; render(); });
  apparel.src = 'apparel-photo-views.webp';

  fileInput.addEventListener('change', async () => {
    const file = fileInput.files[0];
    if (!file) return;
    const version = ++uploadVersion;
    loadingLogo = false;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) {
      fileInput.value = '';
      status.textContent = 'Choose a PNG, JPG or WebP file up to 10 MB.';
      render();
      return;
    }
    loadingLogo = true;
    status.textContent = 'Loading logo...';
    render();
    const url = URL.createObjectURL(file);
    const candidate = new Image();
    try {
      candidate.src = url;
      await candidate.decode();
      if (version !== uploadVersion) return;
      cleanedLogo = window.cleanMockupLogo(candidate);
      logo = candidate;
      status.textContent = `Logo ready: ${file.name}`;
    } catch {
      if (version !== uploadVersion) return;
      fileInput.value = '';
      status.textContent = 'This image could not be opened. Try another file.';
    } finally {
      URL.revokeObjectURL(url);
      if (version === uploadVersion) {
        loadingLogo = false;
        render();
      }
    }
  });

  remove.addEventListener('click', () => {
    uploadVersion++;
    logo = null;
    cleanedLogo = null;
    loadingLogo = false;
    fileInput.value = '';
    status.textContent = defaultStatus;
    render();
    fileInput.focus();
  });

  studio.addEventListener('change', (event) => {
    if (event.target.name === 'mockup-color') setColor(event.target.value);
    else if (event.target.type === 'radio') render();
  });
  function setColor(value, updateHex = true) {
    shirtColor = value.toLowerCase();
    colorPicker.value = shirtColor;
    if (updateHex) colorHex.value = shirtColor.toUpperCase();
    swatches.forEach((swatch) => { swatch.checked = swatch.value === shirtColor; });
    render();
  }
  colorPicker.addEventListener('input', () => setColor(colorPicker.value));
  colorHex.addEventListener('input', () => {
    const value = colorHex.value.trim();
    if (/^#?[\da-f]{6}$/i.test(value)) setColor(`#${value.replace(/^#/, '')}`, false);
  });
  colorHex.addEventListener('blur', () => { colorHex.value = shirtColor.toUpperCase(); });
  angleInput.addEventListener('input', () => {
    angles.set(angleKey(selected('style'), selected('side')), Number(angleInput.value));
    render();
  });
  sizeInput.addEventListener('input', render);
  removeBackground.addEventListener('change', render);
  downloadLogo.addEventListener('click', () => {
    const artwork = removeBackground.checked ? cleanedLogo : logo;
    const output = document.createElement('canvas');
    output.width = artwork.naturalWidth || artwork.width;
    output.height = artwork.naturalHeight || artwork.height;
    output.getContext('2d').drawImage(artwork, 0, 0);
    output.toBlob((blob) => savePng(blob, 'nofnof-logo.png'), 'image/png');
  });
  download.addEventListener('click', () => {
    const style = selected('style');
    const name = style === 'set' ? 'gift-set' : `${style}-${selected('side')}`;
    exporting = true;
    download.disabled = true;
    canvas.toBlob((blob) => {
      exporting = false;
      render();
      savePng(blob, `nofnof-${name}.png`);
    }, 'image/png');
  });

  function savePng(blob, name) {
    if (!blob) {
      status.textContent = 'The image could not be saved. Please try again.';
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  studio.hidden = false;
  render();
})();
