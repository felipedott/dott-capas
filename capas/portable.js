// A portable project keeps the editor's JSON model. Only media values become
// relative paths while in the ZIP, so existing readers and migrations still apply.
const PortableProject = (() => {
  const format = 'dottwatch-portable';
  const maxBytes = 512 * 1024 ** 2;
  const imageLimit = 64 * 1024 ** 2;
  const extensions = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
  let pending = false;

  function requireValue(value, pt, en) {
    if (!value) throw new Error(tr(pt, en));
  }

  function requireProject(value) {
    requireValue(
      value,
      'Projeto portátil inválido ou incompleto.',
      'Invalid or incomplete portable project.',
    );
  }

  function requireImage(value, path) {
    requireValue(value, 'Imagem ausente ou inválida — ' + path, 'Missing or invalid image — ' + path);
  }

  function checkSize(value) {
    requireValue(
      value,
      'O projeto excede o limite de 512 MiB, 2.048 arquivos ou 64 MiB por imagem.',
      'Project exceeds the limit of 512 MiB, 2,048 files or 64 MiB per image.',
    );
  }

  function imageType(bytes) {
    if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return 'image/jpeg';
    if (bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71) return 'image/png';
    if (
      String.fromCharCode(...bytes.subarray(0, 4)) === 'RIFF' &&
      String.fromCharCode(...bytes.subarray(8, 12)) === 'WEBP'
    )
      return 'image/webp';
    return '';
  }

  function canvasBlob(canvas) {
    return new Promise((resolve, reject) =>
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error(tr('Falha ao salvar a imagem.', 'Could not save the image.')));
      }, 'image/png'),
    );
  }

  // Never use the JSON writer's reduced JPEG when a File or original data URL exists.
  async function sourceBytes(source) {
    if (source instanceof HTMLImageElement) {
      if (source._file || source._dataO) return sourceBytes(source._file || source._dataO);
      const full = mkCanvas(source.naturalWidth, source.naturalHeight);
      full._x.drawImage(source, 0, 0);
      return sourceBytes(await canvasBlob(full));
    }
    if (source instanceof Blob) {
      checkSize(source.size <= imageLimit);
      return new Uint8Array(await source.arrayBuffer());
    }
    requireImage(validImage(source), 'data');
    const raw = atob(source.slice(source.indexOf(',') + 1));
    checkSize(raw.length <= imageLimit);
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    return bytes;
  }

  function capture() {
    const index = new Map();
    const frames = {};
    for (const id of SLOTS) {
      const s = state[id];
      if (s.img && !index.has(s.img)) index.set(s.img, index.size);
      // Keep input references, not the live canvases or the editor's render caches.
      const frame = { img: s.img, layers: clone(s.layers) };
      for (const key of SNAP_KEYS) frame[key] = structuredClone(s[key]);
      frames[id] = frame;
    }
    const project = projectData([...index.keys()], index);
    const selected = gallery.map(
      ({ file, category, categories, brand, model, reference, tags, variant, star }) => ({
        file,
        category,
        categories,
        brand,
        model,
        reference,
        tags,
        variant,
        star,
      }),
    );
    const settings = {
      active: studioActive,
      guides: showGuides,
      thirds: showThirds,
      origPhotos: $('origPhotos').checked,
    };
    return { frames, project, selected, settings };
  }

  // Only the known image fields are references. User-entered text that looks
  // like a path or a URL is always left as text.
  async function visitImages(project, map) {
    for (let i = 0; i < project.imagens.length; i++) project.imagens[i] = await map(project.imagens[i]);
    if (project.studio.avatar) project.studio.avatar = await map(project.studio.avatar);
    for (const id of SLOTS) {
      const slot = project.capas[id],
        pro = slot.pro;
      if (pro.mask) pro.mask = await map(pro.mask);
      if (pro.backdrop?.src) pro.backdrop.src = await map(pro.backdrop.src);
      for (const layer of slot.elementos) if (layer.src) layer.src = await map(layer.src);
    }
  }

  async function exportFile() {
    const { frames, project, selected, settings } = capture();
    const files = Object.create(null);
    const seen = new Map();
    let size = 24,
      count = 0;
    function addFile(path, bytes) {
      if (Object.hasOwn(files, path)) return;
      count++;
      size += bytes.length + 128 + 2 * path.length;
      checkSize(count <= 2048 && size <= maxBytes && bytes.length <= imageLimit);
      files[path] = bytes;
    }
    async function addImage(source) {
      const key = source._file || source._dataO || source;
      if (seen.has(key)) return seen.get(key);
      const bytes = await sourceBytes(source);
      const type = imageType(bytes);
      requireImage(type, source.name || 'asset');
      const path = 'assets/' + (await contentHash(bytes)) + '.' + extensions[type];
      addFile(path, bytes);
      seen.set(key, path);
      return path;
    }
    const items = [];
    for (const { file, ...meta } of selected) {
      requireImage(file instanceof Blob, 'gallery');
      items.push({ ...meta, path: await addImage(file), name: file.name, lastModified: file.lastModified });
    }
    await visitImages(project, addImage);
    // These are visual fallbacks. Opening a project always uses original assets
    // plus the non-destructive settings instead of flattening a rendered preview.
    for (const id of SLOTS) {
      const s = frames[id];
      await prepareArtwork(s);
      const bg = getBg(s);
      const cover = mkCanvas();
      cover._x.drawImage(bg, 0, 0);
      renderArtwork(cover._x, s);
      if (s.img || s.pro.backdrop?.src)
        addFile('renders/' + id + '-photo.png', await sourceBytes(await canvasBlob(bg)));
      addFile('renders/' + id + '-cover.png', await sourceBytes(await canvasBlob(cover)));
      delete frames[id];
    }
    const envelope = { format, version: 1, project, settings, gallery: items };
    addFile('project.json', fflate.strToU8(JSON.stringify(envelope, null, 2)));
    const zipped = fflate.zipSync(files, { level: 0 });
    checkSize(zipped.length <= maxBytes);
    const blob = new Blob([zipped], { type: 'application/zip' });
    const label = project.studio.name || project.video.modelo || project.studio.title;
    download(blob, slug(label, 'Dott').slice(0, 100) + '.dott.zip');
    setStatus(tr('Projeto portátil salvo.', 'Portable project saved.'));
    return blob;
  }

  function validateEnvelope(data) {
    requireProject(
      data?.format === format &&
        data.version === 1 &&
        Array.isArray(data.gallery) &&
        data.gallery.length <= 2048,
    );
    const project = data.project;
    const record = (value) => value && typeof value === 'object' && !Array.isArray(value);
    requireProject(
      project?.tipo === 'dottwatch-capas-projeto' &&
        project.versao === 4 &&
        Array.isArray(project.imagens) &&
        project.imagens.length <= SLOTS.length &&
        record(project.studio) &&
        record(project.video) &&
        record(project.capas) &&
        record(data.settings),
    );
    for (const id of SLOTS) {
      const c = project.capas[id];
      requireProject(
        c &&
          Array.isArray(c.elementos) &&
          c.elementos.length <= 60 &&
          Array.isArray(c.lines) &&
          c.lines.length === 3 &&
          c.lines.every((value) => typeof value === 'string') &&
          record(c.pro) &&
          Number.isInteger(c.img) &&
          c.img >= -1 &&
          c.img < project.imagens.length,
      );
      for (const layer of c.elementos) {
        requireProject(layer && Object.hasOwn(SHAPES, layer.shape));
        if (layer.shape === 'adesivo') requireImage(layer.src, 'sticker');
      }
    }
    for (const key of ['guides', 'thirds', 'origPhotos'])
      requireProject(typeof data.settings[key] === 'boolean');
    requireProject(SLOTS.includes(data.settings.active));
  }

  async function unpack(zip) {
    requireProject(zip.has('project.json'));
    let data;
    try {
      data = JSON.parse(fflate.strFromU8(zip.get('project.json')));
    } catch {
      requireProject(false);
    }
    validateEnvelope(data);
    const files = new Map(),
      urls = new Map();
    async function getFile(path) {
      requireProject(typeof path === 'string');
      if (files.has(path)) return files.get(path);
      const match = /^assets\/([a-f0-9]{64})\.(png|jpg|webp)$/.exec(path);
      const bytes = zip.get(path);
      requireImage(match && bytes?.length > 0, path);
      checkSize(bytes.length <= imageLimit);
      const type = imageType(bytes);
      requireImage(extensions[type] === match[2] && (await contentHash(bytes)) === match[1], path);
      const blob = new Blob([bytes], { type });
      // Decode ahead of the first editor mutation. The legacy reader tolerates
      // a missing photo for old JSON, but portable archives must be complete.
      const image = new Image();
      const url = URL.createObjectURL(blob);
      try {
        image.src = url;
        await image.decode();
      } catch {
        requireImage(false, path);
      } finally {
        URL.revokeObjectURL(url);
      }
      files.set(path, blob);
      return blob;
    }
    const photoHashes = data.project.imagens.map((path) =>
      typeof path === 'string' ? path.split('/').pop().split('.')[0] : '',
    );
    await visitImages(data.project, async (path) => {
      if (!urls.has(path)) urls.set(path, await readDataURL(await getFile(path)));
      return urls.get(path);
    });
    for (const id of SLOTS) {
      for (const layer of data.project.capas[id].elementos) requireProject(sanitizeLayer(layer));
    }
    const items = [];
    const paths = new Set();
    for (const item of data.gallery) {
      requireProject(
        item && typeof item.name === 'string' && typeof item.path === 'string' && !paths.has(item.path),
      );
      paths.add(item.path);
      const { path, name, lastModified, category, categories, brand, model, reference, tags, variant, star } =
        item;
      const blob = await getFile(path);
      const restored = new File([blob], name.split(/[\\/]/).pop(), { type: blob.type, lastModified });
      items.push({ file: restored, category, categories, brand, model, reference, tags, variant, star });
    }
    return { project: data.project, settings: data.settings, items, photoHashes };
  }

  function applySettings(settings) {
    showGuides = $('guides').checked = settings.guides;
    showThirds = $('thirds').checked = settings.thirds;
    $('origPhotos').checked = settings.origPhotos;
    renderAll();
    chooseSlot(settings.active);
  }

  async function openFile(file, files) {
    const { project, settings, items, photoHashes } = await unpack(files || (await readStudioZip(file)));
    const previous = {
      slots: { ...state },
      history: { ...hist },
      gallery: [...gallery],
      images: new Map(imgReg),
      settings: {
        active: studioActive,
        guides: showGuides,
        thirds: showThirds,
        origPhotos: $('origPhotos').checked,
      },
      fields: ['vModelo', 'vBr', 'vUs'].map((key) => [key, $(key).value]),
      meta: studioMetadata(),
      hold: asHold,
    };
    ++autosaveRevision;
    clearTimeout(asTimer);
    asHold = true;
    try {
      for (const id of SLOTS) {
        state[id] = blankCard();
        hist[id] = { cur: '', undo: [], redo: [] };
      }
      AssetLibrary.clearSession();
      await applyProject(project);
      for (const id of SLOTS) {
        const slot = state[id];
        requireImage(project.capas[id].img === -1 || slot.img, id);
        await prepareArtwork(slot);
      }
      applySettings(settings);
      if (items.length) {
        const restored = await AssetLibrary.importItems(items);
        const byPath = new Map(restored.map((item) => [item.hash, item.file]));
        for (const id of SLOTS) {
          const img = state[id].img;
          if (!img) continue;
          const original = byPath.get(photoHashes[project.capas[id].img]);
          if (original) img._file = original;
        }
      }
      $('recover').classList.remove('on');
      asHold = false;
      refreshDock();
      setStatus(tr('Projeto portátil aberto.', 'Portable project opened.'));
      return true;
    } catch (error) {
      Object.assign(state, previous.slots);
      Object.assign(hist, previous.history);
      imgReg.clear();
      previous.images.forEach((im, k) => imgReg.set(k, im));
      AssetLibrary.clearSession();
      gallery.push(...previous.gallery);
      for (const [key, value] of previous.fields) $(key).value = value;
      projectMeta = previous.meta;
      asHold = previous.hold;
      for (const id of SLOTS) {
        syncUI(id);
        histButtons(id);
      }
      applySettings(previous.settings);
      refreshDock();
      throw error;
    } finally {
      scheduleAutosave();
    }
  }

  async function run(operation, opening) {
    if (pending) return;
    pending = true;
    const modal = document.createElement('dialog');
    modal.className = 'pro-dialog';
    const label = document.createElement('div');
    label.className = 'modal-content';
    label.textContent = opening
      ? tr('Conferindo o projeto…', 'Checking the project…')
      : tr('Preparando o ZIP portátil…', 'Building portable ZIP…');
    modal.append(label);
    modal.oncancel = (event) => event.preventDefault();
    document.body.append(modal);
    try {
      modal.showModal();
      return await operation();
    } finally {
      modal.remove();
      pending = false;
    }
  }
  return {
    export: () => run(exportFile, false),
    open: (file, files) => run(() => openFile(file, files), true),
  };
})();

async function exportPortable() {
  return PortableProject.export();
}

async function openPortable(file, files) {
  return PortableProject.open(file, files);
}
