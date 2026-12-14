// Non-destructive tools shared by the canvas, comparisons and downloads.
const tr = (pt, en) => (document.documentElement.lang === 'en' ? en : pt);
const reportError = (error) => {
  console.error(error);
  setStatus(tr('Não foi possível concluir. ', 'Could not finish. ') + error.message);
};
function emptyStudioMetadata() {
  return {
    title: '',
    duration: '10:00',
    channel: 'Dott Watch Lab',
    avatar: '',
    name: '',
    brand: '',
    model: '',
    reference: '',
    notes: '',
    titleA: '',
    titleB: '',
    titleC: '',
    notesA: '',
    notesB: '',
    notesC: '',
    recommendationsA: '',
    recommendationsB: '',
    recommendationsC: '',
  };
}
let projectMeta = emptyStudioMetadata();
const studioMetadata = () => ({ ...projectMeta });
function resetStudioMetadata() {
  projectMeta = emptyStudioMetadata();
}
function cleanPro(raw) {
  if (!raw || typeof raw !== 'object') return {};
  const p = clone(raw);
  if (!validImage(p.mask)) delete p.mask;
  if (!validImage(p.backdrop?.src)) delete p.backdrop;
  if (!p.style || typeof p.style !== 'object') delete p.style;
  if (!p.grades || typeof p.grades !== 'object') delete p.grades;
  return p;
}
function validImage(v) {
  return typeof v === 'string' && v.length < 90000000 && /^data:image\/(png|jpeg|webp);base64,/.test(v);
}
const loadedImages = new Map();
function cachedImage(url) {
  if (!url) return null;
  if (!loadedImages.has(url)) {
    const im = new Image();
    im.onload = () => {
      for (const s of Object.values(state)) s._bgKey = s._baseKey = null;
      renderAll();
    };
    im.src = url;
    loadedImages.set(url, im);
    if (loadedImages.size > 36) {
      const keep = new Set(
        SLOTS.flatMap((id) => [
          state[id].pro.mask,
          state[id].pro.backdrop?.src,
          ...state[id].layers.map((l) => l.src),
        ]),
      );
      for (const key of loadedImages.keys()) {
        if (key !== url && !keep.has(key)) loadedImages.delete(key);
        if (loadedImages.size <= 36) break;
      }
    }
  }
  const im = loadedImages.get(url);
  return im.complete && im.naturalWidth ? im : null;
}
async function restoreStudio(meta) {
  resetStudioMetadata();
  for (const k of Object.keys(projectMeta)) if (typeof meta?.[k] === 'string') projectMeta[k] = meta[k];
  if (!validImage(projectMeta.avatar)) projectMeta.avatar = '';
  const sources = SLOTS.flatMap((id) => [
    state[id].pro.mask,
    state[id].pro.backdrop?.src,
    ...state[id].layers.map((l) => l.src),
  ]).filter(Boolean);
  await Promise.all(
    sources.map((url) => {
      cachedImage(url);
      return loadedImages
        .get(url)
        .decode()
        .catch(() => {});
    }),
  );
  document.dispatchEvent(new Event('studio-restore'));
}
function installPhoto(id, img) {
  const s = state[id],
    focus = focusC(s);
  if (s.pro.photoLocked) return;
  s.img = img;
  s.pro.photoHidden = false;
  delete s.pro.mask;
  if (s.fOn) setFocusC(s, focus);
  s.fEdit = false;
  s.fMaskShow = false;
  syncUI(id);
}
function refinedMask(s) {
  if (!s.img || !s.pro.mask) return null;
  const im = cachedImage(s.pro.mask);
  if (!im) return null;
  const r = photoRect(s);
  const key = [srcKey(s.pro.mask), r.dx, r.dy, r.w, r.h].join('|');
  if (s._maskKey !== key) {
    const c = (s._mask ||= mkCanvas());
    c._x.clearRect(0, 0, W, H);
    c._x.drawImage(im, r.dx, r.dy, r.w, r.h);
    s._maskKey = key;
  }
  return s._mask;
}
function gradeKey(s) {
  if (!s.pro.grades) return '';
  const f = focusC(s);
  return [
    JSON.stringify(s.pro.grades),
    s.fOn,
    s.pro.mask && srcKey(s.pro.mask),
    f.x,
    f.y,
    f.w,
    f.h,
    s.fsoft,
    s.frot,
  ].join('|');
}
function paintLighting(x, s) {
  if (!s.fOn || !(s.pro.glow || s.pro.cast)) return;
  const m = getMask(s),
    c = tmpB._x;
  for (const [strength, blur, y, color] of [
    [s.pro.cast, 34, 26, '#000000'],
    [s.pro.glow, 110, 0, '#fff5da'],
  ]) {
    if (!strength) continue;
    c.save();
    c.clearRect(0, 0, W, H);
    c.shadowBlur = blur;
    c.shadowColor = color;
    c.shadowOffsetY = y;
    c.drawImage(m, 0, 0);
    c.restore();
    c.globalCompositeOperation = 'destination-out';
    c.drawImage(m, 0, 0);
    c.globalCompositeOperation = 'source-over';
    x.save();
    x.globalAlpha = clampN(strength / 100, 0, 1);
    x.drawImage(tmpB, 0, 0);
    x.restore();
  }
}
const gradeControls = [
  ['sharp', 'Nitidez', 'Sharpness', 0],
  ['texture', 'Textura', 'Texture'],
  ['clarity', 'Claridade', 'Clarity'],
  ['high', 'Altas luzes', 'Highlights'],
  ['low', 'Sombras', 'Shadows'],
  ['temp', 'Temperatura', 'Temperature'],
  ['tint', 'Matiz', 'Tint'],
  ['vignette', 'Vinheta', 'Vignette', 0],
  ['dark', 'Curva · 25%', 'Curve · 25%'],
  ['mid', 'Curva · 50%', 'Curve · 50%'],
  ['light', 'Curva · 75%', 'Curve · 75%'],
];
function toneTable(g) {
  const pivots = [0, 64 + g.dark * 0.6, 128 + g.mid * 0.6, 192 + g.light * 0.6, 255];
  const table = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    const k = i >> 6,
      t = (i - 64 * k) / (k === 3 ? 63 : 64);
    const curve = pivots[k] * (1 - t) + pivots[k + 1] * t;
    const lights = g.high * 0.65 * smooth(Math.max(0, (i - 128) / 127));
    const shadows = g.low * 0.65 * smooth(Math.max(0, (128 - i) / 128));
    table[i] = curve - i + lights + shadows;
  }
  return table;
}
function applyGrade(x, s) {
  const grades = s.pro.grades;
  if (!grades) return;
  const regions = ['all', ...(s.fOn ? ['watch', 'back'] : [])];
  const active = regions.filter((k) => grades[k] && Object.values(grades[k]).some(Number));
  if (!active.length) return;
  const mask = active.some((k) => k !== 'all') ? getMask(s)._x.getImageData(0, 0, W, H).data : null;
  const pixels = x.getImageData(0, 0, W, H),
    d = pixels.data;
  const levels = new Map();
  function blurred(radius) {
    if (levels.has(radius)) return levels.get(radius);
    const ctx = tmpC._x;
    ctx.save();
    ctx.filter = 'blur(' + radius + 'px)';
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(x.canvas, 0, 0);
    ctx.restore();
    const values = ctx.getImageData(0, 0, W, H).data;
    levels.set(radius, values);
    return values;
  }
  for (const region of active) {
    const g = Object.fromEntries(gradeControls.map(([k]) => [k, numIn(grades[region][k], -100, 100, 0)]));
    const lut = toneTable(g),
      sign = region === 'watch' ? 1 : -1;
    const bands = [
      [g.sharp * 0.018, 1],
      [g.texture * 0.011, 4],
      [g.clarity * 0.008, 20],
    ]
      .filter(([gain]) => gain)
      .map(([gain, r]) => ({ gain, buffer: blurred(r) }));
    const local = region !== 'all';
    for (let row = 0, i = 0; row < H; row++) {
      const dy = (row / H - 0.5) * 2;
      for (let col = 0; col < W; col++, i += 4) {
        const mix = local ? (sign === 1 ? mask[i + 3] / 255 : 1 - mask[i + 3] / 255) : 1;
        if (!mix) continue;
        const luma = d[i] * 0.2126 + d[i + 1] * 0.7152 + d[i + 2] * 0.0722;
        let delta = lut[Math.round(luma)];
        for (let j = 0; j < bands.length; j++) {
          const { buffer: b, gain } = bands[j];
          delta += gain * (luma - (b[i] * 0.2126 + b[i + 1] * 0.7152 + b[i + 2] * 0.0722));
        }
        const dx = (col / W - 0.5) * 2;
        const v = 1 - g.vignette * 0.008 * smooth(Math.min(1, (dx * dx + dy * dy) * 0.65));
        d[i] += mix * ((d[i] + delta + g.temp * 0.35 + g.tint * 0.1) * v - d[i]);
        d[i + 1] += mix * ((d[i + 1] + delta - g.tint * 0.3) * v - d[i + 1]);
        d[i + 2] += mix * ((d[i + 2] + delta - g.temp * 0.35 + g.tint * 0.1) * v - d[i + 2]);
      }
    }
  }
  x.putImageData(pixels, 0, 0);
}

SHAPES.frame = { ...SHAPES.adesivo, name: tr('Foto', 'Photo') };
SHAPES.type = { ...SHAPES.adesivo, name: tr('Texto', 'Text') };
function layerExtras(L, o) {
  for (const k of ['hidden', 'locked', 'under', 'behind']) L[k] = o[k] === true;
  L.name = String(o.name || '').slice(0, 100);
  L.group = String(o.group || '').slice(0, 40);
  if (L.shape === 'frame') {
    if (validImage(o.src)) L.src = o.src;
    L.slant = numIn(o.slant, -600, 600, 0);
    L.scale = numIn(o.scale, 1, 5, 1);
    L.panX = numIn(o.panX, -1, 1, 0);
    L.panY = numIn(o.panY, -1, 1, 0);
  }
  if (L.shape === 'type') {
    L.value = String(o.value || '').slice(0, 800);
    L.style = typeof o.style === 'object' && o.style ? clone(o.style) : {};
  }
  return L;
}
function moveGroup(s, L, dx, dy) {
  if (L.locked) return;
  const parts = L.group ? s.layers.filter((q) => q.group === L.group && !q.locked) : [L];
  dx = clampN(dx, -Math.min(...parts.map((q) => q.x)), W - Math.max(...parts.map((q) => q.x)));
  dy = clampN(dy, -Math.min(...parts.map((q) => q.y)), H - Math.max(...parts.map((q) => q.y)));
  for (const q of parts) {
    q.x += dx;
    q.y += dy;
  }
}
function drawFrame(x, L) {
  const { w, h } = L,
    a = w / 2,
    b = h / 2,
    shift = L.slant || 0;
  x.beginPath();
  x.moveTo(-a + shift, -b);
  x.lineTo(a + shift, -b);
  x.lineTo(a - shift, b);
  x.lineTo(-a - shift, b);
  x.closePath();
  x.clip();
  const photo = cachedImage(L.src),
    width = w + 2 * Math.abs(shift);
  if (photo) {
    const scale = Math.max(width / photo.width, h / photo.height) * (L.scale || 1);
    const dw = photo.width * scale,
      dh = photo.height * scale;
    x.drawImage(
      photo,
      -dw / 2 + ((L.panX || 0) * (dw - width)) / 2,
      -dh / 2 + ((L.panY || 0) * (dh - h)) / 2,
      dw,
      dh,
    );
  } else {
    x.fillStyle = '#24392e';
    x.fillRect(-width / 2, -b, width, h);
    x.fillStyle = '#b5d8c4';
    x.font = '600 42px PortalJakarta';
    x.textAlign = 'center';
    x.fillText(tr('+ Foto', '+ Photo'), 0, 12, w * 0.85);
  }
}
function customLayer(x, L) {
  x.save();
  x.translate(L.x, L.y);
  x.rotate((L.rot * Math.PI) / 180);
  x.scale(L.flipH ? -1 : 1, L.flipV ? -1 : 1);
  if (L.shape === 'frame') drawFrame(x, L);
  else richBlock(x, L);
  x.restore();
}
const matte = mkCanvas();
function renderArtwork(x, s) {
  const behind = s.fOn && s.img && !s.pro.photoHidden;
  const restoreWatch = () => {
    const c = matte._x;
    c.clearRect(0, 0, W, H);
    c.drawImage(getBg(s), 0, 0);
    c.globalCompositeOperation = 'destination-in';
    c.drawImage(getMask(s), 0, 0);
    c.globalCompositeOperation = 'source-over';
    x.drawImage(matte, 0, 0);
  };
  for (const L of s.layers) if (L.under) drawLayer(x, L, s);
  const info = drawText(x, s);
  if (behind && s.pro.behind) restoreWatch();
  for (const L of s.layers)
    if (!L.under) {
      drawLayer(x, L, s);
      if (behind && L.behind && !L.hidden) restoreWatch();
    }
  return info;
}

const textBuffer = mkCanvas();
function richMain(x, s, opt) {
  textBuffer._x.clearRect(0, 0, W, H);
  const info = basicText(textBuffer._x, s, opt);
  if (!info.box) return info;
  const b = info.box,
    label = s.pro.style;
  const rows = info.lines.map((line) => ({
    text: line.t,
    font: line.font,
    size: line.fsL,
    color: s.colors[line.i],
    format: s.fmt[line.i],
    line: line.i,
  }));
  x.save();
  x.translate(b.cx, b.cy);
  x.rotate((s.tilt * Math.PI) / 180);
  const bar = s.bar ? Math.max(6, rows[0].size * 0.12) : 0;
  const space = bar * 2.3;
  if (bar) {
    x.fillStyle = s.barc;
    x.fillRect(s.align === 'right' ? b.w / 2 - bar : -b.w / 2, -b.h / 2, bar, b.h);
    x.translate(((s.align === 'right' ? -1 : 1) * space) / 2, 0);
  }
  paintWords(x, rows, b.w - space, b.h, label, s.align, s.to, s.lg, opt);
  x.restore();
  return info;
}
function richBlock(x, L) {
  const rows = L.value
    .split('\n')
    .slice(0, 12)
    .map((text, line) => ({
      text: fill(text),
      font: L.style.font || 'anton',
      size: 180,
      color: L.color,
      format: {},
      line,
    }));
  paintWords(x, rows, L.w, L.h, L.style, L.style.align || 'center', 6, 20, {});
}
const wordCanvas = mkCanvas();
function paintWords(x, rows, width, height, style, align, border, spacing, opt) {
  const ctx = wordCanvas._x;
  ctx.clearRect(0, 0, W, H);
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  ctx.textAlign = 'left';
  const lines = rows.map((row) => {
    let offset = 0,
      idx = 0,
      top = 0,
      bottom = 0;
    const words = row.text
      .split(/(\s+)/)
      .filter(Boolean)
      .map((token) => {
        const f = row.format,
          isWord = !!token.trim();
        const patch = isWord ? style.words?.[row.line + '-' + idx++] || {} : {};
        const fs = (row.size * numIn(patch.size, 30, 250, 100)) / 100;
        const font =
          (f.i || patch.italic ? 'italic ' : '') + fontStr(patch.font || style.font || row.font, fs);
        const tracking = ((style.tracking ?? f.tr ?? 0) * fs) / 100;
        ctx.font = font;
        const metrics = ctx.measureText(token);
        top = Math.max(top, metrics.actualBoundingBoxAscent);
        bottom = Math.max(bottom, metrics.actualBoundingBoxDescent);
        const w = measureLine(ctx, token, tracking);
        const word = {
          token,
          font,
          fs,
          tracking,
          w,
          offset,
          color: patch.color || row.color,
          bold: patch.bold ?? f.b,
          override: patch.color,
        };
        offset += w + tracking;
        return word;
      });
    return { words, w: Math.max(1, offset), top: top || row.size * 0.7, bottom, row };
  });
  const gap = (style.spacing ?? spacing) * rows[0].size * 0.0075;
  const total = lines.reduce((sum, line) => sum + line.top + line.bottom, 0) + gap * (lines.length - 1);
  const scale = Math.min(width / Math.max(1, ...lines.map((l) => l.w)), height / Math.max(1, total), 1.9);
  const actualW = Math.min(width, Math.max(...lines.map((l) => l.w)) * scale);

  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(scale, scale);
  let y = -total / 2;
  for (const line of lines) {
    const f = line.row.format,
      al = f.al || align;
    y += line.top;
    const left =
      al === 'center' ? -line.w / 2 : al === 'right' ? width / (2 * scale) - line.w : -width / (2 * scale);
    if (f.hl) {
      ctx.fillStyle = f.hl;
      ctx.fillRect(left - 10, y - line.top - 10, line.w + 20, line.top + line.bottom + 20);
    }
    for (const word of line.words) {
      if (!word.token.trim()) continue;
      const px = left + word.offset,
        fs = word.fs;
      ctx.save();
      ctx.font = word.font;
      const paint = (stroke) => paintLine(ctx, word.token, px, y, word.tracking, stroke);
      const thickness = (fs * (style.stroke ?? (f.on === false ? 0 : border))) / 100;
      if (opt.shadow !== false) {
        const direction = ((style.angle ?? 90) * Math.PI) / 180;
        ctx.shadowColor = 'rgba(0,0,0,' + numIn(style.opacity, 0, 100, 50) / 100 + ')';
        ctx.shadowBlur = style.blur ?? 26;
        ctx.shadowOffsetY = Math.sin(direction) * (style.distance ?? 8);
        ctx.shadowOffsetX = Math.cos(direction) * (style.distance ?? 8);
      }
      const outline = (color, w) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = w;
        paint(true);
        ctx.shadowColor = 'transparent';
      };
      if (style.outer) outline(style.outerColor || '#ffffff', thickness + (fs * style.outer) / 50);
      if (thickness > 0) outline(style.strokeColor || f.oc || '#000000', thickness);
      let ink = word.color;
      if (style.gradient && !word.override) {
        ink = ctx.createLinearGradient(0, y - line.top, 0, y);
        ink.addColorStop(0, word.color);
        ink.addColorStop(1, style.end || '#4caf7d');
      }
      if (word.bold) outline(ink, fs * 0.048);
      ctx.fillStyle = ink;
      paint(false);
      ctx.restore();
    }
    ctx.fillStyle = f.kc || line.row.color;
    if (f.u) ctx.fillRect(left, y + line.bottom + 4, line.w, line.top * 0.06);
    if (f.k) ctx.fillRect(left, y - line.top / 2, line.w, (line.top * 0.06 * (f.kt || 100)) / 100);
    y += line.bottom + gap;
  }
  ctx.restore();
  const perspective = numIn(style.perspective, -65, 65, 0) / 100;
  if (!perspective) {
    x.drawImage(wordCanvas, -W / 2, -H / 2);
    return;
  }
  const half = Math.max(1, actualW / 2);
  const center = align === 'center' ? 0 : (align === 'left' ? -1 : 1) * (width / 2 - half);
  for (
    let i = Math.max(0, Math.floor(W / 2 - width / 2 - 130));
    i < Math.min(W, W / 2 + width / 2 + 130);
    i++
  ) {
    const t = clampN((i - W / 2 - center) / half, -1, 1);
    const k = 1 - Math.abs(perspective) / 2 + (t * perspective) / 2;
    x.drawImage(wordCanvas, i, 0, 1, H, i - W / 2, (-H * k) / 2, 1, H * k);
  }
}

// U²-NetP runs entirely on the device. No image is sent to a service.
let segmenter;
function loadLocalScript(path) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = path;
    script.onload = resolve;
    script.onerror = () => reject(new Error(path));
    document.head.append(script);
  });
}
async function startSegmenter() {
  await loadLocalScript('vendor/ort.js');
  await loadLocalScript('vendor/segmentation.js');
  const data = window.segmentationFiles;
  const bytes = (src) => Uint8Array.from(atob(src), (c) => c.charCodeAt(0));
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmBinary = bytes(data.wasm);
  const url = URL.createObjectURL(
    new Blob(
      [
        data.module.replaceAll(
          'import.meta.url',
          JSON.stringify(new URL('vendor/ort.js', location.href).href),
        ),
      ],
      { type: 'text/javascript' },
    ),
  );
  ort.env.wasm.wasmPaths = { mjs: url, wasm: url };
  try {
    return await ort.InferenceSession.create(bytes(data.model), { executionProviders: ['wasm'] });
  } finally {
    delete window.segmentationFiles;
    URL.revokeObjectURL(url);
  }
}
async function segmentWatch(img) {
  const model = await (segmenter ||= startSegmenter().catch((error) => {
    segmenter = null;
    throw error;
  }));
  const size = 320,
    area = size * size;
  const temp = mkCanvas(size, size),
    x = temp._x;
  x.drawImage(img, 0, 0, size, size);
  const pixels = x.getImageData(0, 0, size, size),
    rgb = pixels.data;
  const data = new Float32Array(3 * area);
  for (let i = 0; i < area; i++) {
    data[i] = (rgb[i * 4] / 255 - 0.485) / 0.229;
    data[i + area] = (rgb[i * 4 + 1] / 255 - 0.456) / 0.224;
    data[i + 2 * area] = (rgb[i * 4 + 2] / 255 - 0.406) / 0.225;
  }
  const output = await model.run({
    [model.inputNames[0]]: new ort.Tensor('float32', data, [1, 3, size, size]),
  });
  const prob = output[model.outputNames[0]].data;
  let lo = 1,
    hi = 0;
  for (const p of prob) {
    lo = Math.min(lo, p);
    hi = Math.max(hi, p);
  }
  for (let i = 0; i < area; i++) {
    rgb.fill(255, i * 4, i * 4 + 3);
    rgb[i * 4 + 3] = 255 * smooth(clampN(((prob[i] - lo) / Math.max(0.001, hi - lo) - 0.22) / 0.56, 0, 1));
  }
  x.putImageData(pixels, 0, 0);
  return temp;
}

async function prepareArtwork(s) {
  const jobs = [];
  const fonts = new Set([s.font, ...s.fmt.map((f) => f.font)]);
  function addStyle(style) {
    if (!style) return;
    fonts.add(style.font);
    for (const word of Object.values(style.words || {})) if (word) fonts.add(word.font);
  }
  addStyle(s.pro.style);
  for (const l of s.layers) {
    if (l.hidden) continue;
    addStyle(l.style);
    if (l.shape === 'adesivo') jobs.push(stickerImg(l.src).decode());
    if (l.shape === 'frame' && l.src) {
      cachedImage(l.src);
      jobs.push(loadedImages.get(l.src).decode());
    }
  }
  if (s.pro.backdrop?.src) {
    cachedImage(s.pro.backdrop.src);
    jobs.push(loadedImages.get(s.pro.backdrop.src).decode());
  }
  if (s.pro.mask) {
    cachedImage(s.pro.mask);
    jobs.push(loadedImages.get(s.pro.mask).decode());
  }
  for (const font of fonts) if (font) jobs.push(ensureFont(font));
  await Promise.all(jobs);
}

const backgroundCanvas = mkCanvas();
const foregroundCanvas = mkCanvas();
function compositeBackdrop(s, photo) {
  const image = cachedImage(s.pro.backdrop?.src);
  if (!image) return photo;
  const x = backgroundCanvas._x;
  const scale = Math.max(W / image.width, H / image.height);
  const width = image.width * scale,
    height = image.height * scale;
  x.fillStyle = '#161616';
  x.fillRect(0, 0, W, H);
  x.drawImage(image, (W - width) / 2, (H - height) / 2, width, height);
  if (!s.img || s.pro.photoHidden) return backgroundCanvas;
  if (s.fOn) {
    const front = foregroundCanvas._x;
    front.clearRect(0, 0, W, H);
    front.drawImage(photo, 0, 0);
    front.globalCompositeOperation = 'destination-in';
    front.drawImage(getMask(s), 0, 0);
    front.globalCompositeOperation = 'source-over';
    x.drawImage(foregroundCanvas, 0, 0);
  } else x.drawImage(photo, 0, 0);
  return backgroundCanvas;
}
