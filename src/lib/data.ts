import { useEffect, useState } from 'react';
import type {
  Banner, CommunityBuild, Disc, Enemy, GameEvent, Items, MetaUsage, Progression, Rankings, Trekker,
} from './types';

/** Map of data file -> type. Files live in public/data and are produced by scripts/sync-data.mjs. */
export interface DataFiles {
  trekkers: Trekker[];
  discs: Disc[];
  banners: Banner[];
  events: GameEvent[];
  enemies: Enemy[];
  emblems: Record<string, { attrGroup: { weight: string; attr: string[] }[] }>;
  raids: any[];
  blitz: any[];
  worldboss: any[];
  monolith: any[];
  keywords: Record<string, string>;
  items: Items;
  progression: Progression;
  rankings: Rankings;
  'meta-usage': MetaUsage;
  builds: CommunityBuild[];
  manifest: { updated: string; trekkers: number; discs: number };
}

const cache = new Map<string, Promise<unknown>>();

export function loadData<K extends keyof DataFiles>(name: K): Promise<DataFiles[K]> {
  if (!cache.has(name)) {
    cache.set(
      name,
      fetch(`./data/${name}.json`).then((r) => {
        if (!r.ok) throw new Error(`Could not load ${name} (${r.status})`);
        return r.json();
      }),
    );
  }
  return cache.get(name) as Promise<DataFiles[K]>;
}

type State<T> = { data?: T; error?: Error; loading: boolean };

/** Load one or more data files. Returns undefined data until all are ready. */
export function useData<K extends keyof DataFiles>(...names: K[]): State<{ [P in K]: DataFiles[P] }> {
  const key = names.join(',');
  const [state, setState] = useState<State<{ [P in K]: DataFiles[P] }>>({ loading: true });
  useEffect(() => {
    let alive = true;
    Promise.all(names.map((n) => loadData(n)))
      .then((vals) => {
        if (!alive) return;
        const data = Object.fromEntries(names.map((n, i) => [n, vals[i]])) as unknown as { [P in K]: DataFiles[P] };
        setState({ data, loading: false });
      })
      .catch((error) => alive && setState({ error, loading: false }));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state;
}

export function indexBy<T, K extends string | number>(list: T[], key: (t: T) => K): Map<K, T> {
  return new Map(list.map((t) => [key(t), t]));
}
