import { useEffect, useState } from 'react';
import { EmptyMessage, ErrorMessage } from '../components/StatusMessage.jsx';
import { openMessage, sealMessage } from '../services/localCipher.js';

const MURMUR_LIFETIME = 60;

export default function WellPage() {
  const [murmur, setMurmur] = useState('');
  const [murmurs, setMurmurs] = useState([]);
  const [now, setNow] = useState(0);
  const [tab, setTab] = useState('murmurs');
  const [secret, setSecret] = useState('');
  const [sealPhrase, setSealPhrase] = useState('');
  const [sealed, setSealed] = useState('');
  const [foundUrn, setFoundUrn] = useState('');
  const [openPhrase, setOpenPhrase] = useState('');
  const [opened, setOpened] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const interval = window.setInterval(() => {
      const now = Date.now();
      setMurmurs((current) => current.filter((entry) => entry.expiresAt > now));
      setNow(now);
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  function submitMurmur(event) {
    event.preventDefault();
    if (!murmur.trim()) return;
    setMurmurs((current) => [
      ...current,
      { id: crypto.randomUUID(), text: murmur.trim(), expiresAt: Date.now() + MURMUR_LIFETIME * 1000 },
    ]);
    setMurmur('');
  }

  async function seal(event) {
    event.preventDefault();
    setError('');
    try {
      setSealed(await sealMessage(secret, sealPhrase));
    } catch (localError) {
      setError(localError.message);
    }
  }

  async function unseal(event) {
    event.preventDefault();
    setError('');
    setOpened('');
    try {
      setOpened(await openMessage(foundUrn, openPhrase));
    } catch (localError) {
      setError(localError.message);
    }
  }

  return (
    <section className="page-section well-page">
      <h1 className="page-title">Le puits</h1>
      <div className="page-tabs onglets" role="tablist" aria-label="Fonctions du puits">
        <button type="button" role="tab" aria-selected={tab === 'murmurs'} onClick={() => setTab('murmurs')}>
          murmures
        </button>
        <button type="button" role="tab" aria-selected={tab === 'cryptex'} onClick={() => setTab('cryptex')}>
          cryptex
        </button>
      </div>

      {tab === 'murmurs' ? (
        <div className="well-tab">
          <p className="page-lead">
            Un murmure, aucun visage, aucune réponse possible. Il se noie au bout d’une minute et n’est pas envoyé au serveur.
          </p>
          <div className="well-mouth" aria-live="polite">
            {murmurs.length === 0 ? (
              <EmptyMessage>Le puits est silencieux.</EmptyMessage>
            ) : (
              murmurs.map((entry) => (
                <span
                  key={entry.id}
                  className="murmur"
                  style={{ left: `${24 + (entry.id.charCodeAt(0) % 54)}%`, top: `${25 + (entry.id.charCodeAt(1) % 44)}%` }}
                >
                  {entry.text}
                  <small>{Math.max(0, Math.ceil((entry.expiresAt - now) / 1000))} s</small>
                </span>
              ))
            )}
          </div>
          <form className="murmur-form" onSubmit={submitMurmur}>
            <input
              required
              maxLength={80}
              value={murmur}
              onChange={(event) => setMurmur(event.target.value)}
              placeholder="Ce que tu ne diras qu’une fois"
              aria-label="Ton murmure"
            />
            <button className="button button-primary" type="submit">jeter</button>
          </form>
        </div>
      ) : (
        <div className="well-tab">
          <p className="page-lead">
            Outil local : l’urne est chiffrée dans ton navigateur avec AES-GCM. Elle n’est pas publiée ni stockée par HiveQG.
          </p>
          <div className="cryptex-grid">
            <form className="cryptex-form" onSubmit={seal}>
              <h2 className="section-title">1. Sceller une urne</h2>
              <label className="field-label" htmlFor="secret-message">Message secret</label>
              <textarea
                id="secret-message"
                required
                rows={4}
                value={secret}
                onChange={(event) => setSecret(event.target.value)}
              />
              <label className="field-label" htmlFor="seal-phrase">Phrase de scellement</label>
              <input
                id="seal-phrase"
                type="password"
                required
                autoComplete="new-password"
                value={sealPhrase}
                onChange={(event) => setSealPhrase(event.target.value)}
              />
              <button className="button button-primary" type="submit">couler l’urne</button>
              <label className="field-label" htmlFor="sealed-urn">Urne chiffrée à copier</label>
              <textarea id="sealed-urn" readOnly rows={5} value={sealed} />
            </form>
            <form className="cryptex-form" onSubmit={unseal}>
              <h2 className="section-title">2. Ouvrir une urne locale</h2>
              <label className="field-label" htmlFor="found-urn">Urne HIVEQG-LOCAL-URN</label>
              <textarea
                id="found-urn"
                required
                rows={5}
                value={foundUrn}
                onChange={(event) => setFoundUrn(event.target.value)}
              />
              <label className="field-label" htmlFor="open-phrase">Phrase de scellement</label>
              <input
                id="open-phrase"
                type="password"
                required
                autoComplete="current-password"
                value={openPhrase}
                onChange={(event) => setOpenPhrase(event.target.value)}
              />
              <button className="button button-secondary" type="submit">briser le sceau</button>
              <label className="field-label" htmlFor="opened-message">Contenu exhumé</label>
              <textarea id="opened-message" readOnly rows={4} value={opened} />
            </form>
          </div>
          {error && <ErrorMessage>{error}</ErrorMessage>}
        </div>
      )}
    </section>
  );
}
