/**
 * Scope DOM lookups to a mounted game root so element refs are safe across independent roots.
 */
export function uiRoot(markup, host = globalThis.document?.body) {
  if (!globalThis.document) throw new Error('uiRoot requires a DOM document');
  const t = globalThis.document.createElement('template');
  t.innerHTML = markup.trim();
  if (t.content.children.length !== 1) throw new Error('UI needs a single root');
  const root = t.content.firstElementChild;
  host.append(root);
  const one = (sel) => {
    const el = root.querySelector(sel);
    if (!el) throw new Error('Missing UI element ' + sel);
    return el;
  };
  const cache = new Map();
  const ref = (name) => {
    if (!cache.has(name)) cache.set(name, one(`[data-ref="${name}"]`));
    return cache.get(name);
  };
  const text = (name, value) => {
    const el = ref(name);
    const next = String(value);
    if (el.textContent !== next) el.textContent = next;
  };
  return {
    root,
    one,
    ref,
    text,
    all: (sel) => [...root.querySelectorAll(sel)],
    dispose: () => {
      cache.clear();
      root.remove();
    },
  };
}

export function download(blob, filename) {
  const doc = globalThis.document;
  if (!doc) throw new Error('download requires a DOM document');
  const link = doc.createElement('a');
  const url = URL.createObjectURL(blob);
  link.download = filename;
  link.href = url;
  doc.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export function toggleFullscreen(host = globalThis.document?.documentElement) {
  const doc = globalThis.document;
  if (!doc || !host) return Promise.resolve(false);
  const op = doc.fullscreenElement ? doc.exitFullscreen() : host.requestFullscreen?.();
  return op?.catch?.(() => false) ?? Promise.resolve(false);
}
