import { useRef, useState } from 'react';

export const systems = [
  ['linux', 'Linux'],
  ['macos', 'macOS'],
  ['windows', 'Windows'],
];

export function detectSystem() {
  if (/Windows/i.test(navigator.userAgent)) return 'windows';
  if (/Mac/i.test(navigator.userAgent)) return 'macos';
  return 'linux';
}

export function commandFor(system, name, kind, challenge = '') {
  const accountName = name.trim() || (kind === 'sign' ? 'charnier' : 'abyss');
  if (kind === 'install') {
    if (system === 'windows') return 'winget install GnuPG.Gpg4win';
    if (system === 'macos') return 'brew install gnupg';
    return 'sudo apt update && sudo apt install -y gnupg';
  }
  if (kind === 'generate') {
    return `gpg --quick-generate-key "${accountName}" ed25519 sign 2y`;
  }
  if (kind === 'sign') {
    const command = system === 'windows'
      ? `'${challenge}' | gpg --local-user ${accountName} --clearsign`
      : `printf '%s\\n' '${challenge}' | gpg --local-user ${accountName} --clearsign`;
    return system === 'macos' ? `${command} | pbcopy` : command;
  }
  const exportCommand = `gpg --armor --export "${accountName}"`;
  if (system === 'windows') return `${exportCommand} | Set-Clipboard`;
  if (system === 'macos') return `${exportCommand} | pbcopy`;
  return exportCommand;
}

function helpFor(system, kind) {
  if (kind === 'install') {
    return system === 'windows'
      // ? 'Dans PowerShell. Rouvre la fenêtre après.'
      // : 'Passe cette étape si « gpg --version » répond déjà.';
  }
  // if (kind === 'generate') return 'gpg va te demander une phrase de passe. Prends-la longue.';
  if (kind === 'sign') {
    return system === 'macos'
      // ? 'La signature arrive dans ton presse-papier. Colle-la dans « La pièce scellée ».'
      // : 'Colle tout ce qui s’affiche dans « La pièce scellée ».';
  }
  return system === 'linux'
    // ? 'Copie le bloc qui s’affiche, de BEGIN à END.'
    // : 'Elle part dans ton presse-papier.';
}

function CopyIcon({ done }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={done ? 2 : 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {done ? (
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      ) : (
        <>
          <rect x="9" y="9" width="11" height="11" rx="2" />
          <path d="M5 15V6a2 2 0 0 1 2-2h9" />
        </>
      )}
    </svg>
  );
}

/** Une carte de commande : onglets Linux / macOS / Windows, la commande, un bouton copier et une aide. */
export default function CommandCard({ kind, system, onSystemChange, name, challenge = '' }) {
  const [copied, setCopied] = useState(false);
  const codeRef = useRef(null);
  const timerRef = useRef(0);
  const command = commandFor(system, name, kind, challenge);

  async function copy() {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Pas d'accès au presse-papier : on sélectionne la commande pour que la personne la copie.
      if (codeRef.current) window.getSelection()?.selectAllChildren(codeRef.current);
    }
  }

  return (
    <div className={`cmd ${kind === 'sign' ? 'signing-command' : ''}`}>
      {kind === 'sign' && <h4>Signe la pièce</h4>}
      <div className="cmd-carte">
        <div className="cmd-bar">
          <div className="cmd-os" role="tablist" aria-label="Système d’exploitation">
            {systems.map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={system === value}
                onClick={() => onSystemChange(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className={`cmd-copie ${copied ? 'fait' : ''}`}
            title="Copier"
            aria-label="Copier la commande"
            onClick={copy}
          >
            <CopyIcon done={copied} />
          </button>
        </div>
        <pre>
          <code ref={codeRef}>{command}</code>
        </pre>
      </div>
      <p>{helpFor(system, kind)}</p>
    </div>
  );
}
