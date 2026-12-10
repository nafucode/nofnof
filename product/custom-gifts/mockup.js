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
  const defaultStatus = status.textContent;
  const selected = (group) => studio.querySelector(`[name="mockup-${group}"]:checked`).value;
  const sideLabels = { front: 'Left chest', back: 'Upper back', sleeve: 'Left sleeve' };
  const logoZones = { front: [365, 179, 52, 37], back: [300, 158, 144, 76], sleeve: [306, 156, 58, 44] };
  const shirt = new Path2D('M245 65 Q300 84 355 65 L416 85 Q435 91 450 110 L501 179 L430 219 L410 190 L411 345 Q300 358 189 345 L190 190 L170 219 L99 179 L150 110 Q165 91 184 85 Z');
  const sideShirt = new Path2D('M280 65 Q306 80 325 67 L350 86 Q370 108 373 145 L383 343 Q312 359 224 345 L229 164 Q229 116 249 91 Z');
  const sleeve = new Path2D('M252 105 Q278 78 314 91 Q351 98 359 135 L366 190 Q303 219 245 194 Z');
  const photo = new Image();
  let photoState = 'loading';
  let logo = null;
  let uploadVersion = 0;
  let loadingLogo = false;
  let exporting = false;

  function paint(path, fill, stroke = 'rgba(55,68,84,.40)', width = 1.2) {
    const shape = typeof path === 'string' ? new Path2D(path) : path;
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(shape);
    }
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke(shape);
  }

  function drawShirt(style, side, color) {
    const isSide = side === 'sleeve';
    const fabric = ctx.createLinearGradient(135, 70, 458, 335);
    fabric.addColorStop(0, color);
    fabric.addColorStop(.62, color);
    fabric.addColorStop(1, `color-mix(in srgb, ${color}, #101827 18%)`);
    ctx.save();
    ctx.shadowColor = 'rgba(31,47,66,.24)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 10;
    paint(isSide ? sideShirt : shirt, fabric);
    ctx.restore();
    const seam = 'rgba(95,109,128,.54)';
    if (isSide) {
      paint(sleeve, fabric);
      paint('M247 184 Q305 207 364 179 M228 335 Q309 349 381 332', null, seam);
    } else {
      paint('M106 173 L172 210 M494 173 L428 210 M192 334 Q300 347 408 334 M185 88 Q207 124 190 190 M415 88 Q393 124 410 190', null, seam);
    }
    if (style === 'polo') {
      if (isSide) {
        paint('M280 65 L325 67 L340 86 L317 100 L295 82 L277 89 Z', color);
      } else if (side === 'back') {
        paint('M244 67 Q300 84 356 67 L360 86 Q300 109 240 86 Z', color);
      } else {
        paint('M244 66 Q300 84 356 66 L367 89 L333 129 L300 101 L267 129 L233 89 Z', color);
        paint('M292 107 L309 107 L309 152 L292 152 Z', color);
        paint('M300 117 a2 2 0 1 0 .1 0 M300 134 a2 2 0 1 0 .1 0', '#aab5c5', seam);
      }
    } else if (isSide) {
      paint('M280 67 Q303 82 324 68 M273 75 Q303 90 331 75', null, seam);
    } else if (side === 'back') {
      paint('M244 69 Q300 103 356 69 M239 76 Q300 118 361 76', null, seam);
    } else {
      paint('M245 65 Q300 84 355 65 Q350 115 300 122 Q250 115 245 65 Z', '#c2cad6');
      paint('M245 71 Q259 121 300 124 Q341 121 355 71', null, seam, 2);
    }
  }

  function drawLogo([x, y, width, height]) {
    if (logo) {
      const scale = Math.min(width / logo.naturalWidth, height / logo.naturalHeight) * Number(sizeInput.value) / 100;
      const w = logo.naturalWidth * scale;
      const h = logo.naturalHeight * scale;
      ctx.drawImage(logo, x - w / 2, y - h / 2, w, h);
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
    download.disabled = !logo || loadingLogo || exporting || (isSet && photoState !== 'ready');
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
    } else {
      drawShirt(style, side, selected('color'));
      drawLogo(logoZones[side]);
    }
  }

  photo.addEventListener('load', () => { photoState = 'ready'; render(); });
  photo.addEventListener('error', () => { photoState = 'error'; render(); });
  photo.src = 'gift-set-blank.webp';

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
  download.addEventListener('click', () => {
    const style = selected('style');
    const name = style === 'set' ? 'gift-set' : `${style}-${selected('side')}`;
    exporting = true;
    download.disabled = true;
    canvas.toBlob((blob) => {
      exporting = false;
      render();
      if (!blob) {
        status.textContent = 'The mockup could not be saved. Please try again.';
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `nofnof-${name}.png`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    }, 'image/png');
  });

  studio.hidden = false;
  render();
})();
