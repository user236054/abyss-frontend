import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { createTopic } from '../services/forumApi.js';
import MarkdownEditor from '../components/MarkdownEditor.jsx';
import { ErrorMessage } from '../components/StatusMessage.jsx';

export default function ComposeTopicPage() {
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [anonymous, setAnonymous] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!success) return undefined;
    const timer = window.setTimeout(() => navigate('/veillee'), 1800);
    return () => window.clearTimeout(timer);
  }, [success, navigate]);

  async function submit(event) {
    event.preventDefault();
    if (!user?.id) {
      setError('Le profil authentifié ne contient pas d’identifiant utilisateur.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await createTopic({ title: title.trim(), content: content.trim(), anonymous }, token);
      setSuccess('Fosse creusée. On t’y emmène…');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="page-section compose-page maquette-page">
      <h1 className="page-title">Inhumer</h1>
      <form className="compose-form maquette-form" onSubmit={submit}>
        <div className="maquette-face-choice visage" role="group" aria-label="Visage de la publication">
          <button type="button" aria-pressed={anonymous} onClick={() => setAnonymous(true)}>sans visage</button>
          <button type="button" aria-pressed={!anonymous} onClick={() => setAnonymous(false)}>sous mon sceau</button>
        </div>
        <div className="maquette-field">
          <label className="field-label" htmlFor="topic-title">Épitaphe</label>
          <input
            className="maquette-title-input"
            id="topic-title"
            required
            maxLength={90}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Ce qui gît sous cette fosse…"
          />
        </div>
        <div className="maquette-field">
          <label className="field-label" htmlFor="topic-content">Dépouille</label>
          <MarkdownEditor
            id="topic-content"
            value={content}
            onChange={setContent}
            placeholder="Raconte. Entoure un secret de ||deux barres|| pour le caviarder."
          />
          <p className="field-note">Le caviardage est visuel : le texte complet reste envoyé au serveur.</p>
        </div>
        {error && <ErrorMessage>{error}</ErrorMessage>}
        {success && <p className="maquette-success" role="status">{success}</p>}
        <button className="button button-primary maquette-button" type="submit" disabled={saving || Boolean(success)}>
          {saving ? 'inhumation…' : 'Inhumer'}
        </button>
      </form>
    </section>
  );
}
