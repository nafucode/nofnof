(() => {
  const studio = document.querySelector('.mockup-studio');
  const canvas = studio.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const fileInput = studio.querySelector('#mockup-logo');
  const status = studio.querySelector('#mockup-status');
  const placement = studio.querySelector('#mockup-placement');
  const colors = studio.querySelector('#mockup-colors');
  const sizeInput = studio.querySelector('#mockup-size');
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
  const tones = { '#e4e6eb': [1.1, 1.11, 1.14], '#22364f': [.28, .39, .52], '#28282a': [.26, .26, .28], '#faf9f4': [1.42, 1.4, 1.35] };
  const apparel = new Image();
  let apparelState = 'loading';
  const garment = document.createElement('canvas');
  garment.width = 760;
  garment.height = 730;
  const garmentCtx = garment.getContext('2d', { willReadFrequently: true });
  let garmentKey = '';
  const photo = new Image();
  let photoState = 'loading';
  let logo = null;
  let cleanedLogo = null;
  let uploadVersion = 0;
  let loadingLogo = false;
  let exporting = false;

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
      const [red, green, blue] = tones[color];
      for (let i = 0; i < pixels.data.length; i += 4) {
        pixels.data[i] *= red;
        pixels.data[i + 1] *= green;
        pixels.data[i + 2] *= blue;
      }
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

  function drawLogo([x, y, width, height]) {
    const artwork = removeBackground.checked ? cleanedLogo : logo;
    if (artwork) {
      const sourceWidth = artwork.naturalWidth || artwork.width;
      const sourceHeight = artwork.naturalHeight || artwork.height;
      const scale = Math.min(width / sourceWidth, height / sourceHeight) * Number(sizeInput.value) / 100;
      const w = sourceWidth * scale;
      const h = sourceHeight * scale;
      ctx.drawImage(artwork, x - w / 2, y - h / 2, w, h);
      return;
    }
    ctx.save();
    ctx.fillStyle = 'rgba(246,249,255,.86)';
    ctx.strokeStyle = '#526687';
    ctx.setLineDash([3, 3]);
    ctx.fillRect(x - width / 2, y - height / 2, width, height);
    ctx.strokeRect(x - width / 2, y - height / 2, width, height);
    ctx.fillStyle = '#243a58';
    ctx.font = '600 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('LOGO', x, y);
    ctx.restore();
  }

  function render() {
    const style = selected('style');
    const side = selected('side');
    const isSet = style === 'set';
    placement.hidden = isSet;
    colors.hidden = isSet;
    remove.disabled = !logo && !loadingLogo;
    download.disabled = !logo || loadingLogo || exporting || (isSet ? photoState !== 'ready' : apparelState !== 'ready');
    downloadLogo.disabled = !logo || loadingLogo;
    canvas.setAttribute('aria-label', isSet ? 'Gift set photo, shirt and tumbler' : `${style === 'polo' ? 'Polo' : 'Crew neck'}, ${sideLabels[side]}`);

    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.fillStyle = '#edf1f7';
    ctx.fillRect(0, 0, 600, 400);
    if (isSet) {
      if (photoState === 'ready') {
        ctx.drawImage(photo, 0, 0, 600, 400);
        drawLogo([305, 204, 53, 36]);
        drawLogo([460, 182, 42, 34]);
      } else {
        ctx.font = '600 16px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#243a58';
        ctx.fillText(photoState === 'error' ? 'Gift set photo unavailable' : 'Loading gift set photo', 300, 200);
      }
    } else if (apparelState === 'ready') {
      drawShirt(style, side, selected('color'));
      drawLogo(views[style][side].slice(4));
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
    if (event.target.type === 'radio') render();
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
