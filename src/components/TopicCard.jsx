import Icon from './Icons.jsx';
import { apiAssetUrl } from '../services/apiClient.js';

function displayDate(value) {
  if (!value) return 'date inconnue';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'date inconnue';
  return date.toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function DefaultAvatar() {
  return (
    <svg className="topic-avatar topic-avatar-default" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="50" fill="var(--cendre)" />
      <circle cx="50" cy="38" r="17" fill="var(--suie)" />
      <path d="M20 86c3-19 15-29 30-29s27 10 30 29H20z" fill="var(--suie)" />
    </svg>
  );
}

export default function TopicCard({ topic, replies, onOpen, shape = 0, depth, saved }) {
  const title = topic.title || 'Sujet sans titre';
  const anonymous = topic.is_anonym === true || topic.is_anonym === 1
    || topic.is_anonym === '1' || topic.is_anonym === 'true';
  const author = anonymous ? 'sans visage' : topic?.user?.pseudo || 'membre';
  const avatar = !anonymous && typeof topic?.user === 'object'
    ? topic.user?.avatar_url || topic.user?.avatar
    : null;
  const avatarUrl = avatar
    ? (/^https?:\/\//i.test(avatar) ? avatar : apiAssetUrl(`/storage/${avatar}`))
    : null;
  const views = Number(topic.watch_topic) || 0;
  const created = new Date(topic.created_at);
  const date = Number.isNaN(created.getTime()) ? null : created;
  const visual = avatarUrl
    ? <img className="topic-avatar" src={avatarUrl} alt="" aria-hidden="true" />
    : <DefaultAvatar />;

  return (
    <article className={`topic-stone parcelle ${depth || ''} ${saved ? 'gardee' : ''} avec-avatar`.trim()}>
      <button
        className={`stone stone-link stone-shape-${shape % 4} s${shape % 4}`}
        type="button"
        onClick={() => onOpen(topic)}
        aria-label={`${title} — ${author}, ${views} ${views === 1 ? 'vue' : 'vues'}, ${replies} ${replies === 1 ? 'râle' : 'râles'}${date ? `, créé le ${date.toLocaleString('fr-FR')}` : ''}`}
      >
        {visual}
        <span className="stone-author st-auteur">{author}</span>
        <span className="stone-title st-t">{title}</span>
        <span className="stone-meta st-m">
          <span className="stone-stat st-vues" aria-label={`${views} ${views === 1 ? 'vue' : 'vues'}`}>
            <Icon name="eye" />
            <b>{views}</b>
          </span>
          <span className="stone-stat st-reponses" aria-label={`${replies} ${replies === 1 ? 'râle' : 'râles'}`}>
            <b>{replies}</b> {replies === 1 ? 'râle' : 'râles'}
          </span>
          {date && (
            <time className="stone-date st-date" dateTime={date.toISOString()}>
              <svg className="st-ico" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 3h12M6 21h12M8 3c0 5 3 7 4 9-1 2-4 4-4 9M16 3c0 5-3 7-4 9 1 2 4 4 4 9M10 19h4" />
              </svg>
              {displayDate(topic.created_at)}
            </time>
          )}
        </span>
      </button>
      <span className="stone-shadow sol" aria-hidden="true" />
      {/* <span className="tip">
        <span><em>{depth === 'surface' ? 'à la surface' : depth === 'under' ? 'sous la nappe' : 'au fond'}</em></span>
        <span><em>par </em>{author}</span>
        <span><em>{replies} {replies === 1 ? 'râle' : 'râles'}</em></span>
      </span> */}
    </article>
  );
}
