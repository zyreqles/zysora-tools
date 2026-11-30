import { useMemo, useState } from 'react';
import { I } from './icons';
import { ChipGroup, DiscCard, ElementBadge, TrekkerCard } from './ui';
import { CLASSES, ELEMENTS } from '../lib/assets';
import { useCollection } from '../lib/collection';
import type { Disc, Trekker } from '../lib/types';

type Props<T> = {
  title: string;
  items: T[];
  onPick: (item: T) => void;
  onClose: () => void;
  initialClass?: string;
  exclude?: number[];
};

export function TrekkerPicker({ title, items, onPick, onClose, initialClass = '', exclude = [] }: Props<Trekker>) {
  const col = useCollection();
  const [q, setQ] = useState('');
  const [el, setEl] = useState<string>('');
  const [cls, setCls] = useState<string>(initialClass);
  const [ownedOnly, setOwnedOnly] = useState(false);
  const list = useMemo(
    () =>
      items.filter(
        (t) =>
          !exclude.includes(t.id) &&
          (!q || t.name.toLowerCase().includes(q.toLowerCase())) &&
          (!el || t.element === el) &&
          (!cls || t.class === cls) &&
          (!ownedOnly || col.trekkers[t.id]),
      ),
    [items, q, el, cls, ownedOnly, col, exclude],
  );
  return (
    <PickerShell title={title} q={q} setQ={setQ} onClose={onClose}>
      <div className="filters">
        <ChipGroup options={ELEMENTS} value={el as any} onChange={setEl} render={(e) => <><ElementBadge element={e} size={16} />{e}</>} />
        <span className="sep" />
        <ChipGroup options={CLASSES} value={cls as any} onChange={setCls} />
        <span className="sep" />
        <button className={`chip ${ownedOnly ? 'on' : ''}`} onClick={() => setOwnedOnly((o) => !o)}>
          Owned only
        </button>
      </div>
      <div className="grid cards-sm">
        {list.map((t) => (
          <TrekkerCard key={t.id} t={t} owned={!!col.trekkers[t.id]} onClick={() => onPick(t)} />
        ))}
      </div>
      {!list.length && <div className="empty">Nothing matches these filters.</div>}
    </PickerShell>
  );
}

export function DiscPicker({ title, items, onPick, onClose, exclude = [] }: Props<Disc>) {
  const col = useCollection();
  const [q, setQ] = useState('');
  const [el, setEl] = useState<string>('');
  const [star, setStar] = useState<string>('');
  const [ownedOnly, setOwnedOnly] = useState(false);
  const list = useMemo(
    () =>
      items.filter(
        (d) =>
          !exclude.includes(d.id) &&
          (!q || d.name.toLowerCase().includes(q.toLowerCase())) &&
          (!el || d.element === el) &&
          (!star || String(d.star) === star) &&
          (!ownedOnly || col.discs[d.id]),
      ),
    [items, q, el, star, ownedOnly, col, exclude],
  );
  return (
    <PickerShell title={title} q={q} setQ={setQ} onClose={onClose}>
      <div className="filters">
        <ChipGroup options={[...ELEMENTS, 'None'] as const} value={el as any} onChange={setEl} render={(e) => <><ElementBadge element={e} size={16} />{e}</>} />
        <span className="sep" />
        <ChipGroup options={['5', '4', '3'] as const} value={star as any} onChange={setStar} render={(s) => `${s}★`} />
        <span className="sep" />
        <button className={`chip ${ownedOnly ? 'on' : ''}`} onClick={() => setOwnedOnly((o) => !o)}>
          Owned only
        </button>
      </div>
      <div className="grid cards-sm">
        {list.map((d) => (
          <DiscCard key={d.id} d={d} owned={!!col.discs[d.id]} onClick={() => onPick(d)} />
        ))}
      </div>
      {!list.length && <div className="empty">Nothing matches these filters.</div>}
    </PickerShell>
  );
}

function PickerShell({ title, q, setQ, onClose, children }: { title: string; q: string; setQ: (s: string) => void; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="modal-back" onMouseDown={onClose}>
      <div className="modal wide" role="dialog" aria-label={title} onMouseDown={(e) => e.stopPropagation()} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
        <header>
          <strong style={{ whiteSpace: 'nowrap' }}>{title}</strong>
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by name…" />
          <button className="btn ghost icon-btn" onClick={onClose} aria-label="Close">
            <I.x width={18} />
          </button>
        </header>
        <div className="body" style={{ padding: 16 }}>
          {children}
        </div>
      </div>
    </div>
  );
}
