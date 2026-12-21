import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { createReply, fetchTopic } from '../services/forumApi.js';
import { ErrorMessage } from './StatusMessage.jsx';

function contentText(value) {
  if (Array.isArray(value)) return value.join('\n');
  return typeof value === 'string' ? value : '';
}

function RedactedText({ text }) {
  return text.split(/(\|\|.+?\|\|)/gs).map((part, index) => {
    if (!part.startsWith('||') || !part.endsWith('||')) return part;
    return (
      <details className="redacted-text" key={`${index}-${part.length}`}>
        <summary>passage caviardé</summary>
        <span>{part.slice(2, -2)}</span>
      </details>
    );
  });
}

export default function TopicDrawer({
  topic,
  replies,
  onClose,
  onRefresh,
  saved,
  onToggleSaved,
}) {
  const { token, user, isAuthenticated } = useAuth();
  const [detail, setDetail] = useState(topic);
  const [detailError, setDetailError] = useState('');
  const [reply, setReply] = useState('');
  const [anonymous, setAnonymous] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const closeTimer = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    fetchTopic(topic.id, token, controller.signal)
      .then((response) => {
        setDetailError('');
        setDetail(response?.data ?? topic);
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setDetailError(requestError.message);
      });
    return () => controller.abort();
  }, [topic, token]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setIsOpen(true));
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(closeTimer.current);
    };
  }, []);

  const closeDrawer = useCallback(() => {
    setIsOpen(false);
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(onClose, 380);
  }, [onClose]);

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') closeDrawer();
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [closeDrawer]);

  const topicReplies = replies.filter((item) => String(item.topic_id) === String(topic.id));
  const body = contentText(detail.content);
  const topicIsAnonymous = detail.is_anonym === true || detail.is_anonym === 1
    || detail.is_anonym === '1' || detail.is_anonym === 'true';

  async function submitReply(event) {
    event.preventDefault();
    if (!reply.trim() || !user?.id) return;
    setSaving(true);
    setError('');
    try {
      await createReply(
        { topicId: topic.id, userId: user.id, content: reply.trim(), anonymous },
        token,
      );
      setReply('');
      await onRefresh();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button className={`drawer-veil ${isOpen ? 'on' : ''}`} type="button" onClick={closeDrawer} aria-label="Fermer le sujet" />
      <aside className={`topic-drawer tiroir ${isOpen ? 'on' : ''}`} role="dialog" aria-modal={isOpen} aria-label="Sujet et réponses">
        <div className="drawer-bar t-barre">
          <button className="text-button" type="button" onClick={closeDrawer}>
            ← retour aux fosses
          </button>
          <button
            className={`text-button t-garde ${saved ? 'saved' : ''}`}
            type="button"
            onClick={() => onToggleSaved(topic.id)}
            aria-pressed={saved}
          >
            {saved ? 'pierre gardée · local' : 'garder cette pierre'}
          </button>
          <span className="t-esc">Échap</span>
        </div>
        <div className="drawer-scroll t-defile">
          <div className="topic-details-meta t-meta">
            <span>{topicIsAnonymous ? 'sans visage' : detail.user || 'membre'}</span>
            <span>{detail.created_at ? new Date(detail.created_at).toLocaleString('fr-FR') : ''}</span>
            <span>{Number(detail.watch_topic) || 0} regards</span>
          </div>
          <h2 className="drawer-title t-titre">{detail.title}</h2>
          {detailError && <p className="inline-warning">{detailError}</p>}
          <p className="topic-body depouille">
            <RedactedText text={body} />
          </p>
          <section className="reply-list t-rales" aria-labelledby="reply-heading">
            <h3 id="reply-heading" className="section-title rales-t">
              {topicReplies.length
                ? `${topicReplies.length} ${topicReplies.length === 1 ? 'râle' : 'râles'}`
                : 'Aucun râle'}
            </h3>
            {topicReplies.length === 0 ? (
              <p className="empty-copy">Personne n’a encore parlé ici. La première voix peut être la tienne.</p>
            ) : (
              topicReplies.map((item, index) => (
                <article className="reply-card rale" key={item.reply_id || item.id || index}>
                  <div className="reply-meta qui">
                    <span className="rale-id">{String(index + 1).padStart(2, '0')}</span>
                    <span>
                      {item.is_anonyme === true || item.is_anonyme === 1
                        || item.is_anonyme === '1' || item.is_anonyme === 'true'
                        ? 'sans visage'
                        : item.user_id || 'membre'}
                    </span>
                    {item.creted_at && <time>{new Date(item.creted_at).toLocaleString('fr-FR')}</time>}
                  </div>
                  <p className="rale-c">{item.content}</p>
                </article>
              ))
            )}
          </section>
          {isAuthenticated ? (
            <form className="reply-form gemir" onSubmit={submitReply}>
              <label className="field-label" htmlFor="reply-content">
                Ajouter un râle
              </label>
              <textarea
                id="reply-content"
                required
                maxLength={10000}
                value={reply}
                onChange={(event) => setReply(event.target.value)}
                placeholder="Écris ta réponse…"
              />
              <div className="visage" role="group" aria-label="Visage de la réponse">
                <button type="button" aria-pressed={anonymous} onClick={() => setAnonymous(true)}>
                  sans visage
                </button>
                <button type="button" disabled={!isAuthenticated} aria-pressed={!anonymous} onClick={() => setAnonymous(false)}>
                  sous mon sceau
                </button>
              </div>
              {error && <ErrorMessage>{error}</ErrorMessage>}
              <button className="button button-primary btn" type="submit" disabled={saving || !reply.trim()}>
                {saving ? 'envoi…' : 'envoyer'}
              </button>
            </form>
          ) : (
            <p className="empty-copy">
              <Link to="/obole" onClick={closeDrawer}>Signe une obole</Link> pour répondre.
            </p>
          )}
        </div>
      </aside>
    </>
  );
}
