import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Modal from './components/Modal';
import { FRAMES, PresentationBar } from './components/Presentation';
import StepDrawer from './components/StepDrawer';
import TopBar, { BottomBar, Footer } from './components/TopBar';
import { Ctx } from './context';
import { data, personaFromSlug } from './data/selectors';
import { KEYS, readStore, useRoute, writeStore } from './lib';
import HowToRead from './views/HowToRead';
import Journey from './views/Journey';
import RolePage from './views/RolePage';
import Start from './views/Start';

const KNOWN = new Set(['start', 'journey', 'how']);

export default function App() {
  const route = useRoute();
  const [drawer, setDrawer] = useState<string | null>(null);
  const [deeper, setDeeper] = useState<string | null>(null);
  const [presenting, setPresenting] = useState(false);
  const [frame, setFrame] = useState(0);
  const wentFull = useRef(false);

  const name = route.name;
  const p = route.params;
  const persona = name.startsWith('role-') ? personaFromSlug(name.slice(5)) : undefined;

  // first visit: remembered role, else Start. Links to removed views land on Start.
  useEffect(() => {
    if (name && (KNOWN.has(name) || persona)) return;
    const r = readStore(KEYS.role);
    const target = !name && r && personaFromSlug(r) ? `#role-${r}` : '#start';
    history.replaceState(null, '', target);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  }, [name, persona]);

  // remember the role whenever a role page opens
  useEffect(() => {
    if (persona && !presenting) writeStore(KEYS.role, name.slice(5));
  }, [persona, name, presenting]);

  // new view: close overlays, go to top
  const lastName = useRef(name);
  useEffect(() => {
    if (lastName.current !== name) {
      if (!p.get('step')) setDrawer(null);
      window.scrollTo(0, 0);
      lastName.current = name;
    }
  }, [name, p]);

  const openStep = useCallback((id: string) => setDrawer(id), []);
  const openDeeper = useCallback((sid: string) => setDeeper(sid), []);

  // presentation mode
  const showFrame = useCallback((i: number) => {
    const n = Math.max(0, Math.min(FRAMES.length - 1, i));
    setFrame(n);
    setDrawer(null);
    window.location.hash = `#${FRAMES[n].hash}`;
  }, []);
  const startPresenting = useCallback(() => {
    setPresenting(true);
    document.documentElement.classList.add('present');
    try {
      const el = document.documentElement;
      if (el.requestFullscreen && !document.fullscreenElement) {
        el.requestFullscreen().then(() => (wentFull.current = true)).catch(() => {});
      }
    } catch {
      /* fullscreen not allowed: carry on in the window */
    }
    showFrame(0);
  }, [showFrame]);
  const stopPresenting = useCallback(() => {
    setPresenting(false);
    document.documentElement.classList.remove('present');
    try {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    } catch {
      /* ignore */
    }
    wentFull.current = false;
  }, []);

  useEffect(() => {
    const onFs = () => {
      if (!document.fullscreenElement && wentFull.current) stopPresenting();
    };
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, [stopPresenting]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
      if (typing) return;
      if (!presenting) {
        if ((e.key === 'p' || e.key === 'P') && !e.metaKey && !e.ctrlKey && !e.altKey) startPresenting();
        return;
      }
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
        e.preventDefault();
        showFrame(frame + 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        showFrame(frame - 1);
      } else if (e.key === 'Escape') {
        stopPresenting();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [presenting, frame, showFrame, startPresenting, stopPresenting]);

  let view;
  if (name === 'journey') view = <Journey stageParam={p.get('stage')} stepParam={p.get('step')} />;
  else if (name === 'how') view = <HowToRead />;
  else if (persona) view = <RolePage persona={persona} openParam={p.get('open')} modeParam={p.get('mode')} />;
  else view = <Start />;

  const ctx = useMemo(() => ({ openStep, openDeeper, presenting }), [openStep, openDeeper, presenting]);

  return (
    <Ctx.Provider value={ctx}>
      <div className="flex min-h-screen flex-col pb-[calc(58px+env(safe-area-inset-bottom,0px))] md:pb-0">
        {!presenting && <TopBar route={name} onPresent={startPresenting} />}
        <main className="flex-1 pb-8" key={persona ? persona.id : name}>
          {view}
        </main>
        <Footer />
      </div>
      {!presenting && <BottomBar route={name} />}
      {drawer && <StepDrawer stepId={drawer} onClose={() => setDrawer(null)} onOpen={setDrawer} />}
      {deeper && (
        <Modal title={`Go deeper: ${data.deeperLinks[deeper]}`} onClose={() => setDeeper(null)}>
          <p className="text-[16px] text-ink">Detail to be added. Owner to supply.</p>
        </Modal>
      )}
      {presenting && <PresentationBar index={frame} onPrev={() => showFrame(frame - 1)} onNext={() => showFrame(frame + 1)} onExit={stopPresenting} />}
    </Ctx.Provider>
  );
}
