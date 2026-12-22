import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { createProfile, fetchProfiles, fetchUsers } from '../services/forumApi.js';
import { apiAssetUrl } from '../services/apiClient.js';
import { ErrorMessage, LoadingMessage } from '../components/StatusMessage.jsx';

function fingerprint(value) {
  if (!value) return 'empreinte indisponible';
  return String(value).match(/.{1,4}/g)?.join(' ') || String(value);
}

function readIdentity(token, signal) {
  return Promise.all([fetchProfiles(token, signal), fetchUsers(signal)]);
}

export default function IdentityPage() {
  const { token, user, signOut } = useAuth();
  const navigate = useNavigate();
  const [profiles, setProfiles] = useState([]);
  const [members, setMembers] = useState([]);
  const [bio, setBio] = useState('');
  const [avatar, setAvatar] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [burning, setBurning] = useState(false);
  const [error, setError] = useState('');
  const [logoutError, setLogoutError] = useState('');

  const load = useCallback(async (signal) => {
    try {
      const [nextProfiles, usersResponse] = await readIdentity(token, signal);
      setProfiles(nextProfiles);
      setMembers(usersResponse?.data ?? []);
      setError('');
    } catch (requestError) {
      if (requestError.name !== 'AbortError') setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    readIdentity(token, controller.signal)
      .then(([nextProfiles, usersResponse]) => {
        if (!active) return;
        setProfiles(nextProfiles);
        setMembers(usersResponse?.data ?? []);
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
  }, [token]);

  const profile = profiles.find((item) => (
    String(item.user_id ?? item.user?.id ?? '') === String(user?.id)
    || (item.pseudo && user?.pseudo && item.pseudo === user.pseudo)
  ));
  const otherMembers = members.filter((member) => String(member.id) !== String(user?.id));

  async function saveProfile(event) {
    event.preventDefault();
    if (!user?.id) return;
    if (avatar && (!avatar.type.startsWith('image/') || avatar.size > 2 * 1024 * 1024)) {
      setError('Choisis une image de 2 Mo maximum.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await createProfile({ userId: user.id, bio, avatar }, token);
      setLoading(true);
      await load();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function burnSeal() {
    setBurning(true);
    setLogoutError('');
    try {
      await signOut();
      navigate('/veillee');
    } catch (requestError) {
      setLogoutError(requestError.message);
    } finally {
      setBurning(false);
    }
  }

  return (
    <section className="page-section identity-page">
      <p className="eyebrow">ton âme</p>
      <h1 className="page-title">Ce qu’il reste de toi</h1>
      {loading && <LoadingMessage>Lecture du sceau et des profils…</LoadingMessage>}
      {error && (
        <ErrorMessage
          onRetry={() => {
            setError('');
            setLoading(true);
            load();
          }}
        >
          {error}
        </ErrorMessage>
      )}
      {!loading && !error && (
        <>
          <div className="identity-card">
            <div className="identity-heading">
              <span className="eyebrow">empreinte inscrite</span>
              <h2>{user?.pseudo || 'Identité sans pseudo'}</h2>
            </div>
            <dl className="identity-details">
              <div><dt>id</dt><dd>{user?.id || 'indisponible'}</dd></div>
              <div><dt>empreinte</dt><dd>{fingerprint(user?.fingerprint)}</dd></div>
              {/* <div><dt>clé privée</dt><dd>jamais transmise ni conservée par HiveQG</dd></div> */}
              {/* <div><dt>courriel · mot de passe</dt><dd>non utilisés</dd></div> */}
              {user?.fingerprint_end_date && (
                <div><dt>expiration de la clé</dt><dd>{new Date(user.fingerprint_end_date).toLocaleDateString('fr-FR')}</dd></div>
              )}
            </dl>
            {user?.public_key && (
              <details className="public-key-details">
                <summary>clé publique liée</summary>
                <textarea readOnly rows={7} value={user.public_key} />
              </details>
            )}
            {logoutError && <ErrorMessage>{logoutError}</ErrorMessage>}
            <button className="button button-quiet" type="button" onClick={burnSeal} disabled={burning}>
              {burning ? 'le sceau se consume…' : 'brûler le sceau'}
            </button>
          </div>

          <section className="profile-section">
            <h2 className="section-title">Profil</h2>
            {profile ? (
              <div className="profile-display">
                {profile.avatar && (
                  <img
                    src={profile.avatar.startsWith('http') ? profile.avatar : apiAssetUrl(`/storage/${profile.avatar}`)}
                    alt={`Avatar de ${profile.pseudo || user?.pseudo || 'ce membre'}`}
                    loading="lazy"
                  />
                )}
                <p>{profile.bio || 'Aucune biographie enregistrée.'}</p>
                <p className="field-note">L’API ne fournit pas encore de route de modification du profil.</p>
              </div>
            ) : (
              <form className="profile-form" onSubmit={saveProfile}>
                <label className="field-label" htmlFor="profile-bio">Biographie</label>
                <textarea
                  id="profile-bio"
                  rows={4}
                  maxLength={2000}
                  value={bio}
                  onChange={(event) => setBio(event.target.value)}
                />
                <label className="field-label" htmlFor="profile-avatar">Avatar (optionnel, 2 Mo maximum)</label>
                <input
                  id="profile-avatar"
                  type="file"
                  accept="image/png,image/jpeg,image/gif"
                  onChange={(event) => setAvatar(event.target.files?.[0] ?? null)}
                />
                <button className="button button-primary" type="submit" disabled={saving}>
                  {saving ? 'enregistrement…' : 'créer mon profil'}
                </button>
              </form>
            )}
          </section>

          <section className="trust-section">
            <h2 className="section-title">Toile de confiance</h2>
            <p className="field-note">
              Les pactes ne sont pas disponibles : l’API ne propose pas de route pour les enregistrer.
            </p>
            {otherMembers.length === 0 ? (
              <p className="empty-copy">Aucun autre membre n’est retourné par l’API.</p>
            ) : (
              <ul className="member-list">
                {otherMembers.map((member) => (
                  <li key={member.id}>
                    <span className="member-details">
                      {member.pseudo || 'sans pseudo'}
                      <small>{fingerprint(member.fingerprint)}</small>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </section>
  );
}
