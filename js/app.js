(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const video = $('#camera'), canvas = $('#capture-canvas'), ctx = canvas.getContext('2d');
  const preview = $('#strip-preview'), upload = $('#photo-upload'), shutter = $('#shutter');
  const photos = [null, null, null, null];
  let stream = null, target = 0, layout = 'classic', color = '#fff5e6', filter = 'none', stickerId = 0, capturing = false;
  const status = (text) => { $('#studio-status').textContent = text; };
  const toast = (text) => {
    const node = $('#toast'); node.textContent = text; node.classList.add('show');
    window.setTimeout(() => node.classList.remove('show'), 1700);
  };
  const filterCss = (name) => ({ none: 'none', soft: 'brightness(1.1) saturate(.78) sepia(.08)', cherry: 'saturate(1.35) hue-rotate(-8deg) contrast(1.04)', mono: 'grayscale(1) contrast(1.08)' })[name] || 'none';
  const imageFrom = (source) => new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('That image could not be opened.'));
    image.src = source;
  });
  const updateShotCount = () => {
    const count = photos.filter(Boolean).length;
    $('#shot-count').textContent = `${count} / 4`;
    $('#shutter-hint').textContent = count === 4 ? 'ALL FOUR FRAMES READY' : `FRAME ${String(target + 1).padStart(2, '0')} · TAP TO SNAP`;
    $('#download').disabled = count === 0;
    shutter.disabled = !stream || capturing;
  };
  const setTarget = () => {
    target = photos.findIndex(photo => !photo);
    if (target < 0) target = 0;
    $('#screen-label').textContent = `CAM ${String(target + 1).padStart(2, '0')} · LIVE`;
    updateShotCount();
  };
  const render = () => {
    const stickers = $$('.decor-sticker', preview);
    preview.dataset.layout = layout;
    preview.style.backgroundColor = color;
    preview.replaceChildren();
    const filled = photos.map((photo, index) => ({ photo, index })).filter(item => item.photo);
    if (!filled.length) {
      const empty = document.createElement('div'); empty.className = 'strip-empty';
      empty.innerHTML = '<span>✧</span><strong>Four frames<br>of fun</strong><small>They’ll show up here</small>';
      preview.append(empty);
    } else {
      const list = document.createElement('div'); list.className = 'frame-list';
      filled.forEach(({ photo, index }) => {
        const image = document.createElement('img'); image.className = 'strip-frame';
        image.src = photo; image.alt = `Photo frame ${index + 1}`; image.style.filter = filterCss(filter);
        image.tabIndex = 0; image.title = `Click to retake frame ${index + 1}`;
        image.addEventListener('click', () => { target = index; $('#screen-label').textContent = `CAM ${String(index + 1).padStart(2, '0')} · RETAKE`; toast(`Frame ${index + 1} selected. Snap or upload a replacement.`); });
        list.append(image);
      });
      preview.append(list);
    }
    stickers.forEach(item => preview.append(item));
    const caption = $('#caption').value.slice(0, 28), captionPreview = $('#caption-preview');
    captionPreview.textContent = caption;
    captionPreview.hidden = !caption;
    if (caption && filled.length) preview.append(captionPreview);
    updateShotCount();
  };
  const saveFrame = (dataUrl, index = target) => {
    photos[index] = dataUrl;
    render(); setTarget();
    status(`Frame ${index + 1} saved on this device.`);
    toast(`Frame ${index + 1} in the strip!`);
  };
  $('#camera-start').addEventListener('click', async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      status('Camera access is not available here. Upload a photo instead.'); return;
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
      video.srcObject = stream; video.classList.add('visible'); $('#camera-empty').hidden = true;
      shutter.disabled = false; $('#camera-start').textContent = '◉ Camera ready';
      $('#camera-start').disabled = true; status('Camera ready. Your images stay in this browser.');
      setTarget();
    } catch (error) {
      status(error && error.name === 'NotAllowedError' ? 'Camera permission was not granted. You can still upload a photo.' : 'Could not start the camera. Try uploading a photo instead.');
    }
  });
  const countdown = async () => {
    if (!stream || capturing) return;
    capturing = true; updateShotCount();
    const label = $('#countdown');
    try {
      for (let n = 3; n > 0; n--) {
        label.hidden = false; label.textContent = n;
        await new Promise(resolve => window.setTimeout(resolve, 650));
      }
      label.hidden = true;
      if (!video.videoWidth) { status('Camera is still warming up. Try again in a moment.'); return; }
      canvas.width = video.videoWidth; canvas.height = video.videoHeight;
      ctx.save(); ctx.translate(canvas.width, 0); ctx.scale(-1, 1); ctx.drawImage(video, 0, 0); ctx.restore();
      $('#flash-overlay').classList.remove('fire'); void $('#flash-overlay').offsetWidth; $('#flash-overlay').classList.add('fire');
      saveFrame(canvas.toDataURL('image/jpeg', .92));
    } finally {
      capturing = false; label.hidden = true; updateShotCount();
    }
  };
  shutter.addEventListener('click', countdown);
  upload.addEventListener('change', async () => {
    const file = upload.files && upload.files[0]; upload.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) { status('Choose an image file to add a frame.'); return; }
    if (file.size > 18 * 1024 * 1024) { status('That file is over 18 MB. Choose a smaller image.'); return; }
    try {
      const data = await new Promise((resolve, reject) => {
        const reader = new FileReader(); reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('The image could not be read.'));
        reader.readAsDataURL(file);
      });
      const image = await imageFrom(data);
      const temp = document.createElement('canvas'), limit = 1800, scale = Math.min(1, limit / Math.max(image.naturalWidth, image.naturalHeight));
      temp.width = Math.round(image.naturalWidth * scale); temp.height = Math.round(image.naturalHeight * scale);
      temp.getContext('2d').drawImage(image, 0, 0, temp.width, temp.height);
      saveFrame(temp.toDataURL('image/jpeg', .92));
    } catch (_) { status('That image could not be used. Try another file.'); }
  });
  $$('.choice').forEach(button => button.addEventListener('click', () => {
    layout = button.dataset.layout;
    $$('.choice').forEach(item => { const active = item === button; item.classList.toggle('active', active); item.setAttribute('aria-pressed', String(active)); });
    render();
  }));
  $$('.swatch').forEach(button => button.addEventListener('click', () => {
    color = button.dataset.color;
    $$('.swatch').forEach(item => { const active = item === button; item.classList.toggle('active', active); item.setAttribute('aria-pressed', String(active)); });
    render();
  }));
  $$('.filter').forEach(button => button.addEventListener('click', () => {
    filter = button.dataset.filter;
    $$('.filter').forEach(item => { const active = item === button; item.classList.toggle('active', active); item.setAttribute('aria-pressed', String(active)); });
    render();
  }));
  const addSticker = (symbol, x, y) => {
    if (!photos.some(Boolean)) { toast('Add a photo first, then decorate!'); return; }
    const node = document.createElement('span'); node.className = 'decor-sticker'; node.textContent = symbol;
    node.setAttribute('role', 'button'); node.setAttribute('tabindex', '0'); node.setAttribute('aria-label', `Sticker ${symbol}; drag to move or press delete to remove`);
    node.dataset.stickerId = String(++stickerId);
    const rect = preview.getBoundingClientRect();
    node.style.left = `${Math.max(3, Math.min(88, ((x - rect.left) / rect.width) * 100))}%`;
    node.style.top = `${Math.max(3, Math.min(88, ((y - rect.top) / rect.height) * 100))}%`;
    let activePointer = null;
    node.addEventListener('pointerdown', event => { activePointer = event.pointerId; node.setPointerCapture(activePointer); });
    node.addEventListener('pointermove', event => {
      if (activePointer !== event.pointerId) return;
      const bounds = preview.getBoundingClientRect();
      node.style.left = `${Math.max(0, Math.min(92, ((event.clientX - bounds.left) / bounds.width) * 100))}%`;
      node.style.top = `${Math.max(0, Math.min(92, ((event.clientY - bounds.top) / bounds.height) * 100))}%`;
    });
    node.addEventListener('pointerup', () => { activePointer = null; });
    node.addEventListener('keydown', event => { if (event.key === 'Delete' || event.key === 'Backspace') node.remove(); });
    node.addEventListener('click', event => { if (event.detail === 0) node.remove(); });
    preview.append(node);
  };
  $$('.sticker').forEach(button => {
    button.addEventListener('dragstart', event => event.dataTransfer.setData('text/plain', button.dataset.sticker));
    button.addEventListener('click', () => {
      const rect = preview.getBoundingClientRect(), offset = stickerId % 5;
      addSticker(button.dataset.sticker, rect.left + rect.width * (.3 + offset * .08), rect.top + rect.height * (.35 + offset * .07));
    });
  });
  preview.addEventListener('dragover', event => event.preventDefault());
  preview.addEventListener('drop', event => { event.preventDefault(); const text = event.dataTransfer.getData('text/plain'); if ('♥★✿♡☁✦'.includes(text)) addSticker(text, event.clientX, event.clientY); });
  $('#retake').addEventListener('click', () => {
    const index = photos.findIndex(Boolean);
    if (index < 0) { toast('Take or upload a frame first.'); return; }
    target = index; $('#screen-label').textContent = `CAM ${String(index + 1).padStart(2, '0')} · RETAKE`;
    if (!stream) { upload.click(); toast(`Choose a replacement for frame ${index + 1}.`); } else toast(`Ready to retake frame ${index + 1}.`);
  });
  $('#caption').addEventListener('input', render);
  $('#download').addEventListener('click', async () => {
    const present = photos.map((photo, index) => ({ photo, index })).filter(item => item.photo);
    if (!present.length) return;
    const stickers = $$('.decor-sticker', preview).map(node => {
      const r = preview.getBoundingClientRect();
      return { text: node.textContent, x: (parseFloat(node.style.left) / 100) * r.width, y: (parseFloat(node.style.top) / 100) * r.height };
    });
    const strip = document.createElement('canvas'), context = strip.getContext('2d'), wide = layout === 'wide', grid = layout === 'grid';
    const margin = 35, gap = 14, cellW = wide ? 250 : 190, cellH = wide ? 170 : 138;
    const cols = grid || wide ? 2 : 1, rows = Math.ceil(present.length / cols);
    strip.width = cols * cellW + (cols + 1) * margin;
    const caption = $('#caption').value.trim();
    strip.height = rows * cellH + (rows + 1) * margin + (caption ? 64 : margin);
    context.fillStyle = color; context.fillRect(0, 0, strip.width, strip.height);
    const images = await Promise.all(present.map(item => imageFrom(item.photo)));
    images.forEach((image, i) => {
      const x = margin + (i % cols) * cellW, y = margin + Math.floor(i / cols) * cellH;
      context.save(); context.filter = ({ none: 'none', soft: 'brightness(1.1) saturate(.78) sepia(.08)', cherry: 'saturate(1.35) hue-rotate(-8deg) contrast(1.04)', mono: 'grayscale(1) contrast(1.08)' })[filter];
      const ratio = Math.max(cellW / image.width, cellH / image.height), sw = cellW / ratio, sh = cellH / ratio;
      context.drawImage(image, (image.width - sw) / 2, (image.height - sh) / 2, sw, sh, x, y, cellW, cellH); context.restore();
      context.strokeStyle = '#fff'; context.lineWidth = 6; context.strokeRect(x, y, cellW, cellH);
    });
    const rect = preview.getBoundingClientRect(), ratioX = strip.width / rect.width, ratioY = strip.height / rect.height;
    stickers.forEach(item => { context.font = `${Math.round(34 * ratioX)}px "Cherry Bomb One", sans-serif`; context.textAlign = 'center'; context.fillStyle = '#df5279'; context.fillText(item.text, item.x * ratioX, item.y * ratioY + 10); });
    if (caption) { context.fillStyle = '#5c3940'; context.textAlign = 'center'; context.font = `${wide ? 23 : 21}px cursive`; context.fillText(caption, strip.width / 2, strip.height - 25, strip.width - 30); }
    const link = document.createElement('a'); link.download = 'shutterbug-sticker-strip.png'; link.href = strip.toDataURL('image/png'); link.click();
    status('Your PNG strip is ready. It was created locally in your browser.');
  });
  $('#preview-date').textContent = new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  window.addEventListener('pagehide', () => { if (stream) stream.getTracks().forEach(track => track.stop()); });
  render(); setTarget();
})();
