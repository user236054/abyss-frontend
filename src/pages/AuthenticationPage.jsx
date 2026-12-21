import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { requestChallenge, signChallenge, submitChallenge } from '../services/authApi.js';
import { ApiError } from '../services/apiClient.js';
import { ErrorMessage, LoadingMessage } from '../components/StatusMessage.jsx';
import BoatCanvas from '../components/BoatCanvas.jsx';

const CHALLENGE_LIFETIME = 5 * 60 * 1000;

function formatTime(milliseconds) {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

function errorText(error) {
  if (error instanceof ApiError && error.status === 401) {
    if (/challenge/i.test(error.message)) return 'Le challenge a expiré ou a déjà été utilisé. Tire-en un nouveau.';
    return 'Signature refusée : vérifie que la clé privée correspond à une clé inscrite.';
  }
  if (/passphrase|decrypt|private key/i.test(error.message)) {
    return 'Clé privée invalide ou phrase de passe incorrecte.';
  }
  if (/private key|secret key/i.test(error.message)) {
    return 'La clé fournie ne contient pas de clé privée OpenPGP.';
  }
  return error.message || 'La connexion n’a pas abouti.';
}

export default function AuthenticationPage() {
  const { signIn } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [challenge, setChallenge] = useState(null);
  const [remaining, setRemaining] = useState(0);
  const [privateKey, setPrivateKey] = useState('');
  const [passphrase, setPassphrase] = useState('');
  const [loadingChallenge, setLoadingChallenge] = useState(false);
  const [signing, setSigning] = useState(false);
  const [error, setError] = useState('');
  const [copyMessage, setCopyMessage] = useState('');

  useEffect(() => {
    if (!challenge) return undefined;
    const timer = window.setInterval(() => {
      const time = Math.max(0, challenge.expiresAt - Date.now());
      setRemaining(time);
      if (time === 0) {
        setChallenge(null);
        setPrivateKey('');
        setPassphrase('');
        setError('Le challenge a expiré. Tire-en un nouveau pour continuer.');
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [challenge]);

  async function drawChallenge() {
    setLoadingChallenge(true);
    setError('');
    setCopyMessage('');
    setPrivateKey('');
    setPassphrase('');
    try {
      const response = await requestChallenge();
      if (!response?.challenge || !response?.challenge_id) {
        throw new Error('La réponse de l’API ne contient pas de challenge exploitable.');
      }
      const expiresAt = Date.now() + CHALLENGE_LIFETIME;
      setChallenge({
        text: response.challenge,
        id: response.challenge_id,
        expiresAt,
      });
      setRemaining(CHALLENGE_LIFETIME);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoadingChallenge(false);
    }
  }

  async function copyChallenge() {
    if (!challenge) return;
    try {
      await navigator.clipboard.writeText(challenge.text);
      setCopyMessage('Challenge copié.');
    } catch {
      setCopyMessage('Copie impossible dans ce navigateur ; sélectionne le texte.');
    }
  }

  async function authenticate(event) {
    event.preventDefault();
    if (!challenge || !privateKey.trim() || loadingChallenge) return;
    if (Date.now() >= challenge.expiresAt) {
      setChallenge(null);
      setError('Le challenge a expiré. Tire-en un nouveau pour continuer.');
      return;
    }
    setSigning(true);
    setError('');
    try {
      const signature = await signChallenge(challenge.text, privateKey.trim(), passphrase);
      const response = await submitChallenge(challenge.id, signature);
      if (!response?.token) throw new Error('La réponse de connexion ne contient pas de token.');
      await signIn(response.token, { pseudo: response.pseudo });
      setChallenge(null);
      navigate(location.state?.from || '/sceau', { replace: true });
    } catch (requestError) {
      setError(errorText(requestError));
      if (requestError instanceof ApiError && requestError.status === 401) setChallenge(null);
    } finally {
      setPrivateKey('');
      setPassphrase('');
      setSigning(false);
    }
  }

  return (
    <section className="page-section auth-page">
      <h1 className="page-title">L’obole</h1>
      <figure className="traversee">
        <BoatCanvas progress={challenge ? 0.35 : 0} />
        <figcaption className="crossing-caption">
          {challenge ? 'Tu as une pièce. Signe-la avant qu’elle ne sombre.' : 'Le passeur attend. Il a tout son temps.'}
        </figcaption>
      </figure>

      <div className="duo auth-layout">
        <div className="auth-form-column">
          <ol className="auth-steps">
            <li><span>1</span> tirer un challenge auprès du serveur</li>
            <li><span>2</span> le signer localement avec ta clé privée</li>
            <li><span>3</span> rendre la pièce marquée avant qu’elle ne sombre</li>
          </ol>
          <button
            className="button button-primary"
            type="button"
            onClick={drawChallenge}
            disabled={loadingChallenge || signing}
          >
            {loadingChallenge ? 'le passeur tire une pièce…' : challenge ? 'tirer une nouvelle pièce' : 'tirer une pièce'}
          </button>
          {loadingChallenge && <LoadingMessage>Génération du challenge…</LoadingMessage>}
          {challenge && (
            <div className="challenge-panel">
              <div className="challenge-heading">
                <span>ta pièce</span>
                <strong className={remaining < 60000 ? 'urgent' : ''}>
                  expire dans {formatTime(remaining)}
                </strong>
              </div>
              <textarea aria-label="Challenge à signer" readOnly value={challenge.text} />
              <button className="text-button" type="button" onClick={copyChallenge}>
                copier le challenge
              </button>
              {copyMessage && <p className="field-note" role="status">{copyMessage}</p>}
            </div>
          )}

        </div>
        <div>
          <form className="private-key-form" onSubmit={authenticate}>
            <label className="field-label" htmlFor="private-key">
              clé privée OpenPGP
            </label>
            <textarea
              id="private-key"
              required
              autoComplete="off"
              spellCheck="false"
              value={privateKey}
              onChange={(event) => setPrivateKey(event.target.value)}
              placeholder="-----BEGIN PGP PRIVATE KEY BLOCK-----"
            />
            <label className="field-label" htmlFor="key-passphrase">
              phrase de passe de la clé, si nécessaire
            </label>
            <input
              id="key-passphrase"
              type="password"
              autoComplete="off"
              value={passphrase}
              onChange={(event) => setPassphrase(event.target.value)}
              placeholder="Elle reste dans la mémoire de cet onglet"
            />
            <p className="field-note">
              La clé privée et sa phrase de passe restent dans cet onglet. Seule la signature et l’identifiant du challenge sont envoyés.
            </p>
            {error && <ErrorMessage>{error}</ErrorMessage>}
            <button
              className="button button-primary"
              type="submit"
              disabled={!challenge || !privateKey.trim() || signing || loadingChallenge || remaining <= 0}
            >
              {signing ? 'signature locale puis vérification…' : 'signer et entrer'}
            </button>
          </form>
          <p className="field-note">
            Pas encore de clé ? <Link to="/sceller">Créer un compte avec une clé publique.</Link>
          </p>
        </div>
      </div>
    </section>
  );
}
