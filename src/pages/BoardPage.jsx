import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import TopicCard from '../components/TopicCard.jsx';
import TopicDrawer from '../components/TopicDrawer.jsx';
import Icon from '../components/Icons.jsx';
import { EmptyMessage, ErrorMessage, LoadingMessage } from '../components/StatusMessage.jsx';
import { fetchReplies, fetchTopics } from '../services/forumApi.js';

function createdAt(topic) {
  const date = new Date(topic.created_at);
  return Number.isNaN(date.getTime()) ? 0 : date.getTime();
}

function lastActivityAt(topic) {
  const updated = new Date(topic.updated_at);
  return Math.max(createdAt(topic), Number.isNaN(updated.getTime()) ? 0 : updated.getTime());
}

function ageGroup(topic) {
  const age = Math.max(0, Date.now() - lastActivityAt(topic));
  if (age < 24 * 60 * 60 * 1000) return 'surface';
  if (age < 10000 * 60 * 1000) return 'under';
  return 'deep';
}

function readSavedTopics() {
  try {
    const stored = JSON.parse(localStorage.getItem('charnier-gardees') || '[]');
    return Array.isArray(stored) ? new Set(stored.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

export default function BoardPage() {
  const [topics, setTopics] = useState([]);
  const [nextCursor, setNextCursor] = useState(null);
  const [replies, setReplies] = useState([]);
  const [search, setSearch] = useState('');
  const [density, setDensity] = useState('dense');
  const [savedOnly, setSavedOnly] = useState(false);
  const [saved, setSaved] = useState(readSavedTopics);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const loadMoreController = useRef(null);

  const refresh = useCallback(async (signal) => {
    try {
      const [topicPage, nextReplies] = await Promise.all([
        fetchTopics(signal, { search: search.trim() }),
        fetchReplies(signal),
      ]);
      setTopics(topicPage.items);
      setNextCursor(topicPage.nextCursor);
      setReplies(nextReplies);
      setError('');
    } catch (requestError) {
      if (requestError.name !== 'AbortError') setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError('');
      Promise.all([
        fetchTopics(controller.signal, { search: search.trim() }),
        fetchReplies(controller.signal),
      ])
      .then(([topicPage, nextReplies]) => {
        if (!active) return;
        setTopics(topicPage.items);
        setNextCursor(topicPage.nextCursor);
        setReplies(nextReplies);
      })
      .catch((requestError) => {
        if (active && requestError.name !== 'AbortError') setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    }, search.trim() ? 250 : 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
      controller.abort();
      loadMoreController.current?.abort();
    };
  }, [refreshKey, search]);

  useEffect(() => {
    try {
      localStorage.setItem('charnier-gardees', JSON.stringify([...saved]));
    } catch {
      return;
    }
  }, [saved]);

  useEffect(() => {
    function handleSlash(event) {
      const activeElement = document.activeElement;
      const isEditing = activeElement instanceof HTMLElement
        && (activeElement.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(activeElement.tagName));
      if (event.key !== '/' || isEditing || event.repeat) return;
      event.preventDefault();
      document.querySelector('#topic-search')?.focus();
      document.querySelector('#topic-search')?.select();
    }

    function handleBoardKeys(event) {
      const activeElement = document.activeElement;
      const isEditing = activeElement instanceof HTMLElement
        && (activeElement.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(activeElement.tagName));
      if (isEditing || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key.toLowerCase() === 'h' && topics.length) {
        setSelected(topics[Math.floor(Math.random() * topics.length)]);
      }
      if (event.key.toLowerCase() === 'g') setSavedOnly((value) => !value);
    }

    window.addEventListener('keydown', handleSlash);
    window.addEventListener('keydown', handleBoardKeys);
    return () => {
      window.removeEventListener('keydown', handleSlash);
      window.removeEventListener('keydown', handleBoardKeys);
    };
  }, [topics]);

  const filteredTopics = useMemo(() => {
    return [...topics]
      .filter((topic) => !savedOnly || saved.has(String(topic.id)))
      .sort((left, right) => lastActivityAt(right) - lastActivityAt(left));
  }, [topics, savedOnly, saved]);

  const groups = useMemo(
    () => [
      ['surface', 'à la surface'],
      ['under', 'sous la nappe'],
      ['deep', 'au fond'],
    ]
      .map(([depth, label]) => [depth, label, filteredTopics.filter((topic) => ageGroup(topic) === depth)])
      .filter(([, , items]) => items.length),
    [filteredTopics],
  );

  function toggleSaved(id) {
    setSaved((current) => {
      const next = new Set(current);
      const key = String(id);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  async function loadMore() {
    if (!nextCursor || loadingMore) return;
    const controller = new AbortController();
    loadMoreController.current = controller;
    setLoadingMore(true);
    setError('');
    try {
      const page = await fetchTopics(controller.signal, {
        cursor: nextCursor,
        search: search.trim(),
      });
      setTopics((current) => {
        const existing = new Set(current.map((topic) => String(topic.id)));
        return [...current, ...page.items.filter((topic) => !existing.has(String(topic.id)))];
      });
      setNextCursor(page.nextCursor);
    } catch (requestError) {
      if (requestError.name !== 'AbortError') setError(requestError.message);
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <section className="page-section board-page">
      <h1 className="page-title">Les morts parlent toujours</h1>
      <p className="page-lead">
        Chaque fosse s'enfonce avec le temps. Un râle la ramène à la surface. Touche une pierre pour lire la fosse.
      </p>
      <div className="board-tools">
        <div className="density-switch" role="group" aria-label="Taille des pierres">
          {[['mini', 'mini'], ['dense', 'dense'], ['airy', 'aéré']].map(([value, label]) => (
            <button
              type="button"
              key={value}
              aria-pressed={density === value}
              onClick={() => setDensity(value)}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="board-search cherche">
          <Icon name="search" />
          <input
            id="topic-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="chercher une fosse"
            aria-label="Chercher une fosse"
          />
          {/* <kbd>/</kbd> */}
        </label>
        <button
          className={`saved-filter garde-b ${savedOnly ? 'active' : ''}`}
          type="button"
          aria-pressed={savedOnly}
          onClick={() => setSavedOnly((value) => !value)}
        >
          {/* gardées           <span>{saved.size || ''}</span> */}
        </button>
        <span className="board-count compte" aria-live="polite">
          {filteredTopics.length} fosses chargées
        </span>
      </div>

      {loading && <LoadingMessage>Chargement des sujets et des réponses…</LoadingMessage>}
      {error && (
        <ErrorMessage
          onRetry={() => {
            setError('');
            setLoading(true);
            setRefreshKey((value) => value + 1);
          }}
        >
          {error}
        </ErrorMessage>
      )}
      {!loading && !error && filteredTopics.length === 0 && (
        <EmptyMessage className="vide-note">
          {topics.length ? 'Aucune pierre ne correspond à cette recherche.' : 'Aucun sujet n’a encore été publié.'}
        </EmptyMessage>
      )}
      {!loading && !error && (
        <div className={`topic-register density-${density}`}>
          {groups.map(([depth, label, items]) => (
            <section className="topic-stratum" data-depth={depth} key={label}>
              <h2 className="stratum-heading strate">
                {label}<small>{items.length}</small>
              </h2>
              <div className="stones-grid stones">
                {items.map((topic, index) => (
                  <TopicCard
                    key={topic.id}
                    topic={topic}
                    shape={index % 4}
                    depth={depth}
                    replies={replies.filter((reply) => String(reply.topic_id) === String(topic.id)).length}
                    onOpen={setSelected}
                    saved={saved.has(String(topic.id))}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
      {!loading && !error && nextCursor && (
        <button className="button button-primary load-more-topics" type="button" onClick={loadMore} disabled={loadingMore}>
          {loadingMore ? 'la terre résiste…' : 'Creuser plus profond'}
        </button>
      )}

      {selected && (
        <TopicDrawer
          key={selected.id}
          topic={selected}
          replies={replies}
          onClose={() => setSelected(null)}
          onRefresh={() => refresh()}
          saved={saved.has(String(selected.id))}
          onToggleSaved={toggleSaved}
        />
      )}
    </section>
  );
}
