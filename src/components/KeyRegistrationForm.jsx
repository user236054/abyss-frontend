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
      <label className="sr-only" htmlFor="public-key">Clé publique OpenPGP</label>
      <textarea
        id="public-key"
        required
        maxLength={2048}
        spellCheck="false"
        autoComplete="off"
        value={publicKey}
        onChange={(event) => setPublicKey(event.target.value)}
        placeholder="-----BEGIN PGP PUBLIC KEY BLOCK-----"
      />
      <p className="field-note">
        L’autre moitié reste chez toi. Si tu la perds, personne ne pourra te déterrer.
      </p>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      <div className="demo-lien">
        <button
          className="btn f registration-submit"
          type="submit"
          disabled={pending}
        >
          je veux juste essayer
        </button>
      </div>
    </form>
  );
}
