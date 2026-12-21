import { useCallback, useEffect, useMemo, useState } from 'react';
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

function readBoard(signal) {
  return Promise.all([fetchTopics(signal), fetchReplies(signal)]);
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
  const [replies, setReplies] = useState([]);
  const [search, setSearch] = useState('');
  const [density, setDensity] = useState('dense');
  const [savedOnly, setSavedOnly] = useState(false);
  const [saved, setSaved] = useState(readSavedTopics);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(async (signal) => {
    try {
      const [nextTopics, nextReplies] = await readBoard(signal);
      setTopics(nextTopics);
      setReplies(nextReplies);
      setError('');
    } catch (requestError) {
      if (requestError.name !== 'AbortError') setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    readBoard(controller.signal)
      .then(([nextTopics, nextReplies]) => {
        if (!active) return;
        setTopics(nextTopics);
        setReplies(nextReplies);
      })
      .catch((requestError) => {
        if (active && requestError.name !== 'AbortError') setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [refreshKey]);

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
    const query = search.trim().toLocaleLowerCase('fr');
    return [...topics]
      .filter((topic) => {
        const matchesQuery = !query
          || `${topic.title || ''} ${Array.isArray(topic.content) ? topic.content.join(' ') : topic.content || ''}`
            .toLocaleLowerCase('fr')
            .includes(query);
        return matchesQuery && (!savedOnly || saved.has(String(topic.id)));
      })
      .sort((left, right) => lastActivityAt(right) - lastActivityAt(left));
  }, [topics, search, savedOnly, saved]);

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
          <kbd>/</kbd>
        </label>
        <button
          className={`saved-filter garde-b ${savedOnly ? 'active' : ''}`}
          type="button"
          aria-pressed={savedOnly}
          onClick={() => setSavedOnly((value) => !value)}
        >
          gardées           <span>{saved.size || ''}</span>
        </button>
        <span className="board-count compte" aria-live="polite">
          {filteredTopics.length === topics.length
            ? `${topics.length} fosses`
            : `${filteredTopics.length} sur ${topics.length} fosses`}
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
