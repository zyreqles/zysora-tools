import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom';
import { I } from './icons';
import { SITE } from '../config';
import { loadData } from '../lib/data';
import { img } from '../lib/assets';
import { Thumb } from './ui';
import type { Disc, Trekker } from '../lib/types';

type NavItem = { to: string; label: string; icon: keyof typeof I; badge?: string; desc?: string };
export const NAV: { group: string; items: NavItem[] }[] = [
  {
    group: 'Home',
    items: [{ to: '/', label: 'Dashboard', icon: 'home', desc: 'Events, banners, birthdays and reset timers' }],
  },
  {
    group: 'My Account',
    items: [
      { to: '/collection', label: 'My Collection', icon: 'check', badge: 'new', desc: 'Mark the trekkers and discs you own' },
      { to: '/builder', label: 'Team Builder', icon: 'team', badge: 'new', desc: 'Build a team and get recommendations for your main' },
    ],
  },
  {
    group: 'Library',
    items: [
      { to: '/trekkers', label: 'Trekkers', icon: 'users', desc: 'Skills, potentials, talents, stats and gifts' },
      { to: '/discs', label: 'Discs', icon: 'disc', desc: 'Melody, Harmony skills and support notes' },
      { to: '/emblems', label: 'Emblems', icon: 'medal', desc: 'Emblem stat pools and roll weights' },
      { to: '/enemies', label: 'Enemies', icon: 'skull', desc: 'Weaknesses, resistances and where to find them' },
      { to: '/monolith', label: 'Monolith', icon: 'tower', desc: 'Ascension difficulties and their bosses' },
      { to: '/birthdays', label: 'Birthdays', icon: 'cake', desc: 'Every trekker birthday' },
    ],
  },
  {
    group: 'Teams',
    items: [{ to: '/builds', label: 'Community Builds', icon: 'book', desc: 'Curated builds for every element' }],
  },
  {
    group: 'Schedule',
    items: [
      { to: '/banners', label: 'Banners', icon: 'sparkle', desc: 'Every character and disc banner' },
      { to: '/events', label: 'Events & Roadmap', icon: 'calendar', desc: 'Interactive timeline of events and banners' },
    ],
  },
  {
    group: 'Combat',
    items: [
      { to: '/raids', label: 'Raids', icon: 'swords', desc: 'Finale Echoing raid bosses and modifiers' },
      { to: '/rankings/raid', label: 'Raid Ranking', icon: 'trophy', desc: 'Top 100 players and team usage' },
      { to: '/blitz', label: 'Boss Blitz', icon: 'zap', desc: 'Boss Blitz bosses and mechanics' },
      { to: '/rankings/blitz', label: 'Blitz Ranking', icon: 'trophy', desc: 'Top 100 players and team usage' },
      { to: '/world-boss', label: 'World Boss', icon: 'globe', desc: 'World boss mechanics' },
    ],
  },
  {
    group: 'Calculators',
    items: [
      { to: '/affinity', label: 'Affinity', icon: 'heart', desc: 'Gifts needed to reach an affinity level' },
      { to: '/resources', label: 'Resources', icon: 'calc', desc: 'Level, promotion and skill upgrade costs' },
    ],
  },
  {
    group: 'Site',
    items: [
      { to: '/changelog', label: 'Changelog', icon: 'history' },
      { to: '/about', label: 'About & Credits', icon: 'info' },
    ],
  },
];

function useTheme() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'dark');
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('sc:theme', theme);
    } catch {
      /* ignore */
    }
  }, [theme]);
  return [theme, () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))] as const;
}

export function Layout({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('sc:collapsed') === '1');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [theme, toggleTheme] = useTheme();
  const loc = useLocation();

  useEffect(() => { setMobileOpen(false); }, [loc.pathname]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [loc.pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((o) => !o);
      }
      if (e.key === '/' && !(e.target as HTMLElement).matches('input,textarea,select')) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className={`app ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
      <a className="skip" href="#content">
        Skip to content
      </a>
      <aside className="sidebar" aria-label="Main navigation">
        <Link to="/" className="brand">
          <img src="./favicon.svg" alt="" />
          <div>
            {SITE.name}
            <small>{SITE.tagline}</small>
          </div>
        </Link>
        {NAV.map((g) => (
          <nav className="nav-group" key={g.group}>
            <span>{g.group}</span>
            {g.items.map((it) => {
              const Ic = I[it.icon];
              return (
                <NavLink key={it.to} to={it.to} end={it.to === '/'} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} title={collapsed ? it.label : undefined}>
                  <Ic />
                  <span>{it.label}</span>
                  {it.badge && <em className="new">{it.badge}</em>}
                </NavLink>
              );
            })}
          </nav>
        ))}
      </aside>
      <div className="main">
        <header className="topbar">
          <button className="btn ghost icon-btn" aria-label="Toggle sidebar" onClick={() => {
            if (window.innerWidth <= 900) setMobileOpen((o) => !o);
            else setCollapsed((c) => { localStorage.setItem('sc:collapsed', c ? '0' : '1'); return !c; });
          }}>
            {window.innerWidth <= 900 ? <I.menu width={18} /> : <I.sidebar width={18} />}
          </button>
          <button className="search-trigger" onClick={() => setSearchOpen(true)}>
            <I.search width={16} />
            <span>Search trekkers, discs, pages…</span>
            <kbd>⌘K</kbd>
          </button>
          <div className="spacer" />
          <button className="btn ghost icon-btn" onClick={toggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>
            {theme === 'dark' ? <I.sun width={18} /> : <I.moon width={18} />}
          </button>
        </header>
        <main id="content" className="content">
          {children}
        </main>
        <footer className="footer">
          <span>
            {SITE.name} v{SITE.version} · Fan-made, not affiliated with Yostar. Stella Sora and its assets © Yostar, Inc.
          </span>
          <Link to="/about">Credits</Link>
          {SITE.feedbackUrl && (
            <a href={SITE.feedbackUrl} target="_blank" rel="noreferrer">
              Feedback
            </a>
          )}
          {SITE.sourceUrl ? (
            <a href={SITE.sourceUrl} target="_blank" rel="noreferrer">
              Source (AGPL-3.0)
            </a>
          ) : (
            <span>AGPL-3.0</span>
          )}
        </footer>
      </div>
      {searchOpen && <SearchModal onClose={() => setSearchOpen(false)} />}
    </div>
  );
}

type Hit = { kind: string; label: string; to: string; image?: string; sub?: string; crop?: 'face' };

function SearchModal({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const [data, setData] = useState<{ trekkers: Trekker[]; discs: Disc[] } | null>(null);
  const nav = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    input.current?.focus();
    Promise.all([loadData('trekkers'), loadData('discs')]).then(([trekkers, discs]) => setData({ trekkers, discs }));
  }, []);

  const hits = useMemo<Hit[]>(() => {
    const s = q.trim().toLowerCase();
    const pages: Hit[] = NAV.flatMap((g) => g.items.map((it) => ({ kind: 'Page', label: it.label, to: it.to, sub: it.desc })));
    const all: Hit[] = [
      ...pages,
      ...(data?.trekkers || []).map((t) => ({ kind: 'Trekker', label: t.name, to: `/trekkers/${t.id}`, image: img.face(t.id), crop: 'face' as const, sub: `${t.element} · ${t.class}` })),
      ...(data?.discs || []).map((d) => ({ kind: 'Disc', label: d.name, to: `/discs/${d.id}`, image: img.disc(d.id), sub: `${d.element} · ${d.star}★` })),
    ];
    if (!s) return pages.slice(0, 12);
    return all
      .map((h) => {
        const l = h.label.toLowerCase();
        const score = l === s ? 0 : l.startsWith(s) ? 1 : l.includes(s) ? 2 : (h.sub || '').toLowerCase().includes(s) ? 3 : 9;
        return { h, score };
      })
      .filter((x) => x.score < 9)
      .sort((a, b) => a.score - b.score)
      .slice(0, 30)
      .map((x) => x.h);
  }, [q, data]);

  useEffect(() => { setSel(0); }, [q]);
  const go = (h?: Hit) => {
    if (!h) return;
    nav(h.to);
    onClose();
  };

  return (
    <div className="modal-back" onMouseDown={onClose}>
      <div className="modal" role="dialog" aria-label="Search" onMouseDown={(e) => e.stopPropagation()}>
        <header>
          <I.search width={18} />
          <input
            ref={input}
            value={q}
            placeholder="Search trekkers, discs, pages…"
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(s + 1, hits.length - 1)); }
              if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
              if (e.key === 'Enter') go(hits[sel]);
              if (e.key === 'Escape') onClose();
            }}
          />
          <kbd>esc</kbd>
        </header>
        <div className="body">
          {hits.length === 0 && <div className="empty">No matches</div>}
          {hits.map((h, i) => (
            <div key={h.kind + h.to} className={`result ${i === sel ? 'on' : ''}`} onMouseEnter={() => setSel(i)} onClick={() => go(h)}>
              {h.image ? <Thumb src={h.image} crop={h.crop} size={36} radius={8} /> : <span style={{ width: 36 }} />}
              <div>
                <div style={{ fontWeight: 600 }}>{h.label}</div>
                {h.sub && <div className="tiny faint">{h.sub}</div>}
              </div>
              <span className="kind">{h.kind}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
