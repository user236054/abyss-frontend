import { useEffect, useRef } from 'react';

export default function HoldButton({ disabled, onComplete, children, label }) {
  const buttonRef = useRef(null);
  const frameRef = useRef(0);
  const startedRef = useRef(0);
  const holdingRef = useRef(false);
  const completeRef = useRef(onComplete);

  useEffect(() => {
    completeRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => () => cancelAnimationFrame(frameRef.current), []);

  function stop() {
    holdingRef.current = false;
    cancelAnimationFrame(frameRef.current);
    if (buttonRef.current) {
      buttonRef.current.style.setProperty('--hold-progress', '0%');
      buttonRef.current.classList.remove('holding');
    }
  }

  function advance(now) {
    if (!holdingRef.current || !buttonRef.current) return;
    const progress = Math.min(1, (now - startedRef.current) / 1100);
    buttonRef.current.style.setProperty('--hold-progress', `${(progress * 100).toFixed(1)}%`);
    if (progress === 1) {
      holdingRef.current = false;
      buttonRef.current.classList.remove('holding');
      completeRef.current();
      return;
    }
    frameRef.current = requestAnimationFrame(advance);
  }

  function start(event) {
    if (disabled || (event.type === 'pointerdown' && event.button !== 0)) return;
    if (event.type === 'pointerdown') {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      completeRef.current();
      return;
    }
    holdingRef.current = true;
    startedRef.current = performance.now();
    buttonRef.current?.classList.add('holding');
    frameRef.current = requestAnimationFrame(advance);
  }

  return (
    <button
      ref={buttonRef}
      className="hold-button"
      type="button"
      disabled={disabled}
      aria-label={label}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      onBlur={stop}
      onKeyDown={(event) => {
        if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) {
          event.preventDefault();
          start(event);
        }
      }}
      onKeyUp={stop}
      onContextMenu={(event) => event.preventDefault()}
    >
      <span className="hold-progress" aria-hidden="true" />
      <span className="hold-label">{children}</span>
    </button>
  );
}
