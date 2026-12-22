import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { requestChallenge, submitChallenge } from '../services/authApi.js';
import { ApiError } from '../services/apiClient.js';
import { ErrorMessage, LoadingMessage } from '../components/StatusMessage.jsx';
import BoatCanvas from '../components/BoatCanvas.jsx';
import CommandCard, { detectSystem } from '../components/CommandCard.jsx';

const CHALLENGE_LIFETIME = 5 * 60 * 1000;

function formatTime(milliseconds) {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

function errorText(error) {
  if (error instanceof ApiError && error.status === 401) {
    if (/challenge/i.test(error.message)) return 'Le défi a expiré ou a déjà été utilisé. Tire une nouvelle pièce.';
    return 'Signature invalide ou refusée. Vérifie que la pièce signée correspond au défi.';
  }
  return error.message || 'La connexion n’a pas abouti.';
}

export default function AuthenticationPage() {
  const { signIn, signOut, isAuthenticated, isLoading: authLoading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const registrationSuccess = location.state?.registrationSuccess === true;
  const [challenge, setChallenge] = useState(null);
  const [remaining, setRemaining] = useState(0);
  const [signedMessage, setSignedMessage] = useState('');
  const [keyName, setKeyName] = useState('charnier');
  const [system, setSystem] = useState(detectSystem);
  const [loadingChallenge, setLoadingChallenge] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [copyMessage, setCopyMessage] = useState('');
  const [loginSuccess, setLoginSuccess] = useState('');
  const [signingOut, setSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  useEffect(() => {
    if (!challenge) return undefined;
    const timer = window.setInterval(() => {
      const time = Math.max(0, challenge.expiresAt - Date.now());
      setRemaining(time);
      if (time === 0) {
        window.clearInterval(timer);
        setError('Le défi a expiré. Tire une nouvelle pièce pour continuer.');
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [challenge]);

  useEffect(() => {
    if (!loginSuccess) return undefined;
    const timer = window.setTimeout(() => navigate('/veillee', { replace: true }), 1800);
    return () => window.clearTimeout(timer);
  }, [loginSuccess, navigate]);

  async function drawChallenge() {
    setLoadingChallenge(true);
    setError('');
    setCopyMessage('');
    setSignedMessage('');
    try {
      const response = await requestChallenge();
      const expiresAt = Date.parse(response?.expires_at);
      if (!response?.challenge || !response?.challenge_id || !Number.isFinite(expiresAt)) {
        throw new Error('La réponse de l’API ne contient pas de défi exploitable ni son expiration.');
      }
      setChallenge({
        text: response.challenge,
        id: response.challenge_id,
        expiresAt,
        lifetime: Number(response.expires_in) > 0
          ? Number(response.expires_in) * 1000
          : CHALLENGE_LIFETIME,
      });
      setRemaining(Math.max(0, expiresAt - Date.now()));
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
      setCopyMessage('La pièce a été copiée.');
    } catch {
      setCopyMessage('Copie impossible dans ce navigateur. Sélectionne la pièce pour la copier.');
    }
  }

  async function authenticate(event) {
    event.preventDefault();
    if (!challenge || submitting || loadingChallenge) return;
    if (Date.now() >= challenge.expiresAt) {
      setRemaining(0);
      setError('Le défi a expiré. Tire une nouvelle pièce pour continuer.');
      return;
    }

    const message = signedMessage.trim();
    if (!message.startsWith('-----BEGIN PGP SIGNED MESSAGE-----')
      || !message.includes('-----BEGIN PGP SIGNATURE-----')
      || !message.endsWith('-----END PGP SIGNATURE-----')) {
      setError('La pièce signée est incomplète. Colle tout le bloc produit par gpg --clearsign.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const response = await submitChallenge(challenge.id, message);
      if (!response?.token) throw new Error('La réponse de connexion ne contient pas de token.');
      await signIn(response.token, { pseudo: response.pseudo });
      setChallenge(null);
      setLoginSuccess('Connexion réussie. La Veillée t’attend.');
    } catch (requestError) {
      setError(errorText(requestError));
      if (requestError instanceof ApiError && requestError.status === 401) {
        setChallenge(null);
        setRemaining(0);
      }
    } finally {
      setSubmitting(false);
    }
  }

  const progress = challenge ? 1 - remaining / challenge.lifetime : 0;
  const caption = submitting
    ? 'Il examine la marque à la lueur de sa lanterne.'
    : challenge
      ? 'Tu as une pièce. Signe-la avant qu’elle sombre.'
      : 'Le passeur attend. Il a tout son temps.';
  const signedMessageComplete = signedMessage.trim().startsWith('-----BEGIN PGP SIGNED MESSAGE-----')
    && signedMessage.includes('-----BEGIN PGP SIGNATURE-----')
    && signedMessage.trim().endsWith('-----END PGP SIGNATURE-----');

  async function disconnect() {
    setSigningOut(true);
    setLogoutError('');
    try {
      await signOut();
    } catch (requestError) {
      setLogoutError(requestError.message);
    } finally {
      setSigningOut(false);
    }
  }

  if (authLoading) {
    return (
      <section className="page-section auth-page">
        <LoadingMessage>Vérification du sceau…</LoadingMessage>
      </section>
    );
  }

  if (isAuthenticated) {
    return (
      <section className="page-section auth-page obole-connected">
        <h1 className="page-title">L’obole</h1>
        {loginSuccess ? (
          <p className="maquette-success" role="status">{loginSuccess}</p>
        ) : (
          <>
            <p className="field-note">Tu es déjà connecté.</p>
            <p className="ligne">
              <Link className="button button-primary" to="/veillee">La Veillée</Link>
              <button className="button button-quiet" type="button" onClick={disconnect} disabled={signingOut}>
                {signingOut ? 'déconnexion…' : 'Se déconnecter'}
              </button>
            </p>
            {logoutError && <ErrorMessage>{logoutError}</ErrorMessage>}
          </>
        )}
      </section>
    );
  }

  return (
    <section className="page-section auth-page">
      <h1 className="page-title">La traversé</h1>
      {registrationSuccess && (
        <p className="field-note registration-confirmation" role="status">
          Ton compte est créé. Tire une pièce pour te connecter.
        </p>
      )}
      <figure className="traversee">
        <BoatCanvas progress={progress} />
        <figcaption className="crossing-caption">{caption}</figcaption>
      </figure>

      <div className="duo auth-layout">
        <div className="auth-form-column">
          <ol className="auth-steps">
            <li><span></span> tu tires une pièce (le défi)</li>
            <li><span></span> tu la signes dans ton terminal, avec la commande qui s'affichera après avois tiré une pièce</li>
            <li><span></span> tu rends la pièce marquée avant qu'elle ne sombre</li>
          </ol>
          <div
            className={`obole ${remaining < 30000 && remaining > 0 ? 'urge' : ''}`}
            style={{ '--reste': `${Math.max(0, remaining / (challenge?.lifetime || CHALLENGE_LIFETIME) * 360)}deg` }}
            role="timer"
            aria-label={challenge ? `Temps restant : ${formatTime(remaining)}` : 'Aucune pièce tirée'}
          >
            <div><small>{challenge ? formatTime(remaining) : '--:--'}</small></div>
          </div>
          <div className={`auth-challenge ${challenge ? '' : 'vide'}`} aria-live="polite">
            {challenge ? challenge.text : 'aucune pièce pour le moment'}
          </div>
          <div className="auth-actions">
            <button
              className="btn"
              type="button"
              onClick={drawChallenge}
              disabled={loadingChallenge || submitting}
            >
              {loadingChallenge ? 'le passeur tire une pièce…' : 'tirer une pièce'}
            </button>
            <button className="btn f" type="button" onClick={copyChallenge} disabled={!challenge}>
              copier
            </button>
          </div>
          {copyMessage && <p className="field-note" role="status">{copyMessage}</p>}
          {loadingChallenge && <LoadingMessage>Le passeur tire une pièce…</LoadingMessage>}
          <div className="auth-command">
            <label className="cmds-nom" htmlFor="auth-key-name">
              <span>ma clé s’appelle</span>
              <input
                id="auth-key-name"
                value={keyName}
                maxLength={40}
                autoComplete="off"
                spellCheck="false"
                onChange={(event) => setKeyName(event.target.value.replace(/[^A-Za-z0-9._@-]/g, '').replace(/^[-.]+/, ''))}
              />
            </label>
            {challenge
              ? <CommandCard kind="sign" system={system} onSystemChange={setSystem} name={keyName} challenge={challenge.text} />
              : <p className="cmds-vide">Tire d’abord une pièce.</p>}
          </div>
        </div>
        <div>
          <form className="signed-message-form" onSubmit={authenticate}>
            <label className="field-label" htmlFor="signed-message">La pièce scellée</label>
            <textarea
              id="signed-message"
              required
              rows={7}
              autoComplete="off"
              spellCheck="false"
              value={signedMessage}
              onChange={(event) => setSignedMessage(event.target.value)}
              placeholder="-----BEGIN PGP SIGNED MESSAGE-----
Hash: SHA512

ABYSS-AUTH-VK6WYDZH/AFN4BH2WN7ZDUW//YCZZ8XMWAOUIDPS91FPPO0AWOOSFYXAHEG7/VNW14RSBLWPG==
-----BEGIN PGP SIGNATURE-----

iHUEARYKAB0WIQS3dpLxO3DLJm3uw+Wvrn0IQYWCsgUCaypXIgAKCRCvrn0IQYWC
FOnAZIVab49tC2f60lJguj4CD9KORws=

-----END PGP SIGNATURE-----"
            />
            {error && <ErrorMessage>{errorText({ message: error })}</ErrorMessage>}
            <button
              className="btn v"
              type="submit"
              disabled={!challenge || !signedMessageComplete || submitting || loadingChallenge || remaining <= 0}
            >
              {submitting ? 'le passeur vérifie la pièce…' : 'rendre l’obole'}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
