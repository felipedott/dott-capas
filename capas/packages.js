'use strict';

// Both ZIP workflows use the same path checks, limits and checksum verification.
// Decode one file at a time and never expand video entries.
async function contentHash(bytes) {
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('');
}
const zipCRC = (() => {
  const table = Uint32Array.from({ length: 256 }, (_, value) => {
    for (let k = 0; k < 8; k++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    return value;
  });
  return (data) => {
    let value = 0xffffffff;
    for (let i = 0; i < data.length; i++) value = table[(value ^ data[i]) & 255] ^ (value >>> 8);
    return (value ^ 0xffffffff) >>> 0;
  };
})();
function packagePath(path) {
  if (typeof path !== 'string') throw new Error(tr('Caminho inválido.', 'Invalid path.'));
  const name = path
    .normalize('NFC')
    .replace(/\\/g, '/')
    .replace(/^(\.\/)+/, '');
  if (!name || /[:\u0000-\u001f]/.test(name) || name.split('/').some((c) => !c || c === '.' || c === '..')) {
    throw new Error(tr('Caminho inválido no ZIP.', 'Invalid path in ZIP.'));
  }
  return name;
}
async function readStudioZip(file) {
  const MB = 1024 * 1024;
  const damaged = () => new Error(tr('Arquivo ZIP inválido ou corrompido.', 'Invalid or damaged ZIP file.'));
  if (file.size > 512 * MB) throw new Error(tr('O ZIP excede 512 MiB.', 'ZIP exceeds 512 MiB.'));
  const zip = new Uint8Array(await file.arrayBuffer());
  const view = new DataView(zip.buffer);
  const u16 = (i) => view.getUint16(i, true),
    u32 = (i) => view.getUint32(i, true);
  let end = zip.length - 22;
  for (; end >= Math.max(0, zip.length - 65557); end--) {
    if (u32(end) === 0x06054b50 && end + 22 + u16(end + 20) === zip.length) break;
  }
  if (end < Math.max(0, zip.length - 65557) || u16(end + 4) || u16(end + 6)) throw damaged();
  const count = u16(end + 10),
    start = u32(end + 16);
  if (count > 2048 || start + u32(end + 12) > end)
    throw new Error(
      tr('Use um ZIP comum, com até 2048 entradas.', 'Use a standard ZIP with up to 2048 entries.'),
    );
  const decoder = new TextDecoder('utf-8', { fatal: true });
  const files = new Map(),
    names = new Set();
  let offset = start,
    total = 0,
    batch = 0;
  for (let n = 0; n < count; n++) {
    if (offset + 46 > end || u32(offset) !== 0x02014b50) throw damaged();
    const flags = u16(offset + 8),
      method = u16(offset + 10),
      checksum = u32(offset + 16);
    const size = u32(offset + 24),
      compressed = u32(offset + 20),
      pos = u32(offset + 42);
    const length = u16(offset + 28);
    const name = decoder.decode(zip.subarray(offset + 46, offset + 46 + length));
    offset += 46 + length + u16(offset + 30) + u16(offset + 32);
    if (name.endsWith('/') || /(^|\/)(__MACOSX\/|\._)/.test(name)) continue;
    const path = packagePath(name);
    if (!/\.(json|png|jpe?g|webp)$/i.test(path)) continue;
    const key = path.toLowerCase();
    if (names.has(key)) throw new Error(tr('Caminho repetido: ', 'Duplicate path: ') + path);
    names.add(key);
    if (flags & 1 || ![0, 8].includes(method))
      throw new Error(
        tr('Use ZIP sem senha, com Store ou Deflate.', 'Use an unencrypted Store or Deflate ZIP.'),
      );
    total += size;
    if (size > 64 * MB || total > 768 * MB || (/(^|\/)manifest\.json$/i.test(path) && size > MB)) {
      throw new Error(tr('Limite de tamanho excedido em ', 'Size limit exceeded for ') + path);
    }
    if (pos + 30 > start || u32(pos) !== 0x04034b50) throw damaged();
    const from = pos + 30 + u16(pos + 26) + u16(pos + 28);
    if (from + compressed > start) throw damaged();
    const raw = zip.subarray(from, from + compressed);
    const bytes = method === 0 ? raw : fflate.inflateSync(raw, { out: new Uint8Array(size + 1) });
    if (bytes.length !== size || zipCRC(bytes) !== checksum) throw damaged();
    files.set(path, bytes);
    batch += size;
    if (batch > 12 * MB) {
      batch = 0;
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  }
  return files;
}
const assetFolders = ['watch', 'face', 'backgrounds', 'references', 'logos', 'graphics', 'textures'];
function relativeEntries(files) {
  const keys = [...files.keys()];
  if (keys.length === 0) return files;
  const root = keys[0].split('/')[0];
  if (assetFolders.includes(root.toLowerCase()) || keys.some((k) => !k.startsWith(root + '/'))) return files;
  return new Map([...files].map(([k, v]) => [k.slice(root.length + 1), v]));
}
function packString(value, fieldName) {
  if (value == null) return '';
  if (typeof value !== 'string')
    throw new Error(tr('Campo de texto inválido: ', 'Invalid text field: ') + fieldName);
  return value.trim();
}
function readManifest(data) {
  if (!data) return {};
  let m;
  try {
    m = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(data));
  } catch {
    throw new Error(tr('Revise a sintaxe do manifest.json.', 'Check the syntax of manifest.json.'));
  }
  const object = (value) => value && typeof value === 'object' && !Array.isArray(value);
  if (
    !object(m) ||
    [m.watch, m.assets, m.variants, ...SLOTS.map((id) => m.variants?.[id])].some(
      (v) => v != null && !object(v),
    )
  )
    throw new Error(tr('Estrutura inválida em manifest.json.', 'Invalid manifest.json structure.'));
  if (m.version != null && m.version !== 1)
    throw new Error(tr('Versão do manifesto incompatível.', 'Unsupported manifest version.'));
  return m;
}
function parsePack(files) {
  const lookup = new Map([...files].map(([key, bytes]) => [key.toLowerCase(), bytes]));
  const manifest = readManifest(lookup.get('manifest.json'));
  const watch = manifest.watch || {};
  const project = {
    name: packString(manifest.projectName ?? manifest.name, 'projectName'),
    brand: packString(watch.brand ?? manifest.brand, 'watch.brand'),
    model: packString(watch.model ?? manifest.model, 'watch.model'),
    reference: packString(watch.reference ?? manifest.reference, 'watch.reference'),
    notes: packString(manifest.notes, 'notes'),
  };
  const assetMeta = new Map();
  for (const [path, raw] of Object.entries(manifest.assets || {})) {
    const key = packagePath(path).toLowerCase();
    if (
      !raw ||
      typeof raw !== 'object' ||
      Array.isArray(raw) ||
      assetMeta.has(key) ||
      (raw.variant !== undefined && !['original', 'cutout'].includes(raw.variant)) ||
      (raw.tags !== undefined &&
        (!Array.isArray(raw.tags) || raw.tags.some((tag) => typeof tag !== 'string')))
    ) {
      throw new Error(tr('Dados de imagem inválidos: ', 'Invalid image details: ') + path);
    }
    const meta = { tags: raw.tags || [], variant: raw.variant || 'original' };
    for (const k of ['brand', 'model', 'reference'])
      if (raw[k] != null) meta[k] = packString(raw[k], 'assets.' + k);
    assetMeta.set(key, meta);
  }
  const items = [],
    byPath = new Map();
  for (const [path, bytes] of files) {
    const category = path.split('/')[0].toLowerCase();
    if (!assetFolders.includes(category) || !/\.(png|jpe?g|webp)$/i.test(path)) continue;
    const ext = path.split('.').pop().toLowerCase();
    const file = new File([bytes], path.split('/').pop(), {
      type: 'image/' + (ext === 'jpg' ? 'jpeg' : ext),
    });
    const item = { file, category, path };
    if (category === 'watch')
      Object.assign(item, { brand: project.brand, model: project.model, reference: project.reference });
    Object.assign(item, assetMeta.get(path.toLowerCase()));
    items.push(item);
    byPath.set(path.toLowerCase(), item);
  }
  if (!items.length)
    throw new Error(
      tr(
        'Inclua imagens em watch/, face/, backgrounds/ ou references/.',
        'Include images in watch/, face/, backgrounds/ or references/.',
      ),
    );
  const watches = items
    .filter((item) => item.category === 'watch')
    .sort((a, b) => a.path.localeCompare(b.path, 'en', { numeric: true }));
  const warnings = [],
    variants = [];
  for (const path of assetMeta.keys())
    if (!byPath.has(path)) warnings.push(tr('Arquivo ausente: ', 'Missing asset: ') + path);
  const hasManifest = lookup.has('manifest.json');
  for (const [i, id] of SLOTS.entries()) {
    const v = manifest.variants?.[id] || {};
    const title = packString(v.title, 'title'),
      notes = packString(v.notes, 'notes');
    const lines = Array.isArray(v.text)
      ? v.text.map((t) => packString(t, 'text'))
      : packString(v.text, 'text').split(/\r?\n/);
    if (lines.length > 3 || lines.some((l) => /[\r\n]/.test(l)))
      throw new Error(tr('Use até três linhas na capa ', 'Use up to three lines in cover ') + id);
    const list = v.images ?? [];
    if (!Array.isArray(list))
      throw new Error(tr('images deve ser uma lista em ', 'images must be an array in ') + id);
    const choices = [...new Set([v.image, ...list].filter((x) => x != null && x !== '').map(packagePath))];
    const recommended = choices
      .map((path) => {
        const item = byPath.get(path.toLowerCase());
        if (!item) warnings.push(id + ' · ' + tr('Imagem ausente: ', 'Missing image: ') + path);
        return item;
      })
      .filter(Boolean);
    const image = hasManifest ? recommended[0] : watches[i];
    const background = v.background ? byPath.get(packagePath(v.background).toLowerCase()) : null;
    if (v.background && !background)
      warnings.push(id + ' · ' + tr('Fundo ausente: ', 'Missing backdrop: ') + v.background);
    project['title' + id] = title;
    project['notes' + id] = notes;
    project['recommendations' + id] = choices.join('\n');
    variants.push({ id, title, lines, image, background, notes, choices });
  }
  return { items, project, variants, warnings, hasManifest };
}

async function backdropData(file) {
  const src = await readDataURL(file);
  if (!validImage(src)) throw new Error(tr('Fundo inválido.', 'Invalid backdrop.'));
  cachedImage(src);
  await loadedImages.get(src).decode();
  return { src, name: file.name };
}
function hasTransparency(photo) {
  const preview = scaled(photo, 192),
    data = preview._x.getImageData(0, 0, preview.width, preview.height).data;
  for (let i = 3; i < data.length; i += 4) if (data[i] < 240) return true;
  return false;
}
async function foregroundForBackdrop(photo) {
  if (!photo || hasTransparency(photo)) return null;
  const result = await segmentWatch(photo);
  const mask = result.toDataURL('image/png');
  cachedImage(mask);
  await loadedImages.get(mask).decode();
  return mask;
}
async function setBackdrop(id, file) {
  const s = state[id],
    photo = s.img;
  if (s.pro.photoLocked) throw new Error(tr('Destrave a foto em Camadas.', 'Unlock the photo in Layers.'));
  const ticket = (latestPhoto[id] = uid());
  const bg = await backdropData(file);
  let mask;
  if (photo && !s.fOn && !s.pro.photoHidden) {
    setStatus(tr('Separando a foto do fundo neste dispositivo…', 'Isolating the subject on this device…'));
    mask = await foregroundForBackdrop(photo);
  }
  if (ticket !== latestPhoto[id] || s !== state[id] || photo !== s.img) return;
  checkpoint(id);
  s.pro.backdrop = bg;
  if (mask) {
    s.pro.mask = mask;
    s.fOn = true;
    s.fdim = 0;
  }
  commit(id);
  setStatus(
    tr(
      'Fundo aplicado. Use Revelar para refinar o recorte.',
      'Backdrop applied. Refine the cutout in Develop.',
    ),
  );
}
function variantTitles(onChange) {
  return flex(
    ...SLOTS.map((id) =>
      field(
        tr('Título ', 'Title ') + id,
        input(projectMeta['title' + id], (v) => {
          projectMeta['title' + id] = v;
          onChange();
        }),
      ),
    ),
  );
}
function projectTools(parent) {
  const panel = el('section', 'pack-tools');
  const fields = el('details', 'brief');
  const summary = el(
    'summary',
    '',
    tr('Dados, títulos e notas de composição', 'Details, titles and layout notes'),
  );
  const entry = (key, pt, en) => {
    const control = input(projectMeta[key], (v) => {
      projectMeta[key] = v;
      scheduleAutosave();
    });
    return field(tr(pt, en), control);
  };
  const notes = (key, pt, en) => {
    const c = el('textarea');
    c.rows = 2;
    c.value = projectMeta[key];
    c.oninput = () => {
      projectMeta[key] = c.value;
      scheduleAutosave();
    };
    return field(tr(pt, en), c);
  };
  const columns = el('div', 'brief-grid');
  for (const id of SLOTS) {
    const box = el('section');
    box.append(
      entry('title' + id, 'Título ' + id, 'Title ' + id),
      notes('notes' + id, 'Composição ' + id, 'Layout ' + id),
    );
    const paths = projectMeta['recommendations' + id];
    if (paths)
      box.append(
        el('p', 'note', tr('Imagens sugeridas', 'Suggested images')),
        el('pre', 'pack-paths', paths),
      );
    columns.append(box);
  }
  fields.append(
    summary,
    flex(
      entry('brand', 'Marca', 'Brand'),
      entry('model', 'Modelo', 'Model'),
      entry('reference', 'Referência', 'Reference'),
    ),
    notes('notes', 'Notas gerais', 'General notes'),
    columns,
  );
  fields.open = !!(
    projectMeta.notes || SLOTS.some((id) => projectMeta['notes' + id] || projectMeta['title' + id])
  );
  const controls = flex(
    entry('name', 'Nome do projeto', 'Project name'),
    button(
      tr('Salvar projeto ZIP', 'Save project ZIP'),
      async () => {
        parent.close();
        await exportPortable();
      },
      'primary',
    ),
    button(tr('Abrir ZIP', 'Open ZIP'), () => {
      parent.close();
      openPackDialog();
    }),
    button(tr('Salvar JSON', 'Save JSON'), () => {
      parent.close();
      saveProject();
    }),
  );
  panel.append(controls, fields);
  return panel;
}
async function seedPack(pack) {
  const staged = [];
  for (const v of pack.variants) {
    const s = state[v.id];
    const entry = { ...v };
    if (v.image && !s.pro.photoLocked) entry.photo = await fileImage(v.image.file);
    if (v.background && !s.pro.photoLocked) {
      entry.bg = await backdropData(v.background.file);
      if (!entry.photo && !s.fOn) entry.mask = await foregroundForBackdrop(s.img);
    }
    if (entry.photo && (entry.bg || s.pro.backdrop)) entry.mask = await foregroundForBackdrop(entry.photo);
    staged.push(entry);
  }
  return staged;
}
function applySeed(pack, staged, frames) {
  for (const [k, v] of Object.entries(pack.project)) if (v) projectMeta[k] = v;
  const label = [pack.project.brand, pack.project.model].filter(Boolean).join(' ');
  if (label) $('vModelo').value = label;
  for (const v of staged) {
    const s = state[v.id];
    checkpoint(v.id);
    latestPhoto[v.id] = uid();
    if (v.photo) {
      v.photo._file = frames[pack.items.indexOf(v.image)].file;
      registerImg(v.photo);
      installPhoto(v.id, v.photo);
      if (s.pro.backdrop || v.bg) s.fOn = !!v.mask;
    }
    if (v.bg) s.pro.backdrop = v.bg;
    if (v.mask) {
      s.pro.mask = v.mask;
      s.fOn = true;
      s.fdim = 0;
    }
    if (v.lines.some(Boolean) && !s.pro.mainLocked) {
      s.lines = [...v.lines, '', '', ''].slice(0, 3);
      s.pro.mainHidden = false;
      s.cid = CUSTOM;
    }
    commit(v.id, false);
  }
}
function packPreview(host, pack) {
  const urls = [];
  const summary = el('section', 'pack-summary');
  const counts = new Map();
  for (const { category } of pack.items) counts.set(category, (counts.get(category) || 0) + 1);
  summary.append(
    el('h3', '', pack.project.name || tr('Pacote de thumbnails', 'Thumbnail pack')),
    el('p', 'note', [...counts].map(([k, n]) => k + '/ · ' + n).join('     ')),
  );
  if (pack.project.notes) summary.append(el('p', '', pack.project.notes));
  const grid = el('div', 'brief-grid');
  for (const v of pack.variants) {
    const card = el('section');
    card.append(el('strong', '', tr('Capa ', 'Cover ') + v.id));
    if (v.image) {
      const img = el('img');
      img.alt = v.image.path;
      img.src = URL.createObjectURL(v.image.file);
      urls.push(img.src);
      card.append(img);
    }
    if (v.title) card.append(el('strong', '', v.title));
    if (v.lines.some(Boolean)) card.append(el('p', 'pack-lines', v.lines.join(' / ')));
    if (v.notes) card.append(el('p', 'note', v.notes));
    if (v.background) card.append(el('small', '', v.background.path));
    if (
      (state[v.id].pro.photoLocked && (v.image || v.background)) ||
      (state[v.id].pro.mainLocked && v.lines.some(Boolean))
    ) {
      card.append(
        el('span', 'pack-warning', tr('Campos travados serão preservados.', 'Locked fields will be kept.')),
      );
    }
    grid.append(card);
  }
  if (!pack.hasManifest)
    summary.append(
      hint(
        'Sem manifesto. Para preencher A/B/C, serão usadas até três imagens de watch/ em ordem de nome.',
        'No manifest. Prefill uses up to three watch/ images sorted by name.',
      ),
    );
  for (const warning of pack.warnings) summary.append(el('p', 'pack-warning', warning));
  summary.append(grid);
  host.append(summary);
  return () => urls.forEach((url) => URL.revokeObjectURL(url));
}
function openPackDialog(initialFile) {
  const { d, body } = dialog(tr('Importar ZIP', 'Import ZIP'));
  const chooser = el('input');
  chooser.type = 'file';
  chooser.accept = '.zip,application/zip';
  chooser.id = 'pack-file';
  const preview = el('div', 'pack-preview');
  const status = el('p', 'note');
  status.setAttribute('role', 'status');
  const submit = button(tr('Importar', 'Import'), apply, 'primary');
  submit.id = 'pack-apply';
  submit.disabled = true;
  const mode = pick(
    [
      ['assets', tr('Apenas importar imagens', 'Import assets only')],
      ['seed', tr('Importar e preencher A/B/C', 'Import and prefill A/B/C')],
    ],
    'assets',
    describe,
  );
  mode.id = 'pack-mode';
  const action = flex(mode, submit);
  const usage = el('p', 'note');
  let pack = null,
    portable = null,
    files = null,
    clearPreview = () => {},
    busy = false;
  function describe() {
    usage.textContent = portable
      ? tr(
          'A edição aberta será substituída pelo projeto do ZIP.',
          'The ZIP project will replace the open edit.',
        )
      : mode.value === 'seed'
        ? tr(
            'Aplica os dados disponíveis e a primeira imagem sugerida de cada capa. A edição atual vai para o histórico.',
            'Apply the supplied fields and first suggested image per cover. The current edit will be saved in history.',
          )
        : tr(
            'Guarda as imagens na galeria e na biblioteca deste navegador.',
            'Store images in the gallery and this browser’s library.',
          );
  }
  function lock(value) {
    busy = value;
    chooser.disabled = mode.disabled = d.querySelector('header button').disabled = value;
    submit.disabled = value || !(pack || portable);
  }
  d.oncancel = (e) => {
    if (busy) e.preventDefault();
  };
  d.addEventListener('close', () => clearPreview(), { once: true });
  async function inspect(file) {
    if (!file) return;
    clearPreview();
    preview.replaceChildren();
    pack = portable = files = null;
    lock(true);
    status.textContent = tr('Lendo arquivo local…', 'Reading local file…');
    try {
      files = relativeEntries(await readStudioZip(file));
      portable = files.has('project.json') ? file : null;
      if (portable) {
        preview.append(
          el('strong', '', file.name),
          hint(
            'Projeto portátil · inclui imagens e edição.',
            'Portable project · includes images and edits.',
          ),
        );
      } else {
        pack = parsePack(files);
        files = null;
        clearPreview = packPreview(preview, pack);
      }
      status.textContent = '';
    } catch (error) {
      pack = portable = null;
      status.textContent = error.message;
    } finally {
      mode.hidden = !!portable;
      mode.value = 'assets';
      describe();
      submit.textContent = portable ? tr('Abrir projeto', 'Open project') : tr('Importar', 'Import');
      lock(false);
    }
  }
  async function apply() {
    if (busy) return;
    lock(true);
    const seed = mode.value === 'seed';
    try {
      status.textContent = tr('Conferindo imagens…', 'Checking images…');
      if (portable || seed) {
        const previous = await buildProject();
        if (hasContent(previous)) await saveVersion(JSON.stringify(previous));
      }
      if (portable) {
        if (await openPortable(portable, files)) d.close();
        return;
      }
      const staged = seed ? await seedPack(pack) : null;
      const frames = await AssetLibrary.importItems(pack.items);
      if (seed) applySeed(pack, staged, frames);
      d.close();
      showDock('gallery');
      setStatus(
        frames.length -
          frames.duplicates +
          tr(' imagens novas · ', ' new images · ') +
          frames.duplicates +
          tr(' reutilizadas.', ' reused.'),
      );
    } catch (error) {
      status.textContent = error.message;
    } finally {
      lock(false);
    }
  }
  chooser.onchange = () => inspect(chooser.files[0]);
  body.append(
    hint(
      'Abra um pacote de imagens ou um projeto .dott.zip.',
      'Choose an asset pack or a .dott.zip project.',
    ),
    chooser,
    preview,
    status,
    usage,
    action,
  );
  describe();
  if (initialFile instanceof File) {
    const transfer = new DataTransfer();
    transfer.items.add(initialFile);
    chooser.files = transfer.files;
    inspect(initialFile);
  }
}
