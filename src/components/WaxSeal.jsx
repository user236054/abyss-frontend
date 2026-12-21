import { useEffect, useRef } from 'react';

const HOLD_MS = 1100;
const RELEASE_MS = 500;

/**
 * Sceau de cire : on le maintient pour valider. Le tour se remplit pendant l'appui,
 * se vide si on relâche trop tôt, puis `onComplete` est appelé une fois plein.
 * Si `onComplete` échoue (sealed reste false, busy repasse à false), le sceau se vide.
 */
export default function WaxSeal({ disabled, sealed, busy, onComplete, onHoldChange, label }) {
  const buttonRef = useRef(null);
  const state = useRef({ t: 0, holding: false, raf: 0, last: 0, done: false });
  const completeRef = useRef(onComplete);
  const holdChangeRef = useRef(onHoldChange);

  useEffect(() => {
    completeRef.current = onComplete;
    holdChangeRef.current = onHoldChange;
  });

  function paint() {
    buttonRef.current?.style.setProperty('--t', state.current.t.toFixed(3));
  }

  function setHolding(value) {
    state.current.holding = value;
    buttonRef.current?.classList.toggle('presse', value);
    holdChangeRef.current?.(value);
  }

  function step(now) {
    const s = state.current;
    const dt = now - s.last;
    s.last = now;
    s.t = s.holding ? Math.min(1, s.t + dt / HOLD_MS) : Math.max(0, s.t - dt / RELEASE_MS);
    paint();
    if (s.t >= 1) {
      s.raf = 0;
      s.done = true;
      setHolding(false);
      completeRef.current();
      return;
    }
    s.raf = s.holding || s.t > 0 ? requestAnimationFrame(step) : 0;
  }

  function run() {
    const s = state.current;
    if (s.raf) return;
    s.last = performance.now();
    s.raf = requestAnimationFrame(step);
  }

  function start() {
    const s = state.current;
    if (disabled || sealed || busy || s.done) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      s.t = 1;
      s.done = true;
      paint();
      completeRef.current();
      return;
    }
    setHolding(true);
    run();
  }

  function stop() {
    if (state.current.holding) setHolding(false);
  }

  // L'inscription a échoué : on vide le sceau pour pouvoir recommencer.
  useEffect(() => {
    const s = state.current;
    if (s.done && !sealed && !busy) {
      s.done = false;
      run();
    }
    // run() ne dépend que de refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sealed, busy]);

  useEffect(() => () => cancelAnimationFrame(state.current.raf), []);

  return (
    <button
      ref={buttonRef}
      type="button"
      className="cire"
      disabled={disabled}
      aria-label={label}
      onPointerDown={(event) => {
        if (event.button) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        start();
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      onBlur={stop}
      onKeyDown={(event) => {
        if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) {
          event.preventDefault();
          start();
        }
      }}
      onKeyUp={stop}
      onContextMenu={(event) => event.preventDefault()}
    >
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <path
          className="pate"
          d="M60 9c12-3 20 6 30 10 12 4 19 13 19 25 1 10 6 19-1 29-6 9-5 21-16 27-9 5-17 13-30 11-11-2-23 2-31-7-7-8-19-11-20-24-1-10-8-20-2-31 5-9 3-21 15-28 10-5 21-15 36-12Z"
        />
        <circle className="tour" pathLength="1" cx="60" cy="60" r="41" />
        <path className="mc" d="M60 32v56M42 49h36M50 88h20" />
      </svg>
    </button>
  );
}
