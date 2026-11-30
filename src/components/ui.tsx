import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ElementGlyph } from './icons';
import { img } from '../lib/assets';
import type { Disc, Trekker } from '../lib/types';

export function ElementBadge({ element, size = 22 }: { element: string; size?: number }) {
  const glyph = ElementGlyph[element] ?? ElementGlyph.None;
  const stroke = element === 'Ventus';
  return (
    <span className={`el-badge el el-${element}`} style={{ width: size, height: size }} title={element}>
      <svg viewBox="0 0 24 24" style={stroke ? { fill: 'none', stroke: 'var(--c)', strokeWidth: 2.4, strokeLinecap: 'round' } : undefined}>
        <path d={glyph} />
      </svg>
    </span>
  );
}

export function Stars({ n }: { n: number }) {
  return (
    <span className="stars" aria-label={`${n} star`}>
      {'★'.repeat(Math.max(0, n))}
    </span>
  );
}

/** Image that hides itself if the remote asset is missing. */
export function Img({ src, alt, className, style, eager }: { src?: string; alt: string; className?: string; style?: React.CSSProperties; eager?: boolean }) {
  const [bad, setBad] = useState(false);
  useEffect(() => { setBad(false); }, [src]);
  if (!src || bad) return <span className={className} style={{ ...style, display: 'inline-block' }} aria-label={alt} />;
  return (
    <img
      src={src}
      alt={alt}
      className={className}
      style={style}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      crossOrigin="anonymous"
      onError={() => setBad(true)}
    />
  );
}

export function TrekkerCard({ t, owned, onClick, to }: { t: Trekker; owned?: boolean; onClick?: () => void; to?: string }) {
  const inner = (
    <>
      <div className="art">
        <Img src={img.head(t.id)} alt={t.name} />
        <span className="corner">
          <ElementBadge element={t.element} />
        </span>
        {owned !== undefined && owned && (
          <span className="corner-r owned-dot" title="Owned">
            ✓
          </span>
        )}
      </div>
      <div className="meta">
        <div className="name">{t.name}</div>
        <div className="sub row" style={{ gap: 6 }}>
          <Stars n={t.star} /> <span>{t.class}</span>
        </div>
      </div>
    </>
  );
  const cls = `card el-${t.element} star${t.star} ${owned === undefined ? '' : owned ? 'owned' : 'unowned'}`;
  const style = { ['--c' as string]: `var(--${t.element.toLowerCase()})` };
  if (onClick)
    return (
      <button className={cls} style={{ ...style, padding: 0, textAlign: 'left', cursor: 'pointer', color: 'inherit', font: 'inherit' }} onClick={onClick} aria-pressed={owned}>
        {inner}
      </button>
    );
  return (
    <Link className={cls} style={style} to={to ?? `/trekkers/${t.id}`}>
      {inner}
    </Link>
  );
}

export function DiscCard({ d, owned, onClick, to }: { d: Disc; owned?: boolean; onClick?: () => void; to?: string }) {
  const inner = (
    <>
      <div className="art" style={{ aspectRatio: '1' }}>
        <Img src={img.disc(d.id)} alt={d.name} />
        <span className="corner">
          <ElementBadge element={d.element} />
        </span>
        {owned && (
          <span className="corner-r owned-dot" title="Owned">
            ✓
          </span>
        )}
      </div>
      <div className="meta">
        <div className="name" title={d.name}>
          {d.name}
        </div>
        <div className="sub">
          <Stars n={d.star} />
        </div>
      </div>
    </>
  );
  const cls = `card star${d.star} ${owned === undefined ? '' : owned ? 'owned' : 'unowned'}`;
  const style = { ['--c' as string]: `var(--${d.element.toLowerCase()})` };
  if (onClick)
    return (
      <button className={cls} style={{ ...style, padding: 0, textAlign: 'left', cursor: 'pointer', color: 'inherit', font: 'inherit' }} onClick={onClick} aria-pressed={owned}>
        {inner}
      </button>
    );
  return (
    <Link className={cls} style={style} to={to ?? `/discs/${d.id}`}>
      {inner}
    </Link>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: ReactNode }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={value === t.id} className={value === t.id ? 'on' : ''} onClick={() => onChange(t.id)}>
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function Loading({ error }: { error?: Error }) {
  if (error) return <div className="empty">Couldn't load data: {error.message}</div>;
  return <div className="loading">Loading…</div>;
}

export function PageHead({ eyebrow, title, children, actions }: { eyebrow?: string; title: ReactNode; children?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="page-head">
      <div className="grow">
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        {children && <p>{children}</p>}
      </div>
      {actions && <div className="row">{actions}</div>}
    </div>
  );
}

export function ChipGroup<T extends string>({
  options,
  value,
  onChange,
  render,
  allLabel = 'All',
}: {
  options: readonly T[];
  value: T | '';
  onChange: (v: T | '') => void;
  render?: (v: T) => ReactNode;
  allLabel?: string;
}) {
  return (
    <>
      <button className={`chip ${value === '' ? 'on' : ''}`} onClick={() => onChange('')}>
        {allLabel}
      </button>
      {options.map((o) => (
        <button key={o} className={`chip ${value === o ? 'on' : ''}`} onClick={() => onChange(value === o ? '' : o)}>
          {render ? render(o) : o}
        </button>
      ))}
    </>
  );
}

let toastTimer: number | undefined;
export function toast(msg: string) {
  let el = document.querySelector<HTMLDivElement>('.toast');
  if (!el) {
    el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.style.display = 'block';
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el && (el.style.display = 'none'), 2200);
}

export function useNow(interval = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(t);
  }, [interval]);
  return now;
}
