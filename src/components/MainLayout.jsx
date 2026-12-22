import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import wallImage from '../assets/images/mur-ames.webp';
import Icon from './Icons.jsx';
import Raven from './Raven.jsx';

const navigation = [
  ['/veillee', 'la veillée'],
  ['/inhumer', 'inhumer'],
  ['/sceller', 's’enterrer'],
  ['/obole', 'l’obole'],
  // ['/puits', 'le puits'],
  ['/sceau', 'ton âme'],
  ['/lexique', 'lexique'],
];

function storedPreference(key, fallback) {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

function playNote(context, type, frequency, duration, gain) {
  const startedAt = context.currentTime;
  const oscillator = context.createOscillator();
  const volume = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, startedAt);
  oscillator.frequency.exponentialRampToValueAtTime(frequency * 1.9, startedAt + 0.09);
  volume.gain.setValueAtTime(gain, startedAt);
  volume.gain.exponentialRampToValueAtTime(0.0001, startedAt + duration);
  oscillator.connect(volume);
  volume.connect(context.destination);
  oscillator.start(startedAt);
  oscillator.stop(startedAt + duration + 0.02);
}

export default function MainLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [theme, setTheme] = useState(() => storedPreference('charnier-theme', 'nuit'));
  const [ravenEnabled, setRavenEnabled] = useState(() => storedPreference('charnier-corbeau', 'on') !== 'off');
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [soundError, setSoundError] = useState('');
  const [helpOpen, setHelpOpen] = useState(false);
  const [lightning, setLightning] = useState(false);
  const [lightningX, setLightningX] = useState(78);
  const audioContext = useRef(null);
  const soundTimeout = useRef(0);
  const soundAttempt = useRef(0);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('charnier-theme', theme);
    } catch {
      return;
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem('charnier-corbeau', ravenEnabled ? 'on' : 'off');
    } catch {
      return;
    }
  }, [ravenEnabled]);

  useEffect(() => {
    let flashTimeout;
    let nextFlashTimeout;
    function flash() {
      setLightningX(Math.random() < 0.5 ? 24 + Math.random() * 6 : 74 + Math.random() * 8);
      setLightning(true);
      flashTimeout = window.setTimeout(() => setLightning(false), 800);
      nextFlashTimeout = window.setTimeout(flash, 14000 + Math.random() * 18000);
    }
    nextFlashTimeout = window.setTimeout(flash, 6000);
    return () => {
      window.clearTimeout(flashTimeout);
      window.clearTimeout(nextFlashTimeout);
    };
  }, []);

  useEffect(() => () => {
    window.clearTimeout(soundTimeout.current);
    if (audioContext.current && audioContext.current.state !== 'closed') {
      void audioContext.current.close();
    }
  }, []);

  useEffect(() => {
    function handleHelpKeys(event) {
      const target = event.target;
      const isEditing = target instanceof HTMLElement
        && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
      if (isEditing || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === '?' && !event.repeat) {
        event.preventDefault();
        setHelpOpen((value) => !value);
      }
      if (event.key === 'Escape') setHelpOpen(false);
      if (/^[1-7]$/.test(event.key)) {
        event.preventDefault();
        navigate(navigation[Number(event.key) - 1][0]);
      }
      if (event.key === '/' && location.pathname !== '/veillee') {
        event.preventDefault();
        navigate('/veillee');
        window.setTimeout(() => {
          document.querySelector('#topic-search')?.focus();
          document.querySelector('#topic-search')?.select();
        }, 0);
      }
      if (event.key.toLowerCase() === 't') setTheme((value) => (value === 'jour' ? 'nuit' : 'jour'));
      if (event.key.toLowerCase() === 'c') setRavenEnabled((value) => !value);
    }

    window.addEventListener('keydown', handleHelpKeys);
    return () => window.removeEventListener('keydown', handleHelpKeys);
  }, [location.pathname, navigate]);

  async function toggleSound() {
    if (soundEnabled) {
      soundAttempt.current += 1;
      window.clearTimeout(soundTimeout.current);
      setSoundEnabled(false);
      return;
    }
    const attempt = soundAttempt.current + 1;
    soundAttempt.current = attempt;
    try {
      const AudioContextConstructor = window.AudioContext;
      if (!AudioContextConstructor) throw new Error('Ce navigateur ne prend pas en charge la synthèse audio.');
      audioContext.current ??= new AudioContextConstructor();
      await audioContext.current.resume();
      if (attempt !== soundAttempt.current) return;
      setSoundError('');
      setSoundEnabled(true);
      playNote(audioContext.current, 'sine', 520 + Math.random() * 380, 0.14, 0.05);
      function nextDroplet() {
        if (attempt !== soundAttempt.current || !audioContext.current) return;
        playNote(audioContext.current, 'sine', 520 + Math.random() * 380, 0.14, 0.05);
        soundTimeout.current = window.setTimeout(nextDroplet, 2400 + Math.random() * 5200);
      }
      soundTimeout.current = window.setTimeout(nextDroplet, 2400 + Math.random() * 5200);
    } catch (error) {
      setSoundEnabled(false);
      setSoundError(error.message || 'Impossible d’activer le son ambiant.');
      window.clearTimeout(soundTimeout.current);
      console.error('Impossible d’activer le son ambiant.', error);
    }
  }

  return (
    <div className="main-site">
      {location.pathname !== '/veillee' && <div className="bruit" aria-hidden="true" />}
      <aside className="side-controls" role="group" aria-label="Contrôles du site">
        <button
          className="hud-b"
          type="button"
          onClick={() => setTheme((value) => (value === 'jour' ? 'nuit' : 'jour'))}
          aria-label={`Passer en mode ${theme === 'jour' ? 'nuit' : 'jour'}`}
          title={`Passer en mode ${theme === 'jour' ? 'nuit' : 'jour'}`}
        >
          <Icon name={theme === 'jour' ? 'moon' : 'sun'} />
        </button>
        <button
          className="hud-b hud-b-raven"
          type="button"
          onClick={() => setRavenEnabled((value) => !value)}
          aria-pressed={ravenEnabled}
          aria-label="Activer ou désactiver le corbeau"
          title="Activer ou désactiver le corbeau"
        >
          <Icon name="raven" />
        </button>
        <button
          className="hud-b hud-b-help"
          type="button"
          onClick={() => setHelpOpen((value) => !value)}
          aria-label="Raccourcis clavier"
          aria-expanded={helpOpen}
          aria-controls="aide-clavier"
          title="Raccourcis clavier (?)"
        >
          ?
        </button>
        <button
          className="hud-b"
          type="button"
          onClick={toggleSound}
          aria-pressed={soundEnabled}
          aria-label="Activer ou couper le son"
          title={soundEnabled ? 'Couper le son' : 'Activer le son ambiant'}
        >
          <Icon name="sound" />
        </button>
        {soundError && <span className="sound-error" role="status">{soundError}</span>}
      </aside>
      {helpOpen && (
        <section className="aide-clavier on" id="aide-clavier" role="dialog" aria-label="Raccourcis clavier">
          <h3>Au clavier</h3>
          <dl>
            <dt><kbd>/</kbd></dt><dd>chercher une fosse</dd>
            <dt><kbd>h</kbd></dt><dd>exhumer une fosse au hasard</dd>
            <dt><kbd>g</kbd></dt><dd>voir les pierres gardées</dd>
            <dt><kbd>1</kbd> à <kbd>7</kbd></dt><dd>aller à une page du menu</dd>
            <dt><kbd>t</kbd></dt><dd>jour ou nuit</dd>
            <dt><kbd>c</kbd></dt><dd>réveiller ou congédier le corbeau</dd>
            <dt><kbd>?</kbd></dt><dd>ce panneau</dd>
          </dl>
          <p>Échap pour refermer.</p>
        </section>
      )}
      <header className="page main-header">
        <div className="marque">
          <Link className="logo" to="/veillee">
            HiveQG
          </Link>
          <p className="devise">
            Forum francophone libre sans modération &amp; censure
            <br />
            Anonymat garanti!
          </p>
        </div>
        <nav aria-label="Principal">
          {navigation.map(([to, label]) => (
            <NavLink className={({ isActive }) => (isActive ? 'on' : '')} key={to} to={to}>
              {label}
            </NavLink>
          ))}
        </nav>
      </header>
      {location.pathname === '/veillee' && (
        <div className="page veillee-cta">
          <Link className="btn" to="/inhumer">
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M12 5v14M5 12h14" />
            </svg>
            Créer un sujet
          </Link>
        </div>
      )}
      <main className="page main-content">
        <Outlet />
      </main>
      <footer className="mur" aria-label="Le mur des âmes">
        <img src={wallImage} alt="Les âmes du charnier veillent sous l’orage." />
        <div className="brume" aria-hidden="true" />
        <div className={`eclair ${lightning ? 'on' : ''}`} style={{ '--ex': `${lightningX}%` }} aria-hidden="true" />
      </footer>
      <Raven enabled={ravenEnabled} />
    </div>
  );
}
