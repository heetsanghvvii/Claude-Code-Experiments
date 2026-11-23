import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import LegendButton from './components/Legend';
import Modal from './components/Modal';
import { FRAMES, PresentationBar } from './components/Presentation';
import StepDrawer from './components/StepDrawer';
import TopBar, { Footer, PROCESS_VIEWS } from './components/TopBar';
import { Ctx } from './context';
import { data, personaFromSlug } from './data/selectors';
import { KEYS, readStore, useRoute, useStoredFlag } from './lib';
import Contractors from './views/Contractors';
import Cutaway from './views/Cutaway';
import Decisions from './views/Decisions';
import Dispatcher from './views/Dispatcher';
import Gaps from './views/Gaps';
import HowToRead from './views/HowToRead';
import Journey from './views/Journey';
import Overview from './views/Overview';
import RolePage from './views/RolePage';
import Rules from './views/Rules';
import Start from './views/Start';

export default function App() {
  const route = useRoute();
  const [issues, setIssues] = useStoredFlag(KEYS.issues, false);
  const [drawer, setDrawer] = useState<string | null>(null);
  const [deeper, setDeeper] = useState<string | null>(null);
  const [presenting, setPresenting] = useState(false);
  const [frame, setFrame] = useState(0);
  const wentFull = useRef(false);

  // first visit: remembered role, else Start
  useEffect(() => {
    if (route.name) return;
    const r = readStore(KEYS.role);
    const target = r && personaFromSlug(r) ? `#role-${r}` : '#start';
    history.replaceState(null, '', target);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  }, [route.name]);

  // new view: close overlays, go to top
  const lastName = useRef(route.name);
  useEffect(() => {
    if (lastName.current !== route.name) {
      if (!route.params.get('step')) setDrawer(null);
      window.scrollTo(0, 0);
      lastName.current = route.name;
    }
  }, [route.name, route.params]);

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

  const name = route.name;
  const p = route.params;
  const persona = name.startsWith('role-') ? personaFromSlug(name.slice(5)) : undefined;
  const roleArea = name === 'start' || !!persona || name === '';
  const processArea = PROCESS_VIEWS.some((v) => v.id === name);
  const issuesShown = persona ? (p.get('issues') === '1' ? true : p.get('issues') === '0' ? false : issues) : false;

  let view;
  switch (name) {
    case 'overview':
      view = <Overview focus={p.get('focus')} />;
      break;
    case 'journey':
      view = <Journey stageParam={p.get('stage')} stepParam={p.get('step')} />;
      break;
    case 'cutaway':
      view = <Cutaway />;
      break;
    case 'gaps':
      view = <Gaps focus={p.get('focus')} />;
      break;
    case 'decisions':
      view = <Decisions focus={p.get('focus')} />;
      break;
    case 'rules':
      view = <Rules />;
      break;
    case 'contractors':
      view = <Contractors />;
      break;
    case 'dispatcher':
      view = <Dispatcher />;
      break;
    case 'how':
      view = <HowToRead />;
      break;
    default:
      view = persona ? <RolePage persona={persona} openParam={p.get('open')} issuesParam={p.get('issues')} /> : <Start />;
  }

  const ctx = useMemo(() => ({ issues, setIssues, openStep, openDeeper, presenting }), [issues, setIssues, openStep, openDeeper, presenting]);

  return (
    <Ctx.Provider value={ctx}>
      <div className="flex min-h-screen flex-col">
        {!presenting && <TopBar route={name} roleArea={roleArea} issues={issuesShown} onPresent={startPresenting} />}
        <main className="flex-1 pb-8" key={persona ? persona.id : name}>
          {view}
        </main>
        <Footer />
      </div>
      {(processArea || (persona && issuesShown)) && !presenting && <LegendButton />}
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
