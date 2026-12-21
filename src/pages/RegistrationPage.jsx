import { Link } from 'react-router-dom';
import KeyRegistrationForm from '../components/KeyRegistrationForm.jsx';
import CommandGuide from '../components/CommandGuide.jsx';
import WaxSeal from '../components/WaxSeal.jsx';
import { useKeyRegistration } from '../hooks/useKeyRegistration.js';

export default function RegistrationPage() {
  const { publicKey, setPublicKey, pending, error, result, submit } = useKeyRegistration();
  const hasKey = publicKey.trim().length > 0;
  const epitaph = result?.pseudo || '';
  const sealText = result
    ? 'tombe scellée, clé enregistrée'
    : pending
      ? 'inscription…'
      : hasKey
        ? 'clé reçue, la pierre attend la cire'
        : 'la pierre attend une clé';

  return (
    <section className="page-section registration-page">
      <h1 className="page-title">Se faire ensevelir</h1>
      <p className="page-lead">
        On ne te demandera ni ton nom ni ton adresse. Apporte une clé, le charnier gravera le reste.
      </p>
      <div className="tombe-grille">
        <div>
          <h2>Forge ta clé, chez toi</h2>
          <CommandGuide />
          <h2 className="apres">
            <label htmlFor="public-key">Puis dépose sa moitié publique</label>
          </h2>
          <KeyRegistrationForm
            publicKey={publicKey}
            setPublicKey={setPublicKey}
            pending={pending}
            error={error}
            result={result}
            submit={submit}
          />
        </div>
        <aside className="tombe">
          <div className={`dalle ${result ? 'grave' : ''}`}>
            <svg viewBox="0 0 320 400" aria-hidden="true">
              <path className="trait" pathLength="1" d="M28 392V152C26 68 84 14 160 12c78-1 134 55 132 142v238" />
              <path className="trait" pathLength="1" d="M44 392V156C43 80 92 31 160 29c69-1 117 48 116 128v235" />
              <path className="trait" pathLength="1" d="M4 393c70-4 236 3 312-1" />
              <path className="trait" pathLength="1" d="M160 52v38M146 66h28" />
              <path d="M246 104l-9 22 12 17-7 25M237 126l-15 9M62 330l14-20-5-19 11-16M50 381l5-25m8 25 9-33m7 33 1-19m168 19-7-29m16 29 3-37m8 37 9-22" />
            </svg>
            <div className="epi">
              <small>ci-gît</small>
              <strong className="grade">{epitaph}</strong>
              <span>{sealText}</span>
            </div>
          </div>
          <WaxSeal
            disabled={!hasKey || pending || Boolean(result)}
            sealed={Boolean(result)}
            busy={pending}
            onComplete={submit}
            label={result ? 'Tombe scellée' : 'Maintenir pour inscrire ta clé publique'}
          />
          <p className="cire-mot" aria-live="polite">
            {result ? 'scellé. Bienvenue dans le trou.' : pending ? 'inscription…' : hasKey ? 'maintiens la cire' : 'il manque une clé'}
          </p>
          <Link className="text-link" to="/obole">j’ai déjà un compte</Link>
        </aside>
      </div>
    </section>
  );
}
