'use strict';

// Each operation is a one-time copy. Only the receiving cover records an edit.
const DottSync = (() => {
  const textOptions = ['font', 'color', 'outline', 'shadow'];
  const imageOptions = ['grade', 'zoom', 'photoPosition', 'asset', 'backdrop'];
  const fields = {
    main: [...textOptions, 'position', ...imageOptions],
    type: [...textOptions, 'position'],
    frame: ['zoom', 'position', 'asset', 'opacity'],
    adesivo: ['shadow', 'zoom', 'position', 'asset', 'opacity'],
    shape: ['color', 'outline', 'shadow', 'position', 'opacity'],
  };
  const styleKeys = {
    font: ['font'],
    color: ['gradient', 'end'],
    outline: ['stroke', 'strokeColor', 'outer', 'outerColor'],
    shadow: ['opacity', 'distance', 'angle', 'blur'],
  };
  const formatKeys = { font: ['font', 'i', 'b'], color: ['kc', 'hl'], outline: ['on', 'oc'] };
  const wordKeys = { font: ['font', 'bold', 'italic'], color: ['color'] };
  let clipboard;

  function kind(layer) {
    if (!layer) return 'main';
    return ['type', 'frame', 'adesivo'].includes(layer.shape) ? layer.shape : 'shape';
  }

  function copyKeys(to, from, keys) {
    for (const key of keys) {
      if (from[key] === undefined) delete to[key];
      else to[key] = clone(from[key]);
    }
  }

  // A word can have overrides belonging to several independent groups.
  function mergeWords(to, from, keys) {
    const words = to.words || {};
    for (const key of new Set([...Object.keys(from.words || {}), ...Object.keys(words)])) {
      if (!/^\d+-\d+$/.test(key)) continue;
      const word = words[key] || {};
      copyKeys(word, from.words?.[key] || {}, keys);
      if (Object.keys(word).length) words[key] = word;
      else delete words[key];
    }
    if (Object.keys(words).length) to.words = words;
    else delete to.words;
  }

  function applyText(from, to, props, main) {
    const source = main ? from.pro.style || {} : from.style;
    const owner = main ? to.pro : to;
    const style = owner.style || {};
    for (const key of textOptions) {
      if (!props.has(key)) continue;
      copyKeys(style, source, styleKeys[key]);
      if (wordKeys[key]) mergeWords(style, source, wordKeys[key]);
      if (main && formatKeys[key]) {
        to.fmt.forEach((fmt, i) => copyKeys(fmt, from.fmt[i], formatKeys[key]));
      }
    }
    if (Object.keys(style).length || owner.style) owner.style = style;
    if (main) {
      if (props.has('font')) to.font = from.font;
      if (props.has('color')) to.colors = from.colors.slice();
      if (props.has('outline')) to.to = from.to;
      if (props.has('position')) copyKeys(to, from, ['side', 'tx', 'ty']);
    } else if (props.has('color')) to.color = from.color;
  }

  function applyPhoto(from, to, id, props) {
    if (props.has('asset')) {
      latestPhoto[id] = uid();
      to.img = from.img;
      // The cutout belongs to this image. Never apply it to another photo.
      copyKeys(to.pro, from.pro, ['mask']);
      copyKeys(to, from, [...FOC_GEO, 'frot', 'fOn']);
      to.fEdit = to.fMaskShow = false;
    }
    if (props.has('grade')) {
      copyKeys(to, from, [...ADJ_KEYS, 'dim', 'fdim', 'fblur', 'fsoft', 'fKeep']);
      copyKeys(to.pro, from.pro, ['grades', 'glow', 'cast']);
    }
    if (props.has('zoom')) to.z = from.z;
    if (props.has('photoPosition')) copyKeys(to, from, ['ox', 'oy']);
    if (props.has('backdrop')) {
      copyKeys(to.pro, from.pro, ['backdrop']);
      if (to.pro.backdrop?.src) cachedImage(to.pro.backdrop.src);
    }
    to._bgKey = to._baseKey = to._maskKey = null;
  }

  function applyLayer(from, to, props) {
    if (props.has('position')) {
      copyKeys(to, from, ['x', 'y']);
      if (from.shape === 'frame') copyKeys(to, from, ['panX', 'panY']);
      if (from.shape === 'lupa' && to.shape === 'lupa') copyKeys(to, from, ['sx', 'sy']);
    }
    if (from.shape === 'type') return applyText(from, to, props, false);
    if (props.has('asset')) {
      to.src = from.src;
      if (to.shape === 'frame') cachedImage(to.src);
      else stickerImg(to.src);
    }
    if (props.has('zoom')) {
      if (from.shape === 'frame') to.scale = from.scale;
      else copyKeys(to, from, ['w', 'h']);
    }
    if (props.has('color')) to.color = from.color;
    if (props.has('outline')) copyKeys(to, from, ['th', 'ow']);
    if (props.has('shadow')) to.shadow = from.shadow;
    if (props.has('opacity')) to.op = from.op;
  }

  function edit(id, change) {
    checkpoint(id);
    const before = snapOf(id);
    try {
      change();
      if (snapOf(id) === before) return false;
      commit(id);
      const current = state[id];
      prepareArtwork(current)
        .then(() => {
          if (state[id] === current) render(id);
        })
        .catch(reportError);
      return true;
    } catch (err) {
      restoreSnap(id, before);
      throw err;
    }
  }

  function applySelection(sourceId, targetId, sourceIndex, targetIndex, props) {
    const from = state[sourceId],
      to = state[targetId];
    const source = from.layers[sourceIndex],
      target = to.layers[targetIndex];
    if (sourceId === targetId || (sourceIndex !== -1 && !source)) return false;
    if (source) {
      if (!target || target.locked || kind(target) !== kind(source)) return false;
      return edit(targetId, () => applyLayer(source, target, props));
    }
    return edit(targetId, () => {
      if (!to.pro.mainLocked) applyText(from, to, props, true);
      if (!to.pro.photoLocked && imageOptions.some((k) => props.has(k)))
        applyPhoto(from, to, targetId, props);
    });
  }

  function copyStyle(id) {
    const s = state[id],
      layer = s.layers[s.sel];
    const value = {};
    if (!layer) {
      copyKeys(value, s, ['font', 'colors', 'fmt', 'to', 'bar', 'barc', 'lg']);
      value.style = clone(s.pro.style || {});
    } else {
      const keys = {
        frame: ['op', 'slant'],
        adesivo: ['op', 'shadow'],
        shape: ['op', 'color', 'ow', 'th', 'shadow'],
        type: ['op', 'style', 'color'],
      };
      copyKeys(value, layer, keys[kind(layer)]);
    }
    clipboard = { kind: kind(layer), value };
    setStatus(
      tr('Estilo copiado. Selecione o destino em Camadas.', 'Style copied. Select a target in Layers.'),
    );
  }

  function pasteStyle(id) {
    const s = state[id],
      layer = s.layers[s.sel],
      target = kind(layer);
    if (!clipboard) return setStatus(tr('Copie um estilo primeiro.', 'Copy a style first.'));
    if (layer ? layer.locked : s.pro.mainLocked)
      return setStatus(tr('Destrave a camada de destino.', 'Unlock the target layer.'));
    const { kind: source, value } = clipboard;
    const text = ['main', 'type'];
    if (source !== target && !(text.includes(source) && text.includes(target))) {
      return setStatus(tr('Selecione um elemento do mesmo tipo.', 'Select an element of the same type.'));
    }
    edit(id, () => {
      if (target === 'main') {
        s.pro.style = clone(value.style);
        if (source === 'main') copyKeys(s, value, ['font', 'colors', 'fmt', 'to', 'bar', 'barc', 'lg']);
        else {
          s.colors.fill(value.color);
          s.font = value.style.font || 'anton';
          s.to = value.style.stroke ?? 6;
          s.fmt = s.fmt.map((f) => ({ ...defFmt(), caps: f.caps, al: f.al }));
        }
      } else if (source === 'main') {
        layer.color = value.colors[0];
        layer.style = clone(value.style);
        layer.style.font ||= value.fmt[0].font || value.font;
        layer.style.stroke ??= value.fmt[0].on ? value.to : 0;
        layer.style.spacing ??= value.lg;
        if (value.fmt[0].oc) layer.style.strokeColor ||= value.fmt[0].oc;
      } else copyKeys(layer, value, Object.keys(value));
    });
    setStatus(tr('Estilo aplicado.', 'Style applied.'));
  }

  function controls(id) {
    const node = flex(
      button(tr('Copiar estilo', 'Copy style'), () => copyStyle(id)),
      button(tr('Aplicar estilo', 'Paste style'), () => pasteStyle(id)),
    );
    node.classList.add('sync-style');
    return node;
  }

  function optionLabels(scope) {
    return {
      font: tr('Fonte', 'Font'),
      color: scope === 'shape' ? tr('Cor', 'Color') : tr('Cor do texto', 'Text color'),
      outline: tr('Contorno', 'Outline'),
      shadow: tr('Sombra', 'Shadow'),
      grade: tr('Tratamento fotográfico', 'Photo adjustments'),
      zoom: tr('Escala da imagem', 'Image scale'),
      position: scope === 'main' ? tr('Posição do título', 'Title position') : tr('Posição', 'Position'),
      photoPosition: tr('Posição da foto', 'Photo position'),
      asset:
        scope === 'main'
          ? tr('Substituir foto e recorte', 'Replace photo and cutout')
          : tr('Substituir imagem', 'Replace asset'),
      backdrop: tr('Fundo', 'Background'),
      opacity: tr('Opacidade', 'Opacity'),
    };
  }

  function open() {
    const sourceId = studioActive;
    const src = state[sourceId];
    const { d, body } = dialog(tr('Sincronizar variantes', 'Sync variants'));
    d.classList.add('sync-dialog');
    const options = el('div', 'sync-options'),
      targets = el('div', 'sync-targets');
    const message = el('p', 'note');
    message.setAttribute('role', 'status');
    const apply = button(tr('Aplicar seleção', 'Apply selection'), applyChanges, 'primary');
    const targetIndices = new Map(),
      props = new Set();
    const sourceChoices = [['-1', tr('Título e foto base', 'Title and base photo')]];
    src.layers.forEach((q, i) => sourceChoices.push([String(i), i + 1 + ' · ' + layerName(q)]));
    const select = pick(sourceChoices, String(src.layers[src.sel] ? src.sel : -1), rebuild);
    const sourceLayer = () => src.layers[Number(select.value)];
    const activeScope = () => kind(sourceLayer());

    function update() {
      const ready = props.size > 0 && targetIndices.size > 0 && ![...targetIndices.values()].includes('');
      apply.disabled = !ready;
      const notes = [];
      if (activeScope() === 'main') {
        if (props.has('asset'))
          notes.push(
            tr('O recorte acompanha a foto original.', 'The cutout travels with the original photo.'),
          );
        if (props.has('backdrop') && !src.pro.backdrop)
          notes.push(
            tr(
              'A origem está sem fundo. O fundo dos destinos será removido.',
              'The source has no backdrop. Destination backdrops will be cleared.',
            ),
          );
        for (const id of targetIndices.keys()) {
          const dest = state[id];
          const visible = props.has('asset') ? src : dest;
          if (
            props.has('backdrop') &&
            src.pro.backdrop &&
            visible.img &&
            !(visible.pro.mask && visible.fOn)
          ) {
            notes.push(
              id +
                tr(
                  ' · Fotos opacas precisam de recorte ativo para mostrar o fundo.',
                  ' · Opaque photos need an active cutout to show the background.',
                ),
            );
          }
          if (props.has('grade') && src.fOn && !visible.fOn) {
            notes.push(
              id +
                tr(
                  ' · Ative a seleção para ver ajustes regionais.',
                  ' · Enable the selection to see regional adjustments.',
                ),
            );
          }
        }
      }
      notes.push(
        tr('Cada destino tem seu próprio Desfazer e Refazer.', 'Undo and redo are available on each target.'),
      );
      message.textContent = notes.join(' ');
    }

    function targetCard(id) {
      const destination = state[id],
        source = sourceLayer();
      const tile = el('section', 'sync-target');
      const preview = cleanCanvas(id, 240);
      const label = check(tr('Capa ', 'Cover ') + id, false, (checked) => {
        if (checked) targetIndices.set(id, receiver?.value ?? '-1');
        else targetIndices.delete(id);
        tile.classList.toggle('chosen', checked);
        update();
      });
      const checkbox = label.querySelector('input');
      const content = el('div', 'sync-destination');
      content.append(label);
      let receiver;
      if (source) {
        const compatible = destination.layers.flatMap((candidate, i) =>
          kind(candidate) === kind(source) && !candidate.locked
            ? [[String(i), i + 1 + ' · ' + layerName(candidate)]]
            : [],
        );
        if (!compatible.length) {
          checkbox.disabled = true;
          content.append(hint('Sem camada compatível destravada.', 'No compatible unlocked layer.'));
        } else {
          const choice = compatible.length === 1 ? compatible[0][0] : '';
          if (!choice) compatible.unshift(['', tr('Escolher camada…', 'Choose layer…')]);
          receiver = pick(compatible, choice, (v) => {
            checkbox.checked = true;
            tile.classList.add('chosen');
            targetIndices.set(id, v);
            update();
          });
          receiver.setAttribute('aria-label', tr('Camada de destino ', 'Target layer ') + id);
          content.append(receiver);
        }
      } else {
        const { mainLocked, photoLocked } = destination.pro;
        if (mainLocked || photoLocked) {
          const locked = [];
          if (mainLocked) locked.push(tr('Título travado', 'Title locked'));
          if (photoLocked) locked.push(tr('Foto travada', 'Photo locked'));
          content.append(el('p', 'note', locked.join(' · ')));
          checkbox.disabled = !!(mainLocked && photoLocked);
        }
      }
      preview.onclick = () => checkbox.click();
      tile.append(preview, content);
      targets.append(tile);
    }

    function rebuild() {
      targetIndices.clear();
      props.clear();
      targets.replaceChildren();
      options.replaceChildren();
      const scope = activeScope(),
        names = optionLabels(scope);
      for (const key of fields[scope]) {
        const label = check(names[key], false, (enabled) => {
          if (enabled) props.add(key);
          else props.delete(key);
          update();
        });
        const toggle = label.querySelector('input');
        toggle.value = key;
        if (key === 'asset') toggle.disabled = !(scope === 'main' ? src.img : sourceLayer().src);
        options.append(label);
      }
      for (const id of SLOTS) if (id !== sourceId) targetCard(id);
      update();
    }
    function applyChanges() {
      if (apply.disabled) return;
      const applied = [];
      for (const [id, receiver] of targetIndices) {
        if (applySelection(sourceId, id, Number(select.value), Number(receiver), props)) applied.push(id);
      }
      if (!applied.length) {
        message.textContent = tr(
          'As propriedades já coincidem ou estão travadas.',
          'These properties already match or are locked.',
        );
        return;
      }
      d.close();
      setStatus(tr('Alterações aplicadas em ', 'Changes applied to ') + applied.join(', ') + '.');
    }
    body.append(
      field(tr('Origem · Capa ', 'Source · Cover ') + sourceId, select),
      title('Destinos', 'Targets'),
      targets,
      title('O que copiar', 'What to copy'),
      options,
      message,
      flex(
        button(tr('Cancelar', 'Cancel'), () => d.close()),
        apply,
      ),
    );
    rebuild();
  }
  return { open, controls };
})();

function openSyncDialog() {
  DottSync.open();
}

function styleButtons(id) {
  return DottSync.controls(id);
}
