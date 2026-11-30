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

/**
 * Crop presets. Many game images ship with transparent padding baked in.
 * Each preset gives the source size and the fully-opaque box inside it; the image is
 * scaled so that box exactly covers its frame, so no padding ever shows as a gap.
 * Measured from the asset files (identical across every trekker / monster).
 */
export const CROPS = {
  /** Card portrait with sky (head_XXX01_XL, 304×404): 9/12/24px transparent margins. */
  portrait: { W: 304, H: 404, box: [9, 12, 295, 380], align: 'top' },
  /** Face crop of the same portrait, for small and round avatars. */
  face: { W: 304, H: 404, box: [60, 20, 244, 204], align: 'center' },
  /** Tall full art (head_XXXvv_SK, 244×468): 1px transparent column on the right. */
  art: { W: 244, H: 468, box: [0, 0, 243, 468], align: 'top' },
  /** Monster head icons (256×256): 19px transparent margin. */
  monster: { W: 256, H: 256, box: [19, 19, 237, 237], align: 'center' },
  /** Monolith cover art (764×524): 2px transparent margin. */
  cover: { W: 764, H: 524, box: [2, 2, 762, 522], align: 'center' },
} as const;
export type CropKind = keyof typeof CROPS;

/**
 * Image that hides itself if the remote asset is missing.
 * With `crop`, it must sit inside a positioned, sized frame and fills it edge to edge.
 */
export function Img({
  src,
  fallback,
  alt,
  className,
  style,
  eager,
  crop,
}: {
  src?: string;
  fallback?: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
  eager?: boolean;
  crop?: CropKind;
}) {
  const [bad, setBad] = useState(false);
  const [useFallback, setUseFallback] = useState(false);
  useEffect(() => {
    setBad(false);
    setUseFallback(false);
  }, [src]);
  const current = useFallback ? fallback : src;
  if (!current || bad) return <span className={className} style={{ ...style, display: 'inline-block' }} aria-label={alt} />;
  const el = (
    <img
      src={current}
      alt={alt}
      className={crop ? 'cimg' : className}
      style={crop ? undefined : style}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      crossOrigin="anonymous"
      onError={() => (fallback && !useFallback ? setUseFallback(true) : setBad(true))}
    />
  );
  if (!crop) return el;
  const c = CROPS[crop];
  const [x0, y0, x1, y1] = c.box;
  const vars = {
    '--W': c.W,
    '--H': c.H,
    '--bw': x1 - x0,
    '--bh': y1 - y0,
    '--cx': (x0 + x1) / 2,
    '--cy': (y0 + y1) / 2,
    '--y0': y0,
  } as React.CSSProperties;
  return (
    <span className={`crop crop-${c.align} ${className ?? ''}`} style={{ ...vars, ...style }}>
      {el}
    </span>
  );
}

/** A fixed-size frame with a cropped image filling it edge to edge. */
export function Thumb({
  src,
  fallback,
  alt = '',
  crop,
  size,
  w,
  h,
  radius = 10,
  className = '',
  title,
  fit = 'cover',
  position,
}: {
  src?: string;
  fallback?: string;
  alt?: string;
  crop?: CropKind;
  size?: number;
  w?: number | string;
  h?: number | string;
  radius?: number | string;
  className?: string;
  title?: string;
  fit?: 'cover' | 'contain';
  position?: string;
}) {
  const width = w ?? size;
  const height = h ?? size;
  return (
    <span className={`thumb ${className}`} title={title} style={{ width, height, borderRadius: radius }}>
      {crop ? (
        <Img src={src} fallback={fallback} alt={alt} crop={crop} />
      ) : (
        <Img src={src} fallback={fallback} alt={alt} style={{ width: '100%', height: '100%', objectFit: fit, objectPosition: position, display: 'block' }} />
      )}
    </span>
  );
}

export function TrekkerCard({ t, owned, onClick, to }: { t: Trekker; owned?: boolean; onClick?: () => void; to?: string }) {
  const inner = (
    <>
      <div className="art">
        <Img src={img.head(t.id)} alt={t.name} crop="portrait" />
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
