export default function Icon({ name, className = '' }) {
  const common = {
    className: `icon ${className}`.trim(),
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  };

  if (name === 'search') {
    return (
      <svg {...common}>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m15.5 15.5 5.5 5.5" />
      </svg>
    );
  }

  if (name === 'eye') {
    return (
      <svg {...common}>
        <path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Z" />
        <circle cx="12" cy="12" r="2.5" />
      </svg>
    );
  }

  if (name === 'moon') {
    return (
      <svg {...common}>
        <path d="M20.2 15.3A8.5 8.5 0 0 1 8.7 3.8 8.5 8.5 0 1 0 20.2 15.3Z" />
      </svg>
    );
  }

  if (name === 'sun') {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
      </svg>
    );
  }

  if (name === 'sound') {
    return (
      <svg {...common}>
        <path d="M4 10v4h3l4 3V7l-4 3H4Z" />
        <path d="M15 9.5a4 4 0 0 1 0 5m2.5-7.5a7.5 7.5 0 0 1 0 10" />
      </svg>
    );
  }

  if (name === 'copy') {
    return (
      <svg {...common}>
        <rect x="9" y="9" width="11" height="11" rx="2" />
        <path d="M5 15V6a2 2 0 0 1 2-2h9" />
      </svg>
    );
  }

  if (name === 'raven') {
    return (
      <svg
        className={`icon ${className}`.trim()}
        viewBox="0 0 64 64"
        fill="currentColor"
        aria-hidden="true"
      >
        <path fillRule="evenodd" d="M3 20C8 14 14 12 20 13C24 8 34 8 37 15C39 19 39 21 42 23C50 28 54 35 55 43L63 57L56 55L57 61L45 48C37 50 28 46 24 39C21 35 21 31 22 28L17 29L20 25.5L15 25L20 22C14 22 8 20 3 20ZM27 14.5a2 2 0 1 0 .1 0ZM31 28C40 30 47 37 50 46C43 40 36 35 31 28Z" />
        <path
          fill="none"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M33 47L31 56L25 58M31 56L34 59M41 49L41 56L36 59M41 56L45 58"
        />
      </svg>
    );
  }

  if (name === 'check') {
    return (
      <svg {...common}>
        <path d="m5 12.5 4.5 4.5L19 7.5" />
      </svg>
    );
  }

  return (
    <svg {...common}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}
