'use strict';
const el = (tag, cls = '', text = '') => studioNode(tag, cls, text);
function button(label, fn, cls = '') {
  const b = el('button', cls, label);
  b.type = 'button';
  b.onclick = async (e) => {
    try {
      await fn(e);
    } catch (error) {
      reportError(error);
    }
  };
  return b;
}
function flex(...children) {
  const div = el('div', 'flow');
  div.append(...children);
  return div;
}
function field(name, control) {
  const label = el('label', 'field');
  label.append(el('span', '', name), control);
  return label;
}
function input(value, change, type = 'text') {
  const i = el('input');
  i.type = type;
  i.value = value;
  i.oninput = () => change(i.value);
  return i;
}
function pick(values, value, fn) {
  const menu = el('select');
  for (const [key, t] of values) menu.add(new Option(t, key));
  menu.value = value;
  menu.onchange = () => fn(menu.value);
  return menu;
}
function check(label, active, fn) {
  const c = el('input');
  c.type = 'checkbox';
  c.checked = !!active;
  c.onchange = () => fn(c.checked);
  const l = el('label', 'tick');
  l.append(c, document.createTextNode(label));
  return l;
}
function range(name, value, min, max, fn, step = 1) {
  const row = el('label', 'range'),
    out = el('output', '', String(value));
  const control = el('input');
  control.type = 'range';
  control.min = min;
  control.max = max;
  control.step = step;
  control.value = value;
  let raf;
  control.oninput = () => {
    out.textContent = control.value;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => fn(Number(control.value)));
  };
  control.onchange = () => {
    cancelAnimationFrame(raf);
    fn(Number(control.value));
  };
  row.append(el('span', '', name), control, out);
  return row;
}
function fileButton(label, fn, multiple = false) {
  const picker = el('input');
  picker.type = 'file';
  picker.multiple = multiple;
  picker.accept = 'image/jpeg,image/png,image/webp';
  picker.onchange = () => {
    Promise.resolve(fn([...picker.files])).catch(reportError);
    picker.value = '';
  };
  return button(label, () => picker.click());
}
function dialog(title) {
  const d = el('dialog', 'pro-dialog');
  const body = el('div', 'modal-content'),
    header = el('header', 'flow');
  const close = button(tr('Fechar', 'Close'), () => d.close());
  header.append(el('h2', '', title), close);
  d.append(header, body);
  document.body.append(d);
  d.addEventListener('close', () => d.remove(), { once: true });
  d.showModal();
  return { d, body };
}
const title = (pt, en) => el('h3', '', tr(pt, en));
const hint = (pt, en) => el('p', 'note', tr(pt, en));
const current = () => state[studioActive];
function paint(id = studioActive) {
  render(id);
  scheduleAutosave();
}
function commit(id = studioActive, refresh = true) {
  syncUI(id);
  render(id);
  checkpoint(id);
  scheduleAutosave();
  if (refresh) refreshDock(id);
}
function chooseSlot(id) {
  document.querySelector('[data-studio-slot="' + id + '"]').click();
}
const dockNames = {
  gallery: ['Galeria', 'Gallery'],
  templates: ['Modelos', 'Templates'],
  develop: ['Revelar', 'Develop'],
  type: ['Tipografia', 'Typography'],
  stack: ['Camadas', 'Layers'],
};
let dock = '',
  region = 'all',
  galleryMode = 'all';
const dockPanels = {
  gallery: galleryPanel,
  templates: templatePanel,
  develop: developPanel,
  type: typePanel,
  stack: layerPanel,
};
function showDock(key) {
  if (dock !== key)
    for (const inspector of document.querySelectorAll('.studio-inspector')) inspector.scrollTop = 0;
  dock = key;
  for (const id of SLOTS) {
    $('dock' + id).hidden = !key;
    const inspector = $('dock' + id).parentNode;
    inspector.classList.toggle('expanded-tools', !!key);
    for (const b of inspector.querySelectorAll('[data-dock]'))
      b.setAttribute('aria-pressed', b.dataset.dock === key);
  }
  refreshDock();
}
function refreshDock(id = studioActive) {
  if (!dock || id !== studioActive) return;
  const host = $('dock' + id);
  host.replaceChildren();
  dockPanels[dock](host, id, state[id]);
}
function setupTools() {
  const toolbar = document.querySelector('.studio-toolbar');
  const more = toolbar.querySelector('details');
  const actions = el('div', 'pro flow actions');
  const buildActions = () => {
    actions.replaceChildren(
      button(tr('Projetos', 'Projects'), projectsDialog),
      button(tr('Importar ZIP', 'Import ZIP'), () => openPackDialog()),
      button(tr('Sincronizar', 'Sync'), () => openSyncDialog()),
      button(tr('Simular YouTube', 'YouTube preview'), simulate),
      button(tr('Diagnóstico', 'Checks'), diagnose),
      button(tr('ZIP de JPGs', 'JPGs ZIP'), exportZip, 'zip'),
    );
  };
  buildActions();
  toolbar.insertBefore(actions, more);
  for (const id of SLOTS) {
    const cv = $('cv' + id),
      inspector = cv.closest('.cover').querySelector('.studio-inspector');
    const menu = el('div', 'pro tool-menu'),
      host = el('section', 'pro dock');
    host.id = 'dock' + id;
    host.hidden = true;
    inspector.prepend(menu);
    inspector.append(host);
    const buildMenu = () => {
      menu.replaceChildren();
      for (const [key, labels] of Object.entries(dockNames)) {
        const b = button(tr(...labels), () => showDock(dock === key ? '' : key));
        b.dataset.dock = key;
        menu.append(b);
      }
    };
    buildMenu();
    for (const b of inspector.querySelectorAll('[role=tab]')) b.addEventListener('click', () => showDock(''));
    for (const [key, panel] of [
      ['type', 'texto'],
      ['develop', 'ajustes'],
      ['stack', 'elementos'],
    ]) {
      const target = $('panel-' + panel + id);
      const shortcut = button(tr(...dockNames[key]) + ' ↗', () => showDock(key), 'pro shortcut');
      target.querySelector('h3').after(shortcut);
      shortcut.dataset.shortcut = key;
    }
    inspector.querySelector('#file' + id).accept = 'image/jpeg,image/png,image/webp';
    for (const line of inspector.querySelectorAll('.tl input[type=text]')) {
      line.addEventListener('focus', () => {
        state[id].sel = -1;
        state[id].textSel = true;
      });
    }
    setupZoom(cv, id);
    setupEmpty(cv, id);
    const thumb = $('thumb' + id).parentElement;
    thumb.addEventListener('click', () => refreshDock(id));
    thumb.addEventListener('dragover', (e) => {
      e.preventDefault();
      thumb.classList.add('over');
    });
    thumb.addEventListener('dragleave', () => thumb.classList.remove('over'));
    thumb.addEventListener('drop', (e) => {
      e.preventDefault();
      thumb.classList.remove('over');
      chooseSlot(id);
      const frame = gallery.find((g) => g.id === e.dataTransfer.getData('text/dott-frame'));
      if (frame) useFrame(frame, id);
      else importPhotos(id, e.dataTransfer.files);
    });
    cv.addEventListener(
      'drop',
      (e) => {
        const frame = gallery.find((g) => g.id === e.dataTransfer.getData('text/dott-frame'));
        if (frame) {
          e.preventDefault();
          e.stopImmediatePropagation();
          useFrame(frame, id);
        }
      },
      true,
    );
    cv.addEventListener('pointerdown', () => {
      const sel = state[id].layers[state[id].sel];
      if (sel?.shape === 'type') showDock('type');
      else if (sel?.shape === 'frame') showDock('stack');
      else if (dock === 'stack' || dock === 'type') refreshDock();
    });
    document.addEventListener('language-updated', () => {
      buildMenu();
      for (const b of inspector.querySelectorAll('[data-shortcut]'))
        b.textContent = tr(...dockNames[b.dataset.shortcut]) + ' ↗';
    });
  }
  const observer = new MutationObserver(() => {
    buildActions();
    document.dispatchEvent(new Event('language-updated'));
    showDock(dock);
  });
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  document.addEventListener('studio-restore', () => {
    showDock('');
  });
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-act],#newBtn')) refreshDock();
    if (e.target.closest('#newBtn')) showDock('');
  });
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && ['z', 'y'].includes(e.key.toLowerCase()) && !e.defaultPrevented) return;
    if (e.defaultPrevented && ['z', 'y', 'Backspace', 'Delete'].includes(e.key)) refreshDock();
  });
  document.addEventListener('paste', (e) => {
    if (document.querySelector('dialog[open]')) return;
    const files = [...e.clipboardData.files].filter((f) => f.type.startsWith('image/'));
    if (files.length) {
      e.preventDefault();
      importPhotos(studioActive, files);
    }
  });
}
function setupZoom(cv, id) {
  const viewport = el('div', 'viewport');
  cv.before(viewport);
  viewport.append(cv);
  const bar = el('div', 'pro flow zoom');
  let zoom = 1,
    pan = false,
    origin = null;
  const fit = button('100%', () => resize(1)),
    hand = button(tr('Mover', 'Pan'), () => setPan(!pan));
  function setPan(on) {
    pan = on;
    hand.setAttribute('aria-pressed', on);
    viewport.classList.toggle('panning', on);
  }
  function resize(scale) {
    const cx = (viewport.scrollLeft + viewport.clientWidth / 2) / zoom,
      cy = (viewport.scrollTop + viewport.clientHeight / 2) / zoom;
    zoom = clampN(scale, 1, 4);
    cv.style.width = zoom * 100 + '%';
    fit.textContent = Math.round(zoom * 100) + '%';
    viewport.scrollLeft = cx * zoom - viewport.clientWidth / 2;
    viewport.scrollTop = cy * zoom - viewport.clientHeight / 2;
    if (zoom === 1) setPan(false);
  }
  viewport.addEventListener(
    'pointerdown',
    (e) => {
      if (!pan && e.button !== 1) return;
      e.preventDefault();
      e.stopPropagation();
      viewport.setPointerCapture(e.pointerId);
      origin = [e.clientX + viewport.scrollLeft, e.clientY + viewport.scrollTop];
    },
    true,
  );
  viewport.onpointermove = (e) => {
    if (origin) {
      viewport.scrollLeft = origin[0] - e.clientX;
      viewport.scrollTop = origin[1] - e.clientY;
    }
  };
  viewport.onpointerup = viewport.onpointercancel = () => {
    origin = null;
  };
  const compare = button(tr('Ver original', 'Original'), () => {});
  const release = () => render(id);
  compare.onpointerdown = (e) => {
    const s = state[id];
    if (!s.img) return;
    compare.setPointerCapture(e.pointerId);
    const r = photoRect(s),
      ctx = cv.getContext('2d');
    ctx.fillStyle = '#161616';
    ctx.fillRect(0, 0, W, H);
    ctx.drawImage(s.img, r.dx, r.dy, r.w, r.h);
  };
  compare.onpointerup = compare.onpointercancel = release;
  const minus = button('−', () => resize(zoom - 0.25)),
    plus = button('+', () => resize(zoom + 0.25));
  bar.append(minus, fit, plus, hand, compare);
  viewport.after(bar);
  document.addEventListener('language-updated', () => {
    hand.textContent = tr('Mover', 'Pan');
    compare.textContent = tr('Ver original', 'Original');
  });
}

// The gallery keeps files and small previews. Full images are decoded only on demand.
const gallery = [];
const savedStars = new Set(savedList('frame-favorites'));
const frameKey = (file) => [file.name, file.size, file.lastModified].join('/');
function sharpness(ctx, w, h, matteData = null) {
  const data = ctx.getImageData(0, 0, w, h).data;
  const l = (i) => data[i] * 0.2126 + data[i + 1] * 0.7152 + data[i + 2] * 0.0722;
  let n = 0,
    sq = 0;
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = (y * w + x) * 4;
      if (matteData && matteData[i + 3] < 150) continue;
      const v = 4 * l(i) - l(i + 4) - l(i - 4) - l(i + w * 4) - l(i - w * 4);
      sq += v * v;
      n++;
    }
  return Math.round(Math.sqrt(sq / Math.max(1, n)) * 10) / 10;
}
async function fileImage(file) {
  const im = new Image(),
    url = URL.createObjectURL(file);
  try {
    im.src = url;
    await im.decode();
    im._file = file;
    return im;
  } finally {
    URL.revokeObjectURL(url);
  }
}
function scaled(img, max) {
  const ratio = Math.min(1, max / Math.max(img.width, img.height));
  const c = mkCanvas(Math.max(1, Math.round(img.width * ratio)), Math.max(1, Math.round(img.height * ratio)));
  c._x.drawImage(img, 0, 0, c.width, c.height);
  return c;
}
const latestPhoto = {};
async function importPhotos(id, files, category = 'watch') {
  const inputs = [...files].filter((f) => /^image\/(png|jpeg|webp)$/.test(f.type));
  if (!inputs.length) return;
  showDock('gallery');
  const ticket = (latestPhoto[id] = uid());
  try {
    const frames = await AssetLibrary.importItems(inputs.map((file) => ({ file, category })));
    if (ticket !== latestPhoto[id]) return;
    if (!state[id].pro.photoLocked && (!state[id].img || inputs.length === 1)) {
      await useFrame(frames[0], id);
    }
    const added = frames.length - frames.duplicates;
    const message =
      added === 1 ? tr('1 nova imagem.', '1 new image.') : added + tr(' novas imagens.', ' new images.');
    const reused =
      frames.duplicates === 1
        ? tr(' 1 duplicata reutilizada.', ' 1 duplicate reused.')
        : frames.duplicates
          ? ' ' + frames.duplicates + tr(' duplicatas reutilizadas.', ' duplicates reused.')
          : '';
    setStatus(message + reused);
  } catch (error) {
    reportError(error);
  } finally {
    $('file' + id).value = '';
  }
}
async function useFrame(frame, id, layer = null, add = false) {
  const ticket = (latestPhoto[id] = uid());
  const s = state[id];
  if (!layer && s.pro.photoLocked) {
    setStatus(tr('Destrave a foto base em Camadas.', 'Unlock the base in Layers.'));
    return false;
  }
  const im = await fileImage(frame.file);
  const src = layer ? await photoData(im, true) : null;
  const newMask = !layer && s.pro.backdrop ? await foregroundForBackdrop(im) : null;
  if (ticket !== latestPhoto[id] || state[id] !== s) return false;
  if (layer) {
    if (layer.locked || (!add && !s.layers.includes(layer))) return false;
    layer.src = src;
    cachedImage(layer.src);
    if (add) {
      if (s.layers.length >= 60) return false;
      s.layers.push(layer);
      s.sel = s.layers.length - 1;
      s.textSel = false;
    }
  } else {
    if (s.pro.photoLocked) return false;
    registerImg(im);
    installPhoto(id, im);
    if (s.pro.backdrop) {
      s.fOn = !!newMask;
      if (newMask) s.pro.mask = newMask;
    }
  }
  commit(id);
  return true;
}
function galleryPanel(host, id, s) {
  AssetLibrary.panel(host, id, s);
}

function developPanel(host, id, s) {
  const p = s.pro;
  host.append(title('Revelação seletiva', 'Selective editing'));
  if (p.backdrop)
    host.append(
      flex(
        el('span', '', tr('Fundo', 'Background') + ' · ' + p.backdrop.name),
        button(tr('Remover fundo', 'Clear backdrop'), () => {
          if (!p.photoLocked) {
            delete p.backdrop;
            commit(id);
          } else setStatus(tr('Destrave a foto em Camadas.', 'Unlock the photo in Layers.'));
        }),
      ),
    );
  const buttons = flex(
    button(tr('Recorte inteligente', 'Smart cutout'), () => openMask(id, true), 'primary'),
    button(tr('Pincel', 'Brush'), () => openMask(id)),
  );
  host.append(buttons);
  host.append(
    hint(
      'O recorte é calculado neste dispositivo. Refine a seleção com o pincel.',
      'Cutouts run on this device. Use the brush to refine the selection.',
    ),
  );
  if (s.img) {
    host.append(
      check(tr('Usar seleção', 'Enable selection'), s.fOn, (val) => {
        if (val && !s.pro.mask && !s.fOn) placeFocus(s, W / 2, H / 2);
        s.fOn = val;
        s.fEdit = false;
        commit(id);
      }),
    );
    if (s.fOn) {
      host.append(
        flex(
          button(tr('Baixar recorte PNG', 'Download PNG cutout'), () => exportCutout(s)),
          button(tr('Salvar recorte na biblioteca', 'Save cutout to library'), () => exportCutout(s, true)),
        ),
        check(tr('Mostrar máscara', 'Show mask'), s.fMaskShow, (on) => {
          s.fMaskShow = on;
          render(id);
        }),
        check(tr('Texto atrás do relógio', 'Text behind watch'), p.behind, (v) => {
          p.behind = v;
          paint();
        }),
        range(tr('Desfoque fora', 'Outer blur'), s.fblur, 0, 40, (v) => {
          s.fblur = v;
          syncFocusSliders(id);
          paint();
        }),
        range(tr('Escurecer fora', 'Darken outside'), s.fdim, 0, 100, (v) => {
          s.fdim = v;
          syncFocusSliders(id);
          paint();
        }),
        range(tr('Sombra externa', 'Cast shadow'), p.cast || 0, 0, 100, (v) => {
          p.cast = v;
          paint();
        }),
        range(tr('Luz de fundo', 'Backlight'), p.glow || 0, 0, 100, (v) => {
          p.glow = v;
          paint();
        }),
      );
      if (p.mask)
        host.append(
          button(tr('Voltar à seleção oval', 'Use ellipse'), () => {
            delete p.mask;
            placeFocus(s, W / 2, H / 2);
            commit();
          }),
        );
    }
  }
  if (!s.fOn) region = 'all';
  const areas = flex();
  for (const [key, name] of [
    ['all', tr('Geral', 'Global')],
    ['watch', tr('Relógio', 'Watch')],
    ['back', tr('Fundo', 'Backdrop')],
  ]) {
    const b = button(name, () => {
      region = key;
      if (region !== 'all' && !s.fOn) {
        s.fOn = true;
        s.fdim = 0;
        placeFocus(s, W / 2, H / 2);
      }
      commit();
    });
    b.disabled = !s.img;
    b.setAttribute('aria-pressed', region === key);
    areas.append(b);
  }
  host.append(areas);
  const target = region,
    g = p.grades?.[target] || {};
  const curve = mkCanvas(270, 110);
  curve.className = 'curve';
  function drawCurve() {
    const x = curve._x,
      table = toneTable({ dark: 0, mid: 0, light: 0, high: 0, low: 0, ...g });
    x.clearRect(0, 0, 270, 110);
    x.strokeStyle = '#7dcba0';
    x.lineWidth = 2;
    x.beginPath();
    for (let i = 0; i < 256; i++) x.lineTo(7 + i, 105 - ((i + table[i]) * 100) / 255);
    x.stroke();
  }
  for (const [k, pt, en, min = -100] of gradeControls) {
    if (k === 'dark') {
      host.append(curve);
      drawCurve();
    }
    host.append(
      range(tr(pt, en), g[k] || 0, min, 100, (value) => {
        p.grades ||= {};
        p.grades[target] = g;
        g[k] = value;
        drawCurve();
        paint(id);
      }),
    );
  }
  host.append(
    button(tr('Zerar esta área', 'Reset area'), () => {
      if (p.grades) delete p.grades[target];
      commit();
    }),
  );
}
async function openMask(id, automatic = false) {
  const s = state[id],
    img = s.img;
  if (!img) {
    setStatus(tr('Escolha uma foto primeiro.', 'Choose a photo first.'));
    return;
  }
  const { d, body } = dialog(tr('Recorte do relógio', 'Watch cutout'));
  const base = scaled(img, 1800),
    w = base.width,
    h = base.height;
  const preview = mkCanvas(w, h),
    mask = mkCanvas(w, h),
    overlay = mkCanvas(w, h);
  const x = preview._x,
    m = mask._x,
    o = overlay._x;
  preview.className = 'brush-view';
  let size = 35,
    mode = 'paint',
    drag = false,
    busy = false,
    history = [],
    redo = [];
  const message = hint(
    'Pinte a área do relógio. O vermelho mostra o fundo.',
    'Paint the watch area. Red indicates the background.',
  );
  function update() {
    x.drawImage(base, 0, 0);
    o.globalCompositeOperation = 'source-over';
    o.clearRect(0, 0, w, h);
    o.fillStyle = '#e742546b';
    o.fillRect(0, 0, w, h);
    o.globalCompositeOperation = 'destination-out';
    o.drawImage(mask, 0, 0);
    x.drawImage(overlay, 0, 0);
  }
  function remember() {
    history.push(m.getImageData(0, 0, w, h));
    if (history.length > 12) history.shift();
    redo = [];
  }
  function step(from, to) {
    if (!from.length || busy) return;
    to.push(m.getImageData(0, 0, w, h));
    m.putImageData(from.pop(), 0, 0);
    update();
  }
  const existing = cachedImage(s.pro.mask);
  if (existing) m.drawImage(existing, 0, 0, w, h);
  else if (s.fOn) {
    const r = photoRect(s);
    m.drawImage(getMask(s), (-r.dx * w) / r.w, (-r.dy * h) / r.h, (W * w) / r.w, (H * h) / r.h);
  }
  function point(e) {
    const r = preview.getBoundingClientRect();
    return [((e.clientX - r.left) * w) / r.width, ((e.clientY - r.top) * h) / r.height];
  }
  let last;
  function dab(e) {
    if (!drag) return;
    const at = point(e);
    m.save();
    m.globalCompositeOperation = mode === 'paint' ? 'source-over' : 'destination-out';
    m.lineWidth = (size * w) / preview.getBoundingClientRect().width;
    m.lineCap = 'round';
    m.strokeStyle = '#fff';
    m.beginPath();
    m.moveTo(...last);
    m.lineTo(...at);
    m.stroke();
    m.restore();
    last = at;
    update();
  }
  preview.onpointerdown = (e) => {
    if (busy) return;
    remember();
    drag = true;
    preview.setPointerCapture(e.pointerId);
    last = point(e);
    dab(e);
  };
  preview.onpointermove = dab;
  preview.onpointerup = preview.onpointercancel = () => (drag = false);
  const apply = button(
    tr('Aplicar recorte', 'Apply cutout'),
    async () => {
      if (busy || state[id].img !== img) return;
      const url = mask.toDataURL();
      cachedImage(url);
      await loadedImages.get(url).decode();
      if (!s.fOn) s.fdim = 0;
      s.pro.mask = url;
      s.fOn = true;
      s.fEdit = false;
      s.fMaskShow = false;
      commit(id);
      d.close();
    },
    'primary',
  );
  async function detect() {
    if (busy) return;
    busy = apply.disabled = true;
    message.textContent = tr('Detectando o assunto na foto…', 'Finding the subject…');
    try {
      const result = await segmentWatch(img);
      remember();
      m.clearRect(0, 0, w, h);
      m.drawImage(result, 0, 0, w, h);
      update();
      message.textContent = tr(
        'Confira a pulseira e as bordas. O vermelho mostra o fundo.',
        'Check the strap and edges. Red indicates the background.',
      );
    } catch (error) {
      console.error(error);
      message.textContent = tr(
        'Detecção indisponível. Use o pincel.',
        'Detection unavailable. Use the brush.',
      );
    } finally {
      busy = apply.disabled = false;
    }
  }
  const modeMenu = pick(
    [
      ['paint', tr('Incluir', 'Add')],
      ['erase', tr('Remover', 'Erase')],
    ],
    mode,
    (val) => (mode = val),
  );
  body.append(
    flex(
      button(tr('Detectar relógio', 'Find watch'), detect),
      modeMenu,
      range(tr('Pincel', 'Brush'), size, 2, 160, (v) => (size = v)),
      button('↶', () => step(history, redo)),
      button('↷', () => step(redo, history)),
      button(tr('Limpar', 'Clear'), () => {
        if (!busy) {
          remember();
          m.clearRect(0, 0, w, h);
          update();
        }
      }),
      apply,
    ),
    message,
    preview,
  );
  update();
  if (automatic) await detect();
}

function savedList(key) {
  try {
    return JSON.parse(lsGet('dott.2.' + key) || '[]');
  } catch {
    return [];
  }
}
function storeList(key, data) {
  if (!lsSet('dott.2.' + key, JSON.stringify(data)))
    throw new Error(tr('Espaço local insuficiente.', 'Not enough local space.'));
}
function typePanel(host, id, s) {
  const blocks = s.layers.filter((l) => l.shape === 'type');
  const L = blocks.includes(s.layers[s.sel]) ? s.layers[s.sel] : null;
  const owner = L || s.pro;
  const style = owner.style || {};
  const update = () => {
    owner.style = style;
    paint(id);
  };
  const fonts = FONTS.map((f) => [f.id, f.name]);
  host.append(title('Blocos de texto', 'Text blocks'));
  const blockPicker = pick(
    [
      ['-1', tr('Título principal', 'Main title')],
      ...blocks.map((q) => [String(s.layers.indexOf(q)), q.name || q.value.slice(0, 22)]),
    ],
    String(L ? s.sel : -1),
    (v) => {
      s.sel = +v;
      s.textSel = s.sel === -1;
      syncLayerUI(id);
      render(id);
      refreshDock();
    },
  );
  host.append(
    flex(
      blockPicker,
      button(tr('+ Bloco', '+ Block'), () => {
        if (s.layers.length >= 60) return;
        const block = sanitizeLayer({
          shape: 'type',
          value: tr('NOVO TEXTO', 'NEW TEXT'),
          color: '#ffffff',
          w: 670,
          h: 175,
          x: 960,
          y: 820,
          style: {},
        });
        s.layers.push(block);
        s.sel = s.layers.length - 1;
        s.textSel = false;
        commit();
      }),
    ),
  );
  if (L?.locked || (!L && s.pro.mainLocked)) {
    host.append(hint('Desbloqueie em Camadas.', 'Unlock in Layers.'));
    return;
  }
  const text = el('textarea');
  text.rows = 3;
  text.value = L ? L.value : s.lines.join('\n').trimEnd();
  text.oninput = () => {
    if (L) L.value = text.value.split('\n').slice(0, 12).join('\n');
    else {
      const lines = text.value.split('\n');
      s.lines = [lines[0] || '', lines[1] || '', lines.slice(2).join(' ')];
      s.cid = CUSTOM;
      syncUI(id);
    }
    paint();
    refreshWords();
  };
  host.append(
    text,
    flex(
      pick(fonts, style.font || s.font, (v) => {
        style.font = v;
        if (!L) {
          s.font = v;
          syncUI(id);
        }
        ensureFont(v).then(update);
        update();
      }),
      input(
        L ? L.color : s.colors[0],
        (v) => {
          if (L) L.color = v;
          else {
            s.colors.fill(v);
            syncUI(id);
          }
          update();
        },
        'color',
      ),
    ),
  );
  if (L)
    host.append(
      pick(
        [
          ['left', tr('Esquerda', 'Left')],
          ['center', tr('Centro', 'Center')],
          ['right', tr('Direita', 'Right')],
        ],
        style.align || 'center',
        (v) => {
          style.align = v;
          update();
        },
      ),
    );
  const wordTools = el('div', 'words');
  let selected = '';
  function refreshWords() {
    wordTools.replaceChildren();
    const tokens = [];
    text.value.split('\n').forEach((line, i) => {
      const words = fill(line).trim().split(/\s+/).filter(Boolean);
      for (const [j, token] of words.entries()) tokens.push([i + '-' + j, token]);
    });
    if (!tokens.length) return;
    if (!tokens.some(([k]) => k === selected)) selected = tokens[0][0];
    const chips = flex();
    for (const [k, t] of tokens) {
      const b = button(t, () => {
        selected = k;
        refreshWords();
      });
      b.setAttribute('aria-pressed', selected === k);
      chips.append(b);
    }
    const ref = selected,
      word = style.words?.[ref] || {};
    const patch = (key, v) => {
      style.words ||= {};
      style.words[ref] = word;
      word[key] = v;
      update();
    };
    wordTools.append(
      hint('Selecione uma palavra para personalizar.', 'Pick a word to customize.'),
      chips,
      flex(
        input(
          word.color || L?.color || s.colors[Number(selected.split('-')[0])] || '#ffffff',
          (v) => patch('color', v),
          'color',
        ),
        pick([['', tr('Fonte do bloco', 'Block font')], ...fonts], word.font || '', (v) => {
          patch('font', v);
          ensureFont(v).then(update);
        }),
        check(tr('Negrito', 'Bold'), word.bold, (v) => patch('bold', v)),
        check(tr('Itálico', 'Italic'), word.italic, (v) => patch('italic', v)),
      ),
      range(tr('Tamanho %', 'Size %'), word.size || 100, 40, 220, (v) => patch('size', v)),
      button(tr('Limpar palavra', 'Reset word'), () => {
        if (style.words) delete style.words[selected];
        update();
        refreshWords();
      }),
    );
  }
  refreshWords();
  host.append(wordTools);
  const slider = (key, pt, en, def, min, max) =>
    range(tr(pt, en), style[key] ?? def, min, max, (v) => {
      style[key] = v;
      update();
    });
  const color = (key, fallback) =>
    input(
      style[key] || fallback,
      (v) => {
        style[key] = v;
        update();
      },
      'color',
    );
  host.append(
    slider('tracking', 'Letras', 'Tracking', 0, -8, 36),
    slider('spacing', 'Entrelinhas', 'Line spacing', L ? 20 : s.lg, 0, 120),
    slider('perspective', 'Perspectiva', 'Perspective', 0, -65, 65),
    flex(
      check(tr('Gradiente', 'Gradient'), style.gradient, (v) => {
        style.gradient = v;
        update();
      }),
      color('end', '#4caf7d'),
    ),
    flex(slider('stroke', 'Contorno', 'Stroke', L ? 6 : s.to, 0, 30), color('strokeColor', '#000000')),
    flex(slider('outer', 'Contorno 2', 'Outer stroke', 0, 0, 20), color('outerColor', '#ffffff')),
    slider('distance', 'Sombra · distância', 'Shadow distance', 8, 0, 120),
    slider('angle', 'Direção', 'Direction', 90, -180, 180),
    slider('opacity', 'Intensidade', 'Intensity', 50, 0, 100),
    slider('blur', 'Desfoque', 'Blur', 26, 0, 110),
    check(tr('Atrás do relógio', 'Behind watch'), owner.behind, (v) => {
      owner.behind = v;
      if (v && !s.fOn) {
        s.fOn = true;
        s.fdim = 0;
        placeFocus(s, 1340, 540);
      }
      commit();
    }),
  );
  const favorites = savedList('styles');
  host.append(
    button(tr('Salvar estilo', 'Save style'), () => {
      const name = prompt(tr('Nome do estilo', 'Style name'));
      if (!name) return;
      favorites.push({
        name,
        style: clone(style),
        color: L?.color || s.colors[0],
        font: s.font,
        fmt: clone(s.fmt),
        bar: s.bar,
        barc: s.barc,
        lg: s.lg,
        to: s.to,
        colors: clone(s.colors),
      });
      storeList('styles', favorites);
      refreshDock();
    }),
    button(tr('Limpar efeitos', 'Reset effects'), () => {
      owner.style = {};
      commit();
    }),
  );
  favorites.forEach((f, i) =>
    host.append(
      flex(
        button(f.name, () => {
          owner.style = clone(f.style);
          if (L) {
            L.color = f.color;
            L.style.font ||= f.font;
          } else
            for (const key of ['colors', 'font', 'fmt', 'bar', 'barc', 'lg', 'to']) s[key] = clone(f[key]);
          commit();
        }),
        button('×', () => {
          favorites.splice(i, 1);
          storeList('styles', favorites);
          refreshDock();
        }),
      ),
    ),
  );
}

function makeFrame(x, y, w, h, slant = 0) {
  return sanitizeLayer({ shape: 'frame', x, y, w, h, slant, under: true, shadow: false });
}
function layerName(l) {
  return (
    l.name ||
    (l.shape === 'type'
      ? l.value.slice(0, 30)
      : l.shape === 'frame'
        ? tr('Foto', 'Photo')
        : SHAPES[l.shape].name)
  );
}
function layerPanel(host, id, s) {
  const layers = s.layers,
    chosen = layers[s.sel];
  host.append(title('Camadas', 'Layers'));
  host.append(styleButtons(id));
  const selected = new Set();
  function rowFor(q, index, name, isMain = false) {
    const row = el('div', 'layer-row');
    const hidden = isMain ? 'mainHidden' : 'hidden',
      lock = isMain ? 'mainLocked' : 'locked';
    const select = button((q.group ? '↳ ' : '') + name, () => {
      s.sel = index;
      s.textSel = isMain && !s.pro.mainLocked;
      syncLayerUI(id);
      render(id);
      refreshDock();
    });
    select.title = name;
    select.setAttribute('aria-pressed', index === s.sel);
    const mark = isMain ? el('span') : check('', false, (v) => (v ? selected.add(q) : selected.delete(q)));
    const hide = button(q[hidden] ? '○' : '●', () => {
      q[hidden] = !q[hidden];
      commit();
    });
    hide.title = tr('Visibilidade', 'Visibility');
    const lockBtn = button(q[lock] ? '🔒' : '🔓', () => {
      q[lock] = !q[lock];
      if (isMain) s.textSel = false;
      commit();
    });
    lockBtn.title = tr('Travar posição', 'Lock position');
    row.append(mark, select, hide, lockBtn);
    host.append(row);
  }
  const drawRows = (under) =>
    layers
      .map((q, i) => [q, i])
      .reverse()
      .filter(([q]) => !!q.under === under)
      .forEach(([q, i]) => rowFor(q, i, layerName(q)));
  drawRows(false);
  rowFor(s.pro, -1, s.pro.name || tr('Título principal', 'Main title'), true);
  drawRows(true);
  host.append(
    flex(
      el('span', '', tr('Foto base', 'Base photo')),
      check(tr('Visível', 'Visible'), !s.pro.photoHidden, (v) => {
        s.pro.photoHidden = !v;
        commit();
      }),
      check(tr('Travada', 'Locked'), s.pro.photoLocked, (v) => {
        s.pro.photoLocked = v;
        commit();
      }),
    ),
  );
  const target = chosen || s.pro;
  host.append(
    field(
      tr('Nome da camada', 'Layer name'),
      input(target.name || '', (v) => {
        target.name = v;
        scheduleAutosave();
      }),
    ),
  );
  host.lastChild.querySelector('input').onchange = () => commit();
  if (chosen && !chosen.locked) {
    const invoke = (a) => {
      layerAction({ dataset: { id, act: a } });
      commit();
    };
    host.append(
      flex(
        button('↑', () => invoke('lup')),
        button('↓', () => invoke('ldn')),
        button(tr('Duplicar', 'Duplicate'), () => invoke('ldup')),
        button(tr('Excluir', 'Delete'), () => invoke('ldel')),
      ),
      check(tr('Abaixo do título', 'Below title'), chosen.under, (v) => {
        chosen.under = v;
        commit();
      }),
    );
    if (chosen.shape === 'type') host.append(button(tr('Editar texto', 'Edit text'), () => showDock('type')));
    if (chosen.shape === 'frame') frameControls(host, chosen);
  }
  function changeSelected(action, min = 1) {
    const list = layers.filter((l) => selected.has(l) && !l.locked);
    if (list.length < min) {
      setStatus(tr('Marque as camadas desbloqueadas.', 'Check unlocked layers.'));
      return;
    }
    action(list);
    commit(id, false);
  }
  function align(key, mode) {
    changeSelected(
      (list) => {
        const size = key === 'x' ? W : H;
        const dim = key === 'x' ? 'w' : 'h';
        if (mode === 'spread') {
          list.sort((a, b) => a[key] - b[key]);
          const low = list[0][key] - list[0][dim] / 2,
            high = list.at(-1)[key] + list.at(-1)[dim] / 2;
          const gap = (high - low - list.reduce((sum, item) => sum + item[dim], 0)) / (list.length - 1);
          let cursor = low;
          for (const item of list) {
            item[key] = cursor + item[dim] / 2;
            cursor += item[dim] + gap;
          }
          return;
        }
        const low = list.length === 1 ? 0 : Math.min(...list.map((l) => l[key] - l[dim] / 2));
        const high = list.length === 1 ? size : Math.max(...list.map((l) => l[key] + l[dim] / 2));
        list.forEach(
          (l) =>
            (l[key] =
              mode === 'start' ? low + l[dim] / 2 : mode === 'end' ? high - l[dim] / 2 : (low + high) / 2),
        );
      },
      mode === 'spread' ? 3 : 1,
    );
  }
  host.append(
    hint(
      'Marque as camadas para alinhar, distribuir ou mover em grupo.',
      'Check layers to align, distribute or move together.',
    ),
    flex(
      button(tr('Agrupar', 'Group'), () =>
        changeSelected((list) => {
          const tag = uid();
          list.forEach((l) => (l.group = tag));
          refreshDock();
        }, 2),
      ),
      button(tr('Desagrupar', 'Ungroup'), () =>
        changeSelected((list) => {
          const groups = list.map((l) => l.group);
          layers.filter((q) => groups.includes(q.group)).forEach((q) => (q.group = ''));
          refreshDock();
        }),
      ),
    ),
  );
  for (const key of ['x', 'y']) {
    const labels =
      key === 'x'
        ? [tr('Esq.', 'Left'), tr('Centro', 'Center'), tr('Dir.', 'Right')]
        : [tr('Topo', 'Top'), tr('Meio', 'Middle'), tr('Base', 'Bottom')];
    host.append(
      flex(
        ...['start', 'center', 'end', 'spread'].map((mode, i) =>
          button(labels[i] || tr('Distribuir ', 'Spread ') + key.toUpperCase(), () => align(key, mode)),
        ),
      ),
    );
  }
}
function frameControls(host, frame) {
  host.append(
    fileButton(tr('Escolher foto', 'Choose photo'), (files) =>
      useFrame({ file: files[0] }, studioActive, frame),
    ),
  );
  if (gallery.length) {
    const strip = el('div', 'strip');
    for (const f of gallery) {
      const b = button('', () => useFrame(f, studioActive, frame)),
        im = el('img');
      im.src = f.url;
      im.alt = f.file.name;
      b.append(im);
      strip.append(b);
    }
    host.append(strip);
  }
  for (const [k, label, min, max, step] of [
    ['scale', 'Zoom', 1, 5, 0.05],
    ['panX', 'X', -1, 1, 0.01],
    ['panY', 'Y', -1, 1, 0.01],
    ['slant', tr('Diagonal', 'Slant'), -500, 500, 5],
  ]) {
    host.append(
      range(
        label,
        frame[k],
        min,
        max,
        (v) => {
          frame[k] = v;
          paint();
        },
        step,
      ),
    );
  }
}
const englishTemplates = {
  Review: ['THE VERDICT', 'ON THIS WATCH'],
  Comparativo: ['VS'],
  Lista: ['TOP 3'],
  Opinião: ['WORTH', 'IT?'],
  Unboxing: ['FIRST', 'LOOK'],
  Alternativas: ['ALTERNATIVES'],
  Oferta: ['DEAL', '{preco_br}'],
  Minimalista: ['{modelo}'],
};
const templates = [
  ['Review', 'Review', ['O VEREDITO', 'DO RELÓGIO'], { z: 122, ox: 22, ts: 96, dim: 15 }],
  [
    'Comparativo',
    'Comparison',
    ['VS'],
    { ts: 55, tx: 720, bar: false, frames: [[1540, 540, 1160, 1080, 160]] },
  ],
  [
    'Lista',
    'List',
    ['TOP 3'],
    {
      ts: 72,
      tx: 510,
      ty: 325,
      frames: [
        [960, 540, 640, 1080, 80],
        [1660, 540, 760, 1080, 80],
      ],
    },
  ],
  ['Opinião', 'Opinion', ['VALE', 'A PENA?'], { z: 154, ox: 42, ts: 114, tilt: -7, dim: 28 }],
  [
    'Unboxing',
    'Unboxing',
    ['PRIMEIRO', 'OLHAR'],
    { z: 180, ox: -84, oy: 30, side: 'right', align: 'right', ts: 84, ty: 214, dim: 24 },
  ],
  [
    'Alternativas',
    'Alternatives',
    ['ALTERNATIVAS'],
    {
      ts: 107,
      ty: 330,
      frames: [
        [1590, 270, 660, 540],
        [1590, 810, 660, 540],
      ],
    },
  ],
  ['Oferta', 'Deal', ['OFERTA', '{preco_br}'], { z: 117, ox: 27, ts: 106, ty: 180, dim: 25 }],
  ['Minimalista', 'Minimal', ['{modelo}'], { bar: false, ts: 55, ty: 358, to: 2, dim: 8 }],
];
function templateState(photo, pt, lines, options) {
  const { frames = [], ...props } = options;
  const next = Object.assign(blankCard(), props, { img: photo });
  next.lines = [...tr(lines, englishTemplates[pt]), '', ''].slice(0, 3);
  if (pt === 'Minimalista' && !vars().modelo) next.lines[0] = tr('SEU RELÓGIO', 'YOUR WATCH');
  if (pt === 'Oferta' && !vars().preco_br) next.lines[1] = tr('SEU PREÇO', 'YOUR PRICE');
  next.colors = ['#ffffff', '#7dcba0', '#ffffff'];
  if (frames.length) next.pro.split = frames[0][0] - frames[0][2] / 2 + Math.abs(frames[0][4] || 0);
  next.layers = frames.map((args) => makeFrame(...args));
  return next;
}
async function templatePreview(canvas, layout, others) {
  const x = canvas._x;
  x.save();
  x.scale(canvas.width / W, canvas.height / H);
  x.fillStyle = '#264f39';
  x.fillRect(0, 0, W, H);
  if (layout.img) {
    const r = photoRect(layout);
    x.drawImage(layout.img, r.dx, r.dy, r.w, r.h);
    x.fillStyle = 'rgba(0,0,0,' + layout.dim / 100 + ')';
    x.fillRect(0, 0, W, H);
  } else {
    x.strokeStyle = '#90b5a1';
    x.lineWidth = 50;
    x.beginPath();
    x.arc(layout.side === 'right' ? 345 : 1490, 500, layout.z * 2.6, 0, Math.PI * 2);
    x.stroke();
  }
  for (const [i, layer] of layout.layers.entries()) {
    if (others[i]) {
      layer.src = others[i].url;
      cachedImage(layer.src);
      await loadedImages.get(layer.src).decode();
    }
    customLayer(x, layer);
  }
  basicText(x, layout);
  x.restore();
}
function templatePanel(host, id, s) {
  host.append(title('Modelos Dott', 'Dott templates'));
  const grid = el('div', 'templates');
  host.append(grid);
  const others = gallery.filter(
    (f) =>
      f.file !== s.img?._file && (!f.category || f.category === 'watch' || f.categories?.includes('watch')),
  );
  for (const [pt, en, lines, options] of templates) {
    const b = button(tr(pt, en), async () => {
      if (s.pro.photoLocked || s.layers.some((q) => q.locked) || s.pro.mainLocked) {
        if (
          !confirm(
            tr('Substituir a composição com camadas travadas?', 'Replace the layout with locked layers?'),
          )
        )
          return;
      }
      const ticket = (latestPhoto[id] = uid());
      const next = templateState(s.img, pt, lines, options);
      for (const [i, layer] of next.layers.entries())
        if (others[i]) {
          const im = await fileImage(others[i].file);
          layer.src = await photoData(im, true);
          cachedImage(layer.src);
        }
      if (latestPhoto[id] !== ticket || state[id] !== s) return;
      next.sel = next.layers.length ? 0 : -1;
      state[id] = next;
      commit(id, false);
      if (studioActive === id) {
        showDock(next.layers.length ? 'stack' : '');
        studioPanel('texto');
      }
    });
    const c = mkCanvas(320, 180);
    b.prepend(c);
    grid.append(b);
    templatePreview(c, templateState(s.img, pt, lines, options), others).catch(reportError);
  }
  host.append(
    hint(
      'Os modelos usam a foto atual e, quando necessário, as próximas imagens da galeria. Ajuste cada foto em Camadas.',
      'Templates use the active photo and additional gallery images. Edit each photo in Layers.',
    ),
  );
  const saved = savedList('templates');
  host.append(
    button(tr('Salvar composição', 'Save layout'), () => {
      const name = prompt(tr('Nome do modelo', 'Template name'));
      if (!name) return;
      const layout = {};
      for (const k of SNAP_KEYS) layout[k] = clone(s[k]);
      delete layout.pro.mask;
      delete layout.pro.backdrop;
      layout.layers = clone(s.layers);
      for (const layer of layout.layers) if (layer.shape === 'frame') delete layer.src;
      layout.focus = focusC(s);
      saved.push({ name, layout });
      storeList('templates', saved);
      refreshDock();
    }),
  );
  saved.forEach(({ name, layout }, i) =>
    host.append(
      flex(
        button(name, () => {
          const next = clone(layout),
            sources = s.layers.filter((l) => l.shape === 'frame').map((l) => l.src);
          for (const q of next.layers) if (q.shape === 'frame') q.src = sources.shift();
          if (s.pro.backdrop) next.pro.backdrop = s.pro.backdrop;
          if (s.pro.mask) next.pro.mask = s.pro.mask;
          const f = next.focus;
          delete next.focus;
          Object.assign(s, next, { sel: -1, textSel: false, fEdit: false });
          setFocusC(s, f);
          commit();
        }),
        button('×', () => {
          saved.splice(i, 1);
          storeList('templates', saved);
          refreshDock();
        }),
      ),
    ),
  );
}

function cleanCanvas(id, width = W) {
  const c = mkCanvas(width, Math.round((width * H) / W));
  const s = state[id];
  const ctx = c._x;
  ctx.scale(width / W, width / W);
  ctx.drawImage(getBg(s), 0, 0);
  renderArtwork(ctx, s);
  return c;
}
function videoCard(photo, name, channel, avatar, duration, tag) {
  const card = el('article', 'video-card');
  const visual = el('div', 'video-photo');
  const image = el('img');
  image.src = photo;
  image.alt = name;
  visual.append(image, el('span', 'runtime', duration));
  const details = el('div', 'video-info'),
    icon = el('div', 'channel-icon', (channel[0] || 'D').toUpperCase());
  if (avatar) {
    const pic = el('img');
    pic.src = avatar;
    pic.alt = '';
    icon.replaceChildren(pic);
  }
  const copy = el('div');
  copy.append(el('strong', '', name), el('p', '', channel));
  if (tag) copy.append(el('small', '', tag));
  details.append(icon, copy);
  card.append(visual, details);
  return card;
}
function simulate() {
  const { body } = dialog(tr('Simulador do YouTube', 'YouTube simulator'));
  const layout = el('div', 'feed dark home');
  const images = SLOTS.map((id) => cleanCanvas(id, 960).toDataURL('image/jpeg', 0.92));
  const refs = [];
  const redraw = () => {
    layout.replaceChildren();
    for (const [i, id] of SLOTS.entries()) {
      const label =
        projectMeta['title' + id] ||
        projectMeta.title ||
        $('vModelo').value ||
        tr('Título do vídeo', 'Video title');
      layout.append(
        videoCard(
          images[i],
          label,
          projectMeta.channel,
          projectMeta.avatar,
          projectMeta.duration,
          tr('Capa ', 'Cover ') + id,
        ),
      );
    }
    for (const ref of refs) layout.append(videoCard(ref.photo, ref.name, ref.channel, '', ref.duration, ''));
    scheduleAutosave();
  };
  const mode = pick(
    [
      ['home', tr('Início · desktop', 'Desktop home')],
      ['phone', tr('Celular', 'Phone')],
      ['sidebar', tr('Recomendados', 'Suggested')],
    ],
    'home',
    (v) => {
      layout.classList.remove('home', 'phone', 'sidebar');
      layout.classList.add(v);
    },
  );
  const theme = button(tr('Fundo claro', 'Light mode'), () => {
    const dark = layout.classList.toggle('dark');
    theme.textContent = dark ? tr('Fundo claro', 'Light mode') : tr('Fundo escuro', 'Dark mode');
  });
  const channel = fileButton(tr('Avatar', 'Avatar'), async (files) => {
    projectMeta.avatar = scaled(await fileImage(files[0]), 160).toDataURL();
    redraw();
  });
  const rivals = fileButton(
    tr('+ Capas de outros canais', '+ Other channels'),
    async (files) => {
      for (const file of files) {
        const ref = {
          photo: scaled(await fileImage(file), 800).toDataURL('image/jpeg', 0.9),
          name: file.name.replace(/\.[^.]+$/, ''),
          channel: tr('Outro canal', 'Other channel'),
          duration: '',
        };
        refs.push(ref);
        const controls = flex(
          ...['name', 'channel', 'duration'].map((key, i) =>
            field(
              [tr('Título', 'Title'), tr('Canal', 'Channel'), tr('Duração', 'Duration')][i],
              input(ref[key], (v) => {
                ref[key] = v;
                redraw();
              }),
            ),
          ),
        );
        layout.before(controls);
      }
      redraw();
    },
    true,
  );
  const entry = (key, pt, en) =>
    field(
      tr(pt, en),
      input(projectMeta[key], (v) => {
        projectMeta[key] = v;
        redraw();
      }),
    );
  const data = flex(
    entry('title', 'Título do vídeo', 'Video title'),
    entry('channel', 'Canal', 'Channel'),
    entry('duration', 'Duração', 'Duration'),
    channel,
  );
  data.firstChild.style.flex = '3';
  body.append(data, variantTitles(redraw), flex(mode, theme, rivals), layout);
  redraw();
}
function luminance(d, i) {
  const normalized = (v) => (v <= 10 ? v / 3294.6 : Math.pow((v / 255 + 0.055) / 1.055, 2.4));
  return normalized(d[i]) * 0.2126 + normalized(d[i + 1]) * 0.7152 + normalized(d[i + 2]) * 0.0722;
}
function diagnostics(id) {
  const s = state[id],
    w = 480,
    h = 270,
    background = mkCanvas(w, h),
    text = mkCanvas(w, h),
    selection = mkCanvas(w, h);
  const issues = [];
  const add = (label, value, warning) => issues.push({ label, value, warning });
  const base = background._x;
  base.scale(0.25, 0.25);
  base.drawImage(getBg(s), 0, 0);
  for (const item of s.layers) if (!item.hidden && item.shape !== 'type') drawLayer(base, item, s);
  const tx = text._x;
  tx.scale(0.25, 0.25);
  const main = drawText(tx, s, { shadow: false });
  const extras = s.layers.filter((l) => !l.hidden && l.shape === 'type');
  for (const item of extras) drawLayer(tx, item, s);
  const mask = s.fOn && !!s.img;
  if (mask) selection._x.drawImage(getMask(s), 0, 0, w, h);
  const pixels = (ctx) => ctx.getImageData(0, 0, w, h).data;
  const m = pixels(selection._x),
    t = pixels(tx),
    b = pixels(base);
  let occupied = 0,
    letters = 0,
    overlap = 0,
    poor = 0;
  for (let i = 0; i < t.length; i += 4) {
    if (m[i + 3] > 127) occupied++;
    if (t[i + 3] < 200) continue;
    letters++;
    if (m[i + 3] > 127) overlap++;
    const a = luminance(t, i),
      z = luminance(b, i);
    if ((Math.max(a, z) + 0.05) / (Math.min(a, z) + 0.05) < 3) poor++;
  }
  const pct = (f) => Math.round(f * 100) + '%';
  if (!s.img && !s.pro.backdrop)
    add(tr('Foto base', 'Photo'), tr('Escolha uma foto.', 'Choose a photo.'), true);
  if (s.layers.some((l) => l.shape === 'frame' && !l.src && !l.hidden))
    add(tr('Fotos', 'Photos'), tr('Preencha os espaços vazios.', 'Fill photo slots.'), true);
  if (letters) {
    const ratio = poor / letters;
    add(
      tr('Contraste', 'Contrast'),
      pct(ratio) +
        tr(' dos pixels de texto abaixo de 3:1.', ' of text pixels below 3:1.') +
        (ratio > 0.35 ? tr(' Reforce o contraste.', ' Increase contrast.') : ''),
      ratio > 0.35,
    );
  }
  const heights = [
    ...(main.lines || []).map((l) => l.cap),
    ...extras.map((l) => l.h / Math.max(1, l.value.split('\n').length)),
  ];
  if (heights.length) {
    const size = Math.round(Math.min(...heights) / 16);
    add(
      tr('Leitura a 120 px', 'At 120 px'),
      size +
        tr(' px de altura mínima estimada.', ' px estimated minimum height.') +
        (size < 8 ? tr(' Amplie o texto.', ' Enlarge text.') : ''),
      size < 8,
    );
  }
  if (mask) {
    const area = occupied / (w * h);
    add(
      tr('Área selecionada', 'Selection area'),
      pct(area) + (area < 0.25 ? tr(' · Experimente aproximar.', ' · Try zooming in.') : ''),
      area < 0.25,
    );
    if (letters)
      add(
        tr('Sobreposição', 'Overlap'),
        pct(overlap / letters) + tr(' do texto cruza a seleção.', ' of text crosses the selection.'),
        overlap / letters > 0.12,
      );
  } else
    add(
      tr('Ocupação e sobreposição', 'Occupancy and overlap'),
      tr('Selecione o relógio em Revelar para medir.', 'Select the watch in Develop to measure.'),
      false,
    );
  if (s.img) {
    const sharp = sharpness(base, w, h, mask ? m : null);
    add(
      tr('Nitidez estimada', 'Estimated sharpness'),
      sharp +
        (mask ? tr(' na seleção.', ' within selection.') : tr(' na foto.', ' in photo.')) +
        (sharp < 7 ? tr(' Confira o foco.', ' Check focus.') : ''),
      sharp < 7,
    );
  }
  const words = [...(main.lines || []).map((l) => l.t), ...extras.map((l) => fill(l.value))]
    .join(' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  add(
    tr('Texto', 'Text'),
    words.length +
      tr(' palavras', ' words') +
      (words.length > 6 ? tr(' · Tente encurtar.', ' · Try shortening.') : ''),
    words.length > 6,
  );
  const count = s.layers.filter((l) => !l.hidden).length + (main.box ? 1 : 0);
  add(
    tr('Hierarquia', 'Hierarchy'),
    count +
      tr(' blocos visíveis', ' visible elements') +
      (count > 5 ? tr(' · Simplifique a composição.', ' · Simplify layout.') : ''),
    count > 5,
  );
  if (textZoneHits(s).length || layerWarnings(id).some((w) => s.layers[w.i].shape !== 'frame'))
    add(
      tr('Margens', 'Margins'),
      tr('Verifique a duração e os capítulos.', 'Check duration and chapters.'),
      true,
    );
  return issues;
}
function diagnose() {
  const { body } = dialog(tr('Diagnóstico das capas', 'Thumbnail checks'));
  body.append(
    hint(
      'Estimativas locais para revisão visual. A nitidez mede variação de bordas e pode incluir ruído. O contraste compara o texto, incluindo contornos, com a foto.',
      'Local estimates for visual review. Edge detail includes noise. Contrast compares text and outlines against the photo.',
    ),
  );
  const list = el('div', 'report');
  body.append(list);
  for (const id of SLOTS) {
    const col = el('section');
    col.append(el('h3', '', tr('Capa ', 'Cover ') + id), cleanCanvas(id, 480));
    for (const row of diagnostics(id)) {
      const item = el('div', row.warning ? 'flag' : 'pass');
      item.append(el('strong', '', row.label), el('p', '', row.value));
      col.append(item);
    }
    list.append(col);
  }
}

async function exportZip() {
  const missing = SLOTS.filter(
    (id) =>
      (!state[id].img && !state[id].pro.backdrop) ||
      state[id].layers.some((l) => !l.hidden && l.shape === 'frame' && !l.src),
  );
  if (
    missing.length &&
    !confirm(
      tr('Fotos pendentes em ', 'Missing photos in ') +
        missing.join(', ') +
        tr('. Baixar mesmo assim?', '. Download anyway?'),
    )
  )
    return;
  await document.fonts.ready;
  const files = {},
    name = slug(projectMeta.name || $('vModelo').value || projectMeta.title, 'dott');
  for (const id of SLOTS) {
    const { b, ok } = await blobOf(id);
    if (!ok) throw new Error(tr('JPG acima do limite.', 'JPG exceeds limit.'));
    files[name + '-' + id + '.jpg'] = new Uint8Array(await b.arrayBuffer());
  }
  download(new Blob([fflate.zipSync(files, { level: 0 })], { type: 'application/zip' }), name + '-ABC.zip');
  setStatus(tr('ZIP com as três capas pronto.', 'ZIP with all three covers ready.'));
}
const archiveKey = 'dott.versions.v4';
let writing = Promise.resolve();
function changeArchive(fn) {
  writing = writing
    .catch(() => {})
    .then(async () => {
      const db = await idbOpen();
      try {
        await new Promise((resolve, reject) => {
          const tx = db.transaction('kv', 'readwrite'),
            kv = tx.objectStore('kv');
          tx.oncomplete = resolve;
          tx.onabort = () => reject(tx.error);
          const index = kv.get(archiveKey);
          index.onsuccess = () => kv.put(fn(index.result || [], kv), archiveKey);
        });
      } finally {
        db.close();
      }
    });
  return writing;
}
async function saveVersion(json) {
  const snapshot = JSON.parse(json);
  const item = {
    id: 'version-' + uid(),
    gallery: AssetLibrary.sessionKeys(),
    date: Date.now(),
    name:
      snapshot.studio?.name ||
      snapshot.studio?.title ||
      snapshot.video.modelo ||
      state[studioActive].lines.join(' ').trim() ||
      'Dott',
    thumbs: SLOTS.map((id) => cleanCanvas(id, 240).toDataURL('image/jpeg', 0.82)),
  };
  await changeArchive((list, kv) => {
    kv.put(json, item.id);
    return [item, ...list];
  });
}
async function projectsDialog() {
  const { body, d } = dialog(tr('Projetos recentes e versões', 'Recent projects and versions'));
  body.append(projectTools(d));
  const list = el('div', 'versions');
  const refresh = async () => {
    await writing.catch(() => {});
    list.replaceChildren();
    const items = (await idbGet(archiveKey)) || [];
    if (!items.length)
      list.append(
        hint(
          'Salve uma versão para voltar a ela neste navegador.',
          'Save a version to reopen here in this browser.',
        ),
      );
    for (const item of items) {
      const card = el('section'),
        thumbs = flex();
      for (const url of item.thumbs) {
        const image = el('img');
        image.src = url;
        image.alt = '';
        thumbs.append(image);
      }
      card.append(
        thumbs,
        el('strong', '', item.name),
        el('p', 'note', new Date(item.date).toLocaleString()),
        flex(
          button(tr('Restaurar', 'Restore'), async () => {
            const json = await idbGet(item.id);
            if (!json) return;
            const before = JSON.stringify(await buildProject());
            if (hasContent(JSON.parse(before))) await saveVersion(before);
            await applyProject(JSON.parse(json));
            await AssetLibrary.restoreSession(item.gallery);
            scheduleAutosave();
            d.close();
          }),
          button('JSON', async () =>
            download(
              new Blob([await idbGet(item.id)], { type: 'application/json' }),
              slug(item.name, 'dott') + '.json',
            ),
          ),
          button(tr('Excluir', 'Delete'), async () => {
            if (!confirm(tr('Excluir esta versão?', 'Delete this version?'))) return;
            await changeArchive((items, kv) => {
              kv.delete(item.id);
              return items.filter((q) => q.id !== item.id);
            });
            refresh();
          }),
        ),
      );
      list.append(card);
    }
  };
  body.append(
    flex(
      button(
        tr('Salvar versão agora', 'Save version now'),
        async () => {
          await saveVersion(JSON.stringify(await buildProject()));
          await refresh();
        },
        'primary',
      ),
      hint(
        'O histórico fica neste navegador. Use o ZIP de projeto para levar as fotos e a edição completa.',
        'History is local to this browser. Project ZIP includes the images and the full edit.',
      ),
    ),
    list,
  );
  await refresh();
}
setupTools();

function syncEmpty(id, s) {
  const panel = $('empty' + id);
  if (!panel) return;
  const blank =
    !s.pro.backdrop &&
    !s.img &&
    !s.layers.length &&
    !s.textSel &&
    s.lines.slice(1).every((t) => !t) &&
    ['SEU TEXTO', 'YOUR TEXT', ''].includes(s.lines[0]);
  panel.hidden = !blank;
  const thumb = $('thumb' + id);
  if (thumb) thumb.classList.toggle('placeholder', blank);
}
function setupEmpty(cv, id) {
  const empty = el('div', 'pro empty-photo');
  empty.id = 'empty' + id;
  const dial = mkCanvas(920, 920);
  const x = dial._x;
  x.translate(460, 460);
  for (let i = 0; i < 120; i++) {
    x.rotate(Math.PI / 60);
    x.lineWidth = i % 10 ? 2 : 7;
    x.strokeStyle = i % 10 ? '#81b09b' : '#b7f1d0';
    x.beginPath();
    x.moveTo(0, -421);
    x.lineTo(0, i % 10 ? -403 : -360);
    x.stroke();
  }
  x.lineWidth = 2;
  for (const r of [444, 434, 330, 38]) {
    x.beginPath();
    x.arc(0, 0, r, 0, Math.PI * 2);
    x.stroke();
  }
  x.lineCap = 'round';
  x.lineWidth = 22;
  x.beginPath();
  x.moveTo(-200, -122);
  x.lineTo(0, 0);
  x.lineTo(283, -167);
  x.stroke();
  x.lineWidth = 5;
  x.beginPath();
  x.moveTo(-60, 82);
  x.lineTo(216, -290);
  x.stroke();
  const copy = el('div', 'empty-copy');
  function labels() {
    copy.replaceChildren(
      el('strong', '', tr('Arraste suas fotos aqui', 'Drop your photos here')),
      el('span', '', tr('JPG, PNG ou WebP · Cole com Ctrl + V', 'JPG, PNG or WebP · Paste with Ctrl + V')),
      button(tr('Escolher fotos', 'Choose photos'), () => $('file' + id).click(), 'primary'),
    );
  }
  labels();
  document.addEventListener('language-updated', labels);
  empty.append(dial, copy);
  cv.parentElement.append(empty);
  empty.ondragover = (e) => {
    e.preventDefault();
    empty.classList.add('dragging');
  };
  empty.ondragleave = () => empty.classList.remove('dragging');
  empty.ondrop = (e) => {
    e.preventDefault();
    empty.classList.remove('dragging');
    const f = gallery.find((item) => item.id === e.dataTransfer.getData('text/dott-frame'));
    if (f) useFrame(f, id);
    else importPhotos(id, e.dataTransfer.files);
  };
  syncEmpty(id, state[id]);
}

async function exportCutout(s, toLibrary = false) {
  await prepareArtwork(s);
  const photo = s.img;
  const canvas = mkCanvas(photo.width, photo.height);
  const x = canvas._x;
  x.drawImage(photo, 0, 0);
  x.globalCompositeOperation = 'destination-in';
  if (s.pro.mask) x.drawImage(cachedImage(s.pro.mask), 0, 0, photo.width, photo.height);
  else {
    const mask = mkCanvas(photo.width, photo.height);
    const r = photoRect(s);
    mask._x.drawImage(getMask(s), -r.dx / r.sc, -r.dy / r.sc, W / r.sc, H / r.sc);
    x.drawImage(mask, 0, 0);
  }
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error(tr('Falha ao gerar o PNG.', 'PNG generation failed.'));
  const filename = slug($('vModelo').value, 'dott') + '-recorte.png';
  if (!toLibrary) return download(blob, filename);
  const source = gallery.find((item) => item.file === photo._file);
  await AssetLibrary.importItems([
    {
      file: new File([blob], filename, { type: 'image/png' }),
      category: source?.category || 'watch',
      brand: source?.brand || projectMeta.brand,
      model: source?.model || projectMeta.model,
      reference: source?.reference || projectMeta.reference,
      tags: source?.tags || [],
      variant: 'cutout',
    },
  ]);
  setStatus(tr('Recorte salvo na biblioteca.', 'Cutout saved in library.'));
}
