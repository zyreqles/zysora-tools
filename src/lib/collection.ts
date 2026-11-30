import { useSyncExternalStore } from 'react';

/**
 * Your collection, saved in this browser (localStorage).
 * Shape is versioned so future fields can be added without breaking saves.
 */
export interface Collection {
  v: 1;
  trekkers: Record<string, true>;
  discs: Record<string, true>;
  updated?: string;
}

const KEY = 'sc:collection:v1';
const empty = (): Collection => ({ v: 1, trekkers: {}, discs: {} });

function read(): Collection {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty();
    const parsed = JSON.parse(raw);
    return { ...empty(), ...parsed, v: 1 };
  } catch {
    return empty();
  }
}

let state: Collection = read();
const listeners = new Set<() => void>();

function emit(next: Collection) {
  state = { ...next, updated: new Date().toISOString() };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage full or disabled: keep in memory */
  }
  listeners.forEach((l) => l());
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) {
      state = read();
      listeners.forEach((l) => l());
    }
  });
}

export function useCollection(): Collection {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
  );
}

export type Kind = 'trekkers' | 'discs';

export const collection = {
  get: () => state,
  has: (kind: Kind, id: number) => !!state[kind][id],
  toggle(kind: Kind, id: number) {
    const bucket = { ...state[kind] };
    if (bucket[id]) delete bucket[id];
    else bucket[id] = true;
    emit({ ...state, [kind]: bucket });
  },
  setMany(kind: Kind, ids: number[], owned: boolean) {
    const bucket = { ...state[kind] };
    for (const id of ids) {
      if (owned) bucket[id] = true;
      else delete bucket[id];
    }
    emit({ ...state, [kind]: bucket });
  },
  export(): string {
    return JSON.stringify(state, null, 2);
  },
  import(json: string): { trekkers: number; discs: number } {
    const parsed = JSON.parse(json);
    const pick = (o: unknown) => {
      const out: Record<string, true> = {};
      if (Array.isArray(o)) o.forEach((id) => (out[String(id)] = true));
      else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) if (v) out[k] = true;
      return out;
    };
    const next: Collection = { v: 1, trekkers: pick(parsed.trekkers), discs: pick(parsed.discs) };
    emit(next);
    return { trekkers: Object.keys(next.trekkers).length, discs: Object.keys(next.discs).length };
  },
  clear() {
    emit(empty());
  },
};
