import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Loading } from './components/ui';

const Home = lazy(() => import('./pages/Home'));
const Trekkers = lazy(() => import('./pages/Trekkers'));
const TrekkerDetail = lazy(() => import('./pages/TrekkerDetail'));
const Discs = lazy(() => import('./pages/Discs'));
const DiscDetail = lazy(() => import('./pages/DiscDetail'));
const Emblems = lazy(() => import('./pages/Emblems'));
const Enemies = lazy(() => import('./pages/Enemies'));
const Monolith = lazy(() => import('./pages/Monolith'));
const Birthdays = lazy(() => import('./pages/Birthdays'));
const Banners = lazy(() => import('./pages/Banners'));
const Events = lazy(() => import('./pages/Events'));
const Raids = lazy(() => import('./pages/Combat').then((m) => ({ default: m.Raids })));
const Blitz = lazy(() => import('./pages/Combat').then((m) => ({ default: m.Blitz })));
const WorldBoss = lazy(() => import('./pages/Combat').then((m) => ({ default: m.WorldBoss })));
const Rankings = lazy(() => import('./pages/Rankings'));
const Builds = lazy(() => import('./pages/Builds'));
const BuildDetail = lazy(() => import('./pages/BuildDetail'));
const TeamBuilder = lazy(() => import('./pages/TeamBuilder'));
const Collection = lazy(() => import('./pages/Collection'));
const Affinity = lazy(() => import('./pages/Affinity'));
const Resources = lazy(() => import('./pages/Resources'));
const Changelog = lazy(() => import('./pages/Changelog'));
const About = lazy(() => import('./pages/About'));

export default function App() {
  return (
    <Layout>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/trekkers" element={<Trekkers />} />
          <Route path="/trekkers/:id" element={<TrekkerDetail />} />
          <Route path="/discs" element={<Discs />} />
          <Route path="/discs/:id" element={<DiscDetail />} />
          <Route path="/emblems" element={<Emblems />} />
          <Route path="/enemies" element={<Enemies />} />
          <Route path="/monolith" element={<Monolith />} />
          <Route path="/birthdays" element={<Birthdays />} />
          <Route path="/banners" element={<Banners />} />
          <Route path="/events" element={<Events />} />
          <Route path="/raids" element={<Raids />} />
          <Route path="/blitz" element={<Blitz />} />
          <Route path="/world-boss" element={<WorldBoss />} />
          <Route path="/rankings/:kind" element={<Rankings />} />
          <Route path="/builds" element={<Builds />} />
          <Route path="/builds/:id" element={<BuildDetail />} />
          <Route path="/builder" element={<TeamBuilder />} />
          <Route path="/collection" element={<Collection />} />
          <Route path="/affinity" element={<Affinity />} />
          <Route path="/resources" element={<Resources />} />
          <Route path="/changelog" element={<Changelog />} />
          <Route path="/about" element={<About />} />
          <Route path="*" element={<div className="empty">Page not found.</div>} />
        </Routes>
      </Suspense>
    </Layout>
  );
}
