/**
 * Small, safe Markdown renderer for community build files.
 * Builds React elements directly (no innerHTML), and understands StellaDB's
 * inline tokens: pot[Name, lv], disc[Name, dupe], skill[Name], asset[path], youtube[id],
 * and colour tags red[…] etc.
 */
import { Fragment, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { img } from '../lib/assets';
import type { Disc, Trekker } from '../lib/types';

export interface MdContext {
  trekkers: Trekker[];
  discs: Disc[];
}

const ASSET_BASE = 'https://raw.githubusercontent.com/AutumnVN/ssassets/refs/heads/main/export/assets/assetbundles';
const COLORS: Record<string, string> = { red: 'var(--bad)', orange: 'var(--warn)', yellow: 'var(--lux)', green: 'var(--good)', blue: 'var(--aqua)', indigo: 'var(--accent-2)', purple: 'var(--umbra)', brown: 'var(--terra)' };

function findPotential(name: string, ctx: MdContext) {
  for (const t of ctx.trekkers) {
    for (const list of Object.values(t.potential)) {
      const p = list?.find((x) => x.name === name);
      if (p) return { p, t };
    }
  }
  return null;
}

function findSkill(name: string, ctx: MdContext) {
  for (const t of ctx.trekkers) {
    for (const s of [t.normalAtk, t.skill, t.supportSkill, t.ultimate]) if (s?.name === name) return { s, t };
  }
  return null;
}

let k = 0;
function inline(text: string, ctx: MdContext): ReactNode[] {
  const out: ReactNode[] = [];
  const re =
    /(pot|disc|skill|asset|youtube)\[([^\]]*)\]|(red|orange|yellow|green|blue|indigo|purple|brown)\[([^\]]*)\]|\*\*([^*]+)\*\*|\*([^*\s][^*]*?)\*|`([^`]+)`|\[([^\]]+)\]\((https?:[^)\s]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    last = m.index + m[0].length;
    const [, tok, arg, color, colored, bold, em, code, label, href] = m;
    if (tok) {
      const [name, extra] = arg.split(',').map((s) => s.trim());
      if (tok === 'pot') {
        const hit = findPotential(name, ctx);
        out.push(
          <span className="token" key={k++} title={hit ? `${hit.t.name} potential` : undefined}>
            {hit && <img src={img.potential(hit.p.id)} alt="" loading="lazy" />}
            {name}
            {extra && <b>{extra}</b>}
          </span>,
        );
      } else if (tok === 'disc') {
        const d = ctx.discs.find((x) => x.name.toLowerCase() === name.toLowerCase());
        const body = (
          <>
            {d && <img src={img.disc(d.id)} alt="" loading="lazy" />}
            {name}
            {extra && <b>{extra === '6' ? 'C6' : `C${extra}`}</b>}
          </>
        );
        out.push(
          d ? (
            <Link className="token" key={k++} to={`/discs/${d.id}`}>
              {body}
            </Link>
          ) : (
            <span className="token" key={k++}>
              {body}
            </span>
          ),
        );
      } else if (tok === 'skill') {
        const hit = findSkill(name, ctx);
        out.push(
          <span className="token" key={k++}>
            {hit?.s.icon && <img src={img.skill(hit.s.icon)} alt="" loading="lazy" />}
            {name}
          </span>,
        );
      } else if (tok === 'asset' && /^[\w/.-]+$/.test(name)) {
        out.push(<img className="asset" key={k++} src={`${ASSET_BASE}/${name}${/\.\w+$/.test(name) ? '' : '.webp'}`} alt="" loading="lazy" />);
      } else if (tok === 'youtube' && /^[\w-]{11}$/.test(name)) {
        out.push(
          <iframe key={k++} className="yt" src={`https://www.youtube-nocookie.com/embed/${name}`} title="YouTube video" allowFullScreen loading="lazy" />,
        );
      }
    } else if (color) out.push(<span key={k++} style={{ color: COLORS[color] }}>{inline(colored, ctx)}</span>);
    else if (bold) out.push(<strong key={k++}>{inline(bold, ctx)}</strong>);
    else if (em) out.push(<em key={k++}>{inline(em, ctx)}</em>);
    else if (code) out.push(<code key={k++}>{code}</code>);
    else if (label) out.push(<a key={k++} href={href} target="_blank" rel="noreferrer">{label}</a>);
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Markdown({ source, ctx }: { source: string; ctx: MdContext }) {
  const lines = source.replace(/\r/g, '').split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    const h = line.match(/^(#{1,4})\s+(.*)$/);
    if (h) {
      const level = h[1].length;
      const Tag = (`h${Math.min(level, 4)}`) as 'h1';
      blocks.push(<Tag key={k++}>{inline(h[2], ctx)}</Tag>);
      i++;
      continue;
    }
    // table: consecutive lines containing '|'
    if (line.includes('|') && !/^\s*[-*•]/.test(line)) {
      const rows: string[] = [];
      while (i < lines.length && lines[i].includes('|')) rows.push(lines[i++]);
      const cells = rows.filter((r) => !/^\s*\|?\s*:?-{2,}/.test(r)).map((r) => r.replace(/^\s*\||\|\s*$/g, '').split('|').map((c) => c.trim()));
      const [head, ...body] = cells;
      blocks.push(
        <div key={k++} style={{ overflowX: 'auto' }}>
          <table>
            <thead><tr>{head.map((c, j) => <th key={j}>{inline(c, ctx)}</th>)}</tr></thead>
            <tbody>{body.map((r, ri) => <tr key={ri}>{head.map((_, j) => <td key={j}>{inline(r[j] || '', ctx)}</td>)}</tr>)}</tbody>
          </table>
        </div>,
      );
      continue;
    }
    if (/^\s*([-*•]|\d+\.)\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*([-*•]|\d+\.)\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*([-*•]|\d+\.)\s+/, ''));
      blocks.push(<ul key={k++}>{items.map((it, j) => <li key={j}>{inline(it, ctx)}</li>)}</ul>);
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^#{1,4}\s/.test(lines[i]) && !(lines[i].includes('|') && !/^\s*[-*•]/.test(lines[i])) && !/^\s*([-*•]|\d+\.)\s+/.test(lines[i])) para.push(lines[i++]);
    blocks.push(
      <p key={k++}>
        {para.map((p, j) => (
          <Fragment key={j}>
            {j > 0 && <br />}
            {inline(p, ctx)}
          </Fragment>
        ))}
      </p>,
    );
  }
  return <div className="prose">{blocks}</div>;
}
