import { Fragment, type ReactNode } from 'react';
import type { Params } from './types';

/** Number of levels a params list describes (max split length). */
export function paramLevels(params: Params): number {
  if (!params) return 1;
  if (typeof params === 'string') return params.split('/').length;
  return Math.max(1, ...params.map((p) => (typeof p === 'string' ? p.split('/').length : 1)));
}

/**
 * Resolve the value of parameter `n` (1-based) at `level` (1-based).
 * Handles two upstream formats:
 *  - array: ["46%/51%/55%", "25%", 10]            (trekker skills / potentials)
 *  - string: "10%,5%,8/12%,5%,8"  or "7%/8.4%"     (disc skills; '/' = level, ',' = param)
 */
export function paramValue(params: Params, n: number, level: number): string {
  if (params == null) return '?';
  if (typeof params === 'string') {
    const levels = params.split('/');
    const row = levels[Math.min(level, levels.length) - 1] ?? levels[0];
    return row.split(',')[n - 1] ?? '?';
  }
  const p = params[n - 1];
  if (p == null) return '?';
  if (typeof p === 'number') return String(p);
  const lv = p.split('/');
  return lv[Math.min(level, lv.length) - 1] ?? lv[0];
}

/** Turn upstream rich text into a plain string (for search / alt text). */
export function plain(text = ''): string {
  return text
    .replace(/<\/?color[^>]*>/g, '')
    .replace(/##([^#]+)#\d+#/g, '$1')
    .replace(/&Param(\d+)&|\{(\d+)\}/g, '…')
    .replace(/\u000b/g, ' ');
}

const COLOR_RE = /^#[0-9a-fA-F]{3,8}$/;

/**
 * Render a game description:
 *  <color=#hex>…</color>  → coloured span (hex only — never raw HTML)
 *  &ParamN& / {N}         → value at `level`
 *  ##Keyword#id#          → keyword with tooltip
 *  \u000b / \n            → line break
 */
export function RichText({
  text,
  params,
  level = 1,
  keywords,
}: {
  text?: string;
  params?: Params;
  level?: number;
  keywords?: Record<string, string>;
}) {
  if (!text) return null;
  const sub = (s: string) => s.replace(/&Param(\d+)&|\{(\d+)\}/g, (_, a, b) => paramValue(params, Number(a || b), level));

  const out: ReactNode[] = [];
  let key = 0;
  const pushInline = (s: string, color?: string) => {
    const lines = sub(s).split(/\u000b|\n/);
    lines.forEach((line, li) => {
      if (li > 0) out.push(<br key={key++} />);
      // keywords
      const parts = line.split(/##([^#]+)#\d+#/);
      parts.forEach((part, pi) => {
        if (!part) return;
        if (pi % 2 === 1) {
          const tip = keywords?.[part.split(':')[0].trim()] ?? keywords?.[part];
          out.push(
            <span key={key++} className="kw" title={tip ? plain(tip) : undefined} style={color ? { color } : undefined}>
              {part}
            </span>,
          );
        } else if (color) {
          out.push(
            <span key={key++} className="hl" style={{ color }}>
              {part}
            </span>,
          );
        } else out.push(<Fragment key={key++}>{part}</Fragment>);
      });
    });
  };

  const re = /<color=([^>]+)>([\s\S]*?)<\/color>/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) pushInline(text.slice(last, m.index));
    pushInline(m[2], COLOR_RE.test(m[1]) ? m[1] : undefined);
    last = m.index + m[0].length;
  }
  if (last < text.length) pushInline(text.slice(last));
  return <>{out}</>;
}

export function fmtNum(n?: number | string): string {
  if (n == null || n === '') return '—';
  const v = typeof n === 'string' ? Number(n) : n;
  return Number.isFinite(v) ? v.toLocaleString('en-US') : String(n);
}

export function fmtDate(iso?: string, withTime = false): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });
}

export function relTime(target: number, now = Date.now()): string {
  const diff = target - now;
  const abs = Math.abs(diff);
  const d = Math.floor(abs / 864e5);
  const h = Math.floor((abs % 864e5) / 36e5);
  const m = Math.floor((abs % 36e5) / 6e4);
  const s = d > 0 ? `${d}d ${h}h` : h > 0 ? `${h}h ${m}m` : `${m}m`;
  return diff >= 0 ? `in ${s}` : `${s} ago`;
}

export function slug(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
