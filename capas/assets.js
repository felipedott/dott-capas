// Permanent, origin-local assets share the project's key/value database.
// IndexedDB stores File objects by structured clone. Opening the library never
// decodes full-size photographs or embeds their bytes in localStorage.
window.AssetLibrary = (() => {
  const prefix = 'studio.asset.1/';
  const categories = {
    watch: ['Relógios', 'Watches'],
    face: ['Apresentador', 'Presenter'],
    logos: ['Logos', 'Logos'],
    backgrounds: ['Fundos', 'Backgrounds'],
    graphics: ['Elementos gráficos', 'Graphics'],
    textures: ['Texturas', 'Textures'],
    references: ['Referências', 'References'],
  };
  const categoryOptions = () => Object.entries(categories).map(([key, names]) => [key, tr(...names)]);
  const labels = () => [
    ['original', tr('Original', 'Original')],
    ['cutout', tr('Recorte', 'Cutout')],
  ];
  const keyFor = (hash) => prefix + hash;
  const byHash = (hash) => gallery.find((item) => item.hash === hash);
  const normalize = (text) =>
    String(text || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  function metadata(item) {
    const category = item.category ?? 'watch',
      variant = item.variant ?? 'original';
    if (
      typeof category !== 'string' ||
      !Object.hasOwn(categories, category) ||
      !['original', 'cutout'].includes(variant)
    )
      throw new Error(tr('Categoria ou versão de imagem inválida.', 'Invalid image category or version.'));
    const tags = Array.isArray(item.tags) ? item.tags : [];
    return {
      category,
      variant,
      brand: String(item.brand || '').trim(),
      model: String(item.model || '').trim(),
      reference: String(item.reference || '').trim(),
      tags: [...new Set(tags.map((v) => String(v).trim()).filter(Boolean))],
    };
  }

  async function transaction(mode, run) {
    const db = await idbOpen();
    try {
      await new Promise((resolve, reject) => {
        const tx = db.transaction('kv', mode);
        tx.oncomplete = resolve;
        tx.onabort = () => reject(tx.error || new Error(tr('Operação cancelada.', 'Operation aborted.')));
        run(tx.objectStore('kv'));
      });
    } finally {
      db.close();
    }
  }
  async function all() {
    let rows;
    await transaction('readonly', (store) => {
      const query = store.getAll(IDBKeyRange.bound(prefix, prefix + '\uffff'));
      query.onsuccess = () => {
        rows = query.result;
      };
    });
    return rows.sort((a, b) => b.addedAt - a.addedAt).map(identify);
  }
  function fileType(data) {
    if (data[0] === 255 && data[1] === 216 && data[2] === 255) return 'image/jpeg';
    if ([137, 80, 78, 71, 13, 10, 26, 10].every((b, i) => data[i] === b)) return 'image/png';
    if (
      String.fromCharCode(...data.subarray(0, 4)) === 'RIFF' &&
      String.fromCharCode(...data.subarray(8, 12)) === 'WEBP'
    )
      return 'image/webp';
    return '';
  }
  async function prepare(item) {
    let file = item?.file;
    if (!(file instanceof File)) throw new Error(tr('Arquivo de imagem ausente.', 'Missing image file.'));
    if (file.size > 64 * 1024 * 1024)
      throw new Error(file.name + tr(' · Máximo de 64 MiB por imagem.', ' · Maximum 64 MiB per image.'));
    const type = fileType(new Uint8Array(await file.slice(0, 12).arrayBuffer()));
    if (!type) throw new Error(file.name + tr(' · Use JPG, PNG ou WebP.', ' · Use JPG, PNG or WebP.'));
    if (file.type !== type) file = new File([file], file.name, { type, lastModified: file.lastModified });
    const meta = metadata(item);
    const additional = item.categories === undefined ? [] : item.categories;
    if (
      !Array.isArray(additional) ||
      additional.some((key) => typeof key !== 'string' || !Object.hasOwn(categories, key))
    )
      throw new Error(tr('Lista de categorias inválida.', 'Invalid category list.'));
    meta.categories = [...new Set([meta.category, ...additional])];
    const hash = await contentHash(new Uint8Array(await file.arrayBuffer()));
    let im;
    try {
      im = await fileImage(file);
    } catch {
      throw new Error(file.name + tr(' · Imagem inválida.', ' · Invalid image.'));
    }
    const preview = scaled(im, 480);
    const f = {
      ...meta,
      hash,
      file,
      id: hash,
      addedAt: Date.now(),
      w: im.width,
      h: im.height,
      url: preview.toDataURL('image/webp', 0.86),
      sharp: sharpness(preview._x, preview.width, preview.height),
      star: item.star === true || savedStars.has(frameKey(file)),
    };
    im.removeAttribute('src');
    return f;
  }
  // A step may import the very same bytes under several names. Read and write
  // each unique key inside one transaction to serialize simultaneous imports.
  let session = 0;
  function clearSession() {
    session++;
    gallery.length = 0;
    selected.clear();
    view.scope = 'session';
    view.destination = 'base';
    view.category = 'all';
    view.variant = 'all';
    view.query = '';
    galleryMode = 'all';
    if (dock === 'gallery') refreshDock();
  }
  // Keep only local library keys in autosaves and versions. Portable archives carry real files.
  const sessionKeys = () => gallery.map((item) => item.hash);
  async function restoreSession(hashes) {
    clearSession();
    if (!Array.isArray(hashes) || !hashes.length) return;
    const token = session,
      items = [];
    await transaction('readonly', (store) => {
      for (const hash of new Set(hashes)) {
        if (typeof hash !== 'string' || !/^[a-f0-9]{64}$/.test(hash)) continue;
        const q = store.get(keyFor(hash));
        q.onsuccess = () => {
          if (q.result) items.push(q.result);
        };
      }
    });
    if (token !== session) return;
    for (const item of items) remember(item);
    if (dock === 'gallery') refreshDock();
  }
  async function importItems(items) {
    const token = session;
    const pending = [];
    for (const item of items) pending.push(await prepare(item));
    const unique = new Map();
    for (const f of pending) {
      let entry = unique.get(f.hash);
      if (!entry) {
        entry = { ...f };
        unique.set(f.hash, entry);
      }
      entry.categories = [...new Set([...entry.categories, ...f.categories])];
      entry.tags = [...new Set([...entry.tags, ...f.tags])];
      if (f.star) entry.star = true;
      for (const k of ['brand', 'model', 'reference']) entry[k] ||= f[k];
    }
    let duplicates = pending.length - unique.size;
    if (unique.size)
      await transaction('readwrite', (store) => {
        for (const [hash, item] of unique) {
          const key = keyFor(hash),
            read = store.get(key);
          read.onsuccess = () => {
            const old = read.result;
            if (old) {
              duplicates++;
              if (item.star) old.star = true;
              for (const k of ['brand', 'model', 'reference']) old[k] ||= item[k];
              old.categories = [...new Set([...(old.categories || [old.category]), ...item.categories])];
              old.tags = [...new Set([...old.tags, ...item.tags])];
              unique.set(hash, old);
            }
            store.put(old || item, key);
          };
        }
      });
    if (token !== session)
      throw new Error(tr('O projeto mudou durante a importação.', 'Project changed during import.'));
    for (const item of unique.values()) remember(item);
    const frames = pending.map((item) => byHash(item.hash));
    frames.duplicates = duplicates;
    scheduleAutosave();
    view.scope = 'session';
    view.query = '';
    view.category = 'all';
    view.variant = 'all';
    galleryMode = 'all';
    if (dock === 'gallery') refreshDock();
    return frames;
  }
  function identify(item) {
    if (item) item.file.assetHash = item.hash;
    return item;
  }
  async function get(hash) {
    return identify(await idbGet(keyFor(hash)));
  }
  function remember(item) {
    identify(item);
    const current = byHash(item.hash);
    if (current) {
      Object.assign(current, item, { file: current.file });
      return current;
    }
    gallery.push(item);
    return item;
  }
  async function update(item, patch) {
    let next;
    await transaction('readwrite', (store) => {
      const q = store.get(keyFor(item.hash));
      q.onsuccess = () => {
        if (!q.result) return;
        next = { ...q.result, ...patch };
        store.put(next, keyFor(item.hash));
      };
    });
    if (!next) throw new Error(tr('Imagem removida da biblioteca.', 'Asset removed from library.'));
    Object.assign(item, next, { file: item.file });
    const active = byHash(item.hash);
    if (active) Object.assign(active, next, { file: active.file });
  }
  function edit(item, refresh) {
    const { d, body } = dialog(tr('Dados da imagem', 'Asset details'));
    d.classList.add('asset-editor');
    const preview = el('img');
    preview.src = item.url;
    preview.alt = item.file.name;
    const category = pick(categoryOptions(), item.category, () => {});
    const variant = pick(labels(), item.variant, () => {});
    const values = metadata(item);
    const entries = el('div', 'asset-form');
    entries.append(field(tr('Categoria', 'Category'), category), field(tr('Versão', 'Version'), variant));
    for (const [key, pt, en] of [
      ['brand', 'Marca', 'Brand'],
      ['model', 'Modelo', 'Model'],
      ['reference', 'Referência', 'Reference'],
      ['tags', 'Tags separadas por vírgula', 'Comma-separated tags'],
    ]) {
      const text = key === 'tags' ? values.tags.join(', ') : values[key];
      entries.append(
        field(
          tr(pt, en),
          input(text, (v) => (values[key] = key === 'tags' ? v.split(',') : v)),
        ),
      );
    }
    const report = el('p', 'note');
    const save = button(
      tr('Salvar dados', 'Save details'),
      async () => {
        const fields = metadata({ ...values, category: category.value, variant: variant.value });
        fields.categories = category.value === item.category ? item.categories : [category.value];
        try {
          await update(item, fields);
          d.close();
          refresh();
        } catch (error) {
          report.textContent = error.message;
        }
      },
      'primary',
    );
    const remove = button(tr('Remover da biblioteca', 'Remove from library'), async () => {
      if (
        !confirm(
          tr(
            'Remover esta imagem da biblioteca deste navegador?',
            'Remove this asset from this browser’s library?',
          ),
        )
      )
        return;
      try {
        await transaction('readwrite', (store) => store.delete(keyFor(item.hash)));
        const i = gallery.findIndex((q) => q.hash === item.hash);
        if (i >= 0) gallery.splice(i, 1);
        selected.delete(item.hash);
        d.close();
        refreshDock();
      } catch (error) {
        report.textContent = error.message;
      }
    });
    body.append(preview, el('strong', 'asset-name', item.file.name), entries, report, flex(save, remove));
  }

  const view = { scope: 'session', category: 'all', variant: 'all', query: '', destination: 'base' };
  const selected = new Set();
  async function apply(item, id, stateAtClick) {
    if (state[id] !== stateAtClick) return;
    const f = remember(item);
    scheduleAutosave();
    if (view.destination === 'background') {
      await setBackdrop(id, f.file);
      return;
    }
    if (view.destination === 'layer') {
      if (stateAtClick.layers.length >= 60) throw new Error(tr('Limite de 60 camadas.', '60-layer limit.'));
      const ratio = Math.min(840 / f.w, 800 / f.h);
      const layer = makeFrame(W / 2, H / 2, ratio * f.w, ratio * f.h);
      layer.name = f.file.name;
      if ((await useFrame(f, id, layer, true)) && studioActive === id) showDock('stack');
    } else await useFrame(f, id);
  }
  function matches(item, terms) {
    if (view.category !== 'all' && !(item.categories || [item.category]).includes(view.category))
      return false;
    if (view.variant !== 'all' && item.variant !== view.variant) return false;
    if (galleryMode === 'star' && !item.star) return false;
    if (!terms.length) return true;
    const text = normalize([item.file.name, item.brand, item.model, item.reference, ...item.tags].join(' '));
    return terms.every((term) => text.includes(term));
  }
  function panel(host, id, s) {
    const heading = title('Galeria de imagens', 'Image gallery');
    const upload = fileButton(
      tr('Importar fotos', 'Import photos'),
      (files) => importPhotos(id, files, view.category === 'all' ? 'watch' : view.category),
      true,
    );
    upload.className = 'primary';
    const pack = button(tr('Importar pacote ZIP', 'Import ZIP pack'), () => openPackDialog());
    const choices = flex();
    for (const [scope, pt, en] of [
      ['session', 'Em uso', 'Current'],
      ['library', 'Biblioteca', 'Library'],
    ]) {
      const b = button(tr(pt, en), () => {
        view.scope = scope;
        selected.clear();
        refreshDock();
      });
      b.setAttribute('aria-pressed', view.scope === scope);
      choices.append(b);
    }
    choices.classList.add('asset-scope');
    const category = pick(
      [['all', tr('Categorias', 'Categories')], ...categoryOptions()],
      view.category,
      (v) => {
        view.category = v;
        draw();
      },
    );
    const variant = pick([['all', tr('Versões', 'Versions')], ...labels()], view.variant, (v) => {
      view.variant = v;
      draw();
    });
    const order = pick(
      [
        ['all', tr('Todas', 'All')],
        ['star', tr('Favoritos', 'Favorites')],
        ['sharp', tr('Mais nítidas', 'Sharpest')],
      ],
      galleryMode,
      (v) => {
        galleryMode = v;
        draw();
      },
    );
    const search = input(view.query, (v) => {
      view.query = v;
      draw();
    });
    search.placeholder = tr('Nome, marca, modelo, referência ou tag', 'Name, brand, model, reference or tag');
    for (const [control, label] of [
      [search, search.placeholder],
      [category, tr('Categoria', 'Category')],
      [variant, tr('Versão', 'Version')],
      [order, tr('Ordenar e filtrar', 'Sort and filter')],
    ])
      control.setAttribute('aria-label', label);
    const destination = pick(
      [
        ['base', tr('Foto principal', 'Main photo')],
        ['layer', tr('Nova camada', 'New layer')],
        ['background', tr('Fundo', 'Background')],
      ],
      view.destination,
      (v) => (view.destination = v),
    );
    destination.setAttribute('aria-label', tr('Usar imagem como', 'Use image as'));
    const grid = el('div', 'frames asset-grid'),
      status = el('div', 'note');
    status.setAttribute('aria-live', 'polite');
    const compare = button(tr('Comparar seleção', 'Compare selection'), () => {
      const list = items.filter((item) => selected.has(item.hash));
      if (!list.length) {
        setStatus(tr('Marque as fotos para comparar.', 'Select photos to compare.'));
        return;
      }
      const { d, body } = dialog(tr('Comparar fotos', 'Compare photos'));
      body.classList.add('photo-compare');
      for (const f of list) {
        const pic = el('img');
        pic.src = URL.createObjectURL(f.file);
        pic.alt = f.file.name;
        d.addEventListener('close', () => URL.revokeObjectURL(pic.src));
        const b = button(f.file.name, async () => {
          await apply(f, id, s);
          d.close();
        });
        b.prepend(pic);
        body.append(b);
      }
    });
    const actions = flex(compare);
    if (view.scope === 'session')
      actions.append(
        button(tr('Limpar galeria', 'Clear gallery'), () => {
          clearSession();
        }),
      );
    host.append(
      heading,
      flex(upload, pack),
      choices,
      search,
      flex(category, variant),
      flex(order, destination),
      actions,
      status,
      grid,
    );
    let items = [],
      limit = 30;
    function draw() {
      const terms = normalize(view.query).split(/\s+/).filter(Boolean);
      const list = items.filter((item) => matches(item, terms));
      if (galleryMode === 'sharp') list.sort((a, b) => b.sharp - a.sharp);
      status.textContent =
        list.length +
        (list.length === 1 ? tr(' imagem', ' image') : tr(' imagens', ' images')) +
        (view.scope === 'library' ? tr(' neste navegador', ' in this browser') : '');
      if (!items.length && view.scope === 'session')
        status.textContent = tr('Importe fotos ou abra a Biblioteca.', 'Import photos or open the library.');
      grid.replaceChildren();
      for (const item of list.slice(0, limit)) {
        const tile = el('div', 'frame-tile'),
          pic = el('img');
        pic.src = item.url;
        pic.alt = item.file.name;
        pic.loading = 'lazy';
        const b = button('', () => apply(item, id, s));
        pic.draggable = true;
        pic.ondragstart = (e) => {
          remember(item);
          e.dataTransfer.setData('text/dott-frame', item.id);
        };
        b.title = item.file.name;
        b.append(pic);
        const favorite = button(item.star ? '★' : '☆', async () => {
          await update(item, { star: !item.star });
          draw();
        });
        favorite.title = tr('Favorito', 'Favorite');
        favorite.setAttribute('aria-pressed', item.star);
        const details = button(tr('Editar', 'Edit'), () => edit(item, draw), 'asset-edit');
        const caption = el(
          'span',
          'asset-caption',
          [item.brand, item.model, item.reference].filter(Boolean).join(' ') || item.file.name,
        );
        caption.title = caption.textContent;
        tile.append(
          b,
          caption,
          flex(
            check(item.w + '×' + item.h, selected.has(item.hash), (v) =>
              v ? selected.add(item.hash) : selected.delete(item.hash),
            ),
            favorite,
          ),
          el(
            'small',
            '',
            tr(...categories[item.category]) +
              (item.variant === 'cutout' ? tr(' · Recorte', ' · Cutout') : ''),
          ),
          flex(el('small', '', tr('Nitidez ', 'Sharpness ') + item.sharp), details),
        );
        grid.append(tile);
      }
      if (list.length > limit)
        grid.append(
          button(tr('Mostrar mais', 'Show more'), () => {
            limit += 30;
            draw();
          }),
        );
    }
    if (view.scope === 'session') {
      items = gallery;
      draw();
    } else {
      status.textContent = tr('Carregando…', 'Loading…');
      all()
        .then((rows) => {
          items = rows;
          draw();
        })
        .catch((error) => {
          status.textContent = error.message;
        });
    }
  }
  return { importItems, all, panel, get, clearSession, sessionKeys, restoreSession };
})();
