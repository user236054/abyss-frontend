import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { createTopic } from '../services/forumApi.js';
import { ErrorMessage } from '../components/StatusMessage.jsx';

export default function ComposeTopicPage() {
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [evidence, setEvidence] = useState('');
  const [anonymous, setAnonymous] = useState(true);
  const [shape, setShape] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    if (!user?.id) {
      setError('Le profil authentifié ne contient pas d’identifiant utilisateur.');
      return;
    }
    const fullContent = evidence.trim()
      ? `${content.trim()}\n\nPièce à conviction :\n${evidence.trim()}`
      : content.trim();
    setSaving(true);
    setError('');
    try {
      await createTopic({ userId: user.id, title: title.trim(), content: fullContent, anonymous }, token);
      navigate('/veillee');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="page-section compose-page">
      <h1 className="page-title">Creuser une fosse</h1>
      <p className="page-lead">D’autres viendront la remplir de râles. Ta pierre se grave pendant que tu écris.</p>
      <div className="compose-layout duo">
        <form className="compose-form" onSubmit={submit}>
          <div className="ch">
            <span className="lab">Visage</span>
            <div className="visage" role="group" aria-label="Visage de la fosse">
              <button type="button" aria-pressed={anonymous} onClick={() => setAnonymous(true)}>
                sans visage
              </button>
              <button type="button" disabled={!user} aria-pressed={!anonymous} onClick={() => setAnonymous(false)}>
                sous mon sceau
              </button>
            </div>
          </div>
          <div className="ch">
            <label className="field-label" htmlFor="topic-title">Épitaphe</label>
            <input
              id="topic-title"
              required
              maxLength={90}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Ce qui gît sous cette fosse…"
            />
          </div>
          <div className="ch">
            <label className="field-label" htmlFor="topic-content">Dépouille</label>
            <textarea
              id="topic-content"
              required
              rows={5}
              maxLength={20000}
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="Raconte. Entoure un secret de ||deux barres|| pour le caviarder."
            />
            <p className="field-note">
              Le caviardage est visuel ; le texte complet reste dans le contenu envoyé à l’API.
            </p>
          </div>
          <details className="evidence-field piece">
            <summary>pièce à conviction (optionnel)</summary>
            <textarea
              rows={3}
              maxLength={4000}
              value={evidence}
              onChange={(event) => setEvidence(event.target.value)}
              placeholder="00000000: 43 48 41 52 4e 49 45 52…"
            />
          </details>
          <div className="ch">
            <fieldset className="shape-field">
              <legend>Forme de la pierre</legend>
              <div className="shape-picker">
                {['arches', 'rectangle', 'ovale', 'fendue'].map((item, index) => (
                  <button
                    type="button"
                    className={`shape-choice shape-${item}`}
                    key={item}
                    aria-label={`Forme ${index + 1}`}
                    aria-pressed={shape === index}
                    onClick={() => setShape(index)}
                  />
                ))}
              </div>
            </fieldset>
          </div>
          <p className="field-note">
            La fosse éphémère n’est pas disponible : l’API n’expose pas cette option.
          </p>
          {error && <ErrorMessage>{error}</ErrorMessage>}
          <button className="button button-primary" type="submit" disabled={saving}>
            {saving ? 'inhumation…' : 'inhumer'}
          </button>
        </form>

        <aside className="grave-preview" aria-live="polite">
          <div className={`preview-stone stone stone-shape-${shape} s${shape}`}>
            <span>ci-gît</span>
            <strong>{title || 'Ton épitaphe'}</strong>
            <small>{anonymous ? 'sans visage' : user?.pseudo || 'mon sceau'}</small>
          </div>
          <p>{new TextEncoder().encode(content + evidence).length} octets · aperçu local</p>
        </aside>
      </div>
    </section>
  );
}
