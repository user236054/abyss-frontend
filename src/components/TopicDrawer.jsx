import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { createReply, fetchTopic } from '../services/forumApi.js';
import { ErrorMessage } from './StatusMessage.jsx';
import MarkdownEditor from './MarkdownEditor.jsx';
import RichText from './RichText.jsx';

function contentText(value) {
  if (Array.isArray(value)) return value.join('\n');
  return typeof value === 'string' ? value : '';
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
  const [success, setSuccess] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const closeTimer = useRef(0);

  useEffect(() => {
    if (!success) return undefined;
    const timer = window.setTimeout(() => setSuccess(''), 1800);
    return () => window.clearTimeout(timer);
  }, [success]);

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
  const topicAuthor = typeof detail.user === 'string' ? detail.user : detail.user?.pseudo;

  function quoteReply(item) {
    const quote = contentText(item.content).split('\n').map((line) => `> ${line}`).join('\n');
    setReply((current) => `${current}${current ? '\n\n' : ''}${quote}\n\n`);
  }

  async function submitReply(event) {
    event.preventDefault();
    if (!reply.trim() || !user?.id) return;
    setSaving(true);
    setError('');
    try {
      await createReply(
        { topicId: topic.id, content: reply.trim(), anonymous },
        token,
      );
      setReply('');
      setSuccess('Ton râle a été entendu.');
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
          {/* <button className="text-button" type="button" onClick={closeDrawer}>
            ← retour aux fosses
          </button> */}
          {/* <button
            className={`text-button t-garde ${saved ? 'saved' : ''}`}
            type="button"
            onClick={() => onToggleSaved(topic.id)}
            aria-pressed={saved}
          >
            {saved ? 'pierre gardée · local' : 'garder cette pierre'}
          </button> */}
          {/* <span className="t-esc">Échap</span> */}
        </div>
        <div className="drawer-scroll t-defile maquette-replies">
          <article className="maquette-fosse">
            <h2 className="drawer-title t-titre">{detail.title}</h2>
            <div className="topic-details-meta t-meta">
              <span>{topicIsAnonymous ? 'sans visage' : topicAuthor || 'membre'}</span>
              <span>{detail.created_at ? new Date(detail.created_at).toLocaleString('fr-FR') : ''}</span>
              <span>{Number(detail.watch_topic) || 0} regards</span>
            </div>
            {detailError && <p className="inline-warning">{detailError}</p>}
            <RichText className="topic-body depouille">{body}</RichText>
          </article>
          <section className="reply-list t-rales maquette-thread" aria-labelledby="reply-heading">
            <h3 id="reply-heading" className="section-title rales-t">
              {topicReplies.length
                ? `${topicReplies.length} ${topicReplies.length === 1 ? 'râle' : 'râles'}`
                : ''}
            </h3>
            {topicReplies.length === 0 ? (
              <p className="empty-copy"></p>
            ) : (
              topicReplies.map((item) => (
                <article className="reply-card rale" key={item.reply_id}>
                  <div className="maquette-rale-stone" aria-hidden="true">
                    {(item.is_anonyme === true || item.is_anonyme === 1
                      || item.is_anonyme === '1' || item.is_anonyme === 'true')
                      ? '?'
                      : (item.user?.pseudo || '?').slice(0, 1).toUpperCase()}
                  </div>
                  <header className="maquette-rale-header">
                    <strong>
                      {item.is_anonyme === true || item.is_anonyme === 1
                        || item.is_anonyme === '1' || item.is_anonyme === 'true'
                        ? 'sans visage'
                        : item.user?.pseudo || 'membre'}
                    </strong>
                    {item.created_at && <time>{new Date(item.created_at).toLocaleString('fr-FR')}</time>}
                    <button className="maquette-citer" type="button" onClick={() => quoteReply(item)}>citer</button>
                  </header>
                  <RichText className="rale-c">{contentText(item.content)}</RichText>
                </article>
              ))
            )}
          </section>
          {isAuthenticated ? (
            <form className="reply-form gemir maquette-reply-form" onSubmit={submitReply}>
              <label className="section-title" htmlFor="reply-content">
                Ajouter un râle
              </label>
              <MarkdownEditor
                id="reply-content"
                maxLength={10000}
                value={reply}
                onChange={setReply}
                placeholder="Écris ta réponse…"
              />
              <div className="maquette-reply-actions">
                <div className="visage" role="group" aria-label="Visage de la réponse">
                  <button type="button" aria-pressed={anonymous} onClick={() => setAnonymous(true)}>
                    sans visage
                  </button>
                  <button type="button" disabled={!isAuthenticated} aria-pressed={!anonymous} onClick={() => setAnonymous(false)}>
                    sous mon sceau
                  </button>
                </div>
                <button className="button button-primary maquette-button" type="submit" disabled={saving || Boolean(success) || !reply.trim()}>
                  {saving ? 'publication…' : 'Publier'}
                </button>
              </div>
              {error && <ErrorMessage>{error}</ErrorMessage>}
              {success && <p className="maquette-success" role="status">{success}</p>}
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
