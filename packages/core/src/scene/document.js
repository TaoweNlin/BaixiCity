// Small JSON-only editing model. A drag with many pointer moves is a single
// transaction. Parsing/validation happens before publishing any state.
export class SceneDocument {
  constructor(value, validate = (v) => v, limit = 80) {
    this.validate = validate;
    this.limit = limit;
    this.history = [];
    this.future = [];
    this.listeners = new Set();
    this.draft = null;
    this.value = this.checked(value);
  }

  checked(value) {
    return this.validate(structuredClone(value));
  }

  onChange(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() {
    for (const fn of [...this.listeners]) fn(this.value);
  }

  begin() {
    if (this.draft) throw new Error('Finish the current edit transaction first');
    this.draft = this.value;
  }

  change(edit) {
    const next = structuredClone(this.value);
    edit(next);
    const result = this.checked(next);
    const single = !this.draft;
    if (single) this.begin();
    this.value = result;
    if (single) this.commit();
    this.notify();
  }

  replace(data) {
    const value = this.checked(data);
    this.begin();
    this.value = value;
    this.commit();
    this.notify();
  }

  commit() {
    if (!this.draft) return;
    if (JSON.stringify(this.draft) !== JSON.stringify(this.value)) {
      this.history.push(this.draft);
      if (this.history.length > this.limit) this.history.shift();
      this.future.length = 0;
    }
    this.draft = null;
  }

  cancel() {
    if (this.draft) {
      this.value = this.draft;
      this.draft = null;
      this.notify();
    }
  }

  undo() {
    this.commit();
    if (!this.history.length) return false;
    this.future.push(this.value);
    this.value = this.history.pop();
    this.notify();
    return true;
  }

  redo() {
    this.commit();
    if (!this.future.length) return false;
    this.history.push(this.value);
    this.value = this.future.pop();
    this.notify();
    return true;
  }

  serialize() {
    return JSON.stringify(this.value, null, 2);
  }
}

export function valueIn(v, min, max, label) {
  if (!Number.isFinite(v) || v < min || v > max) {
    throw new RangeError(`${label} must be between ${min} and ${max}`);
  }
  return v;
}

export function uniqueIds(items) {
  const seen = new Set();
  for (const item of items) {
    if (!item || typeof item.id !== 'string' || !/^[a-z][a-z0-9_-]{0,39}$/i.test(item.id) || seen.has(item.id)) {
      throw new Error(`Invalid or duplicate node id: ${item?.id}`);
    }
    seen.add(item.id);
  }
  return items;
}
