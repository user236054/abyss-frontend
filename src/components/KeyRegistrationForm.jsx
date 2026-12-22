import { useNavigate } from 'react-router-dom';
import { ErrorMessage } from './StatusMessage.jsx';

export default function KeyRegistrationForm({ publicKey, setPublicKey, pending, error, result, submit }) {
  const navigate = useNavigate();

  if (result) {
    return (
      <div className="registration-success" role="status">
        <h3>Ta clé publique est enregistrée.</h3>
        <p>Empreinte : <code>{result.fingerprint || 'non fournie par l’API'}</code></p>
        <p>Pseudo : {result.pseudo || 'non fourni par l’API'}.</p>
        <button className="button button-primary" type="button" onClick={() => navigate('/obole')}>
          se connecter par signature
        </button>
      </div>
    );
  }

  return (
    <form
      className="registration-form"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      {/* <label className="field-label" htmlFor="public-key">ta clé publique</label> */}
      <textarea
        id="public-key"
        required
        maxLength={2048}
        spellCheck="false"
        autoComplete="off"
        aria-describedby="public-key-note"
        disabled={pending}
        value={publicKey}
        onChange={(event) => setPublicKey(event.target.value)}
        placeholder="-----BEGIN PGP PUBLIC KEY BLOCK-----
        
mDMEaTCIPRYJKwYBBAHaRw8BAQdAtZddbARTJ+UVmwd6RmyiUmPXRitPKJQMAPRQsNI6ZFG0BGxhaW6ImQQTFgoAQRYhBNCc+2WR6jZypgRYjkHoGYAl7nuzBQJpMIg9H1A5opdcL/7SjixaDK8TDA===Y4wL

-----END PGP PUBLIC KEY BLOCK-----"
      />
      <span className="sr-only" id="public-key-note">
        Seule la clé publique part au serveur. Ne colle jamais ta clé privée ici.
      </span>
      {error && <ErrorMessage>{error}</ErrorMessage>}
    </form>
  );
}
