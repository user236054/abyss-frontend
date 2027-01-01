import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { createProfile, fetchProfiles } from '../services/forumApi.js';
import { apiAssetUrl } from '../services/apiClient.js';
import { ErrorMessage, LoadingMessage } from '../components/StatusMessage.jsx';

function fingerprint(value) {
  if (!value) return 'empreinte indisponible';
  return String(value).match(/.{1,4}/g)?.join(' ') || String(value);
}

export default function IdentityPage() {
  const { token, user, signOut } = useAuth();
  const navigate = useNavigate();
  const [profiles, setProfiles] = useState([]);
  const [bio, setBio] = useState('');
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [burning, setBurning] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [logoutError, setLogoutError] = useState('');

  const load = useCallback(async (signal) => {
    try {
      const nextProfiles = await fetchProfiles(token, signal);
      setProfiles(nextProfiles);
      setBio(nextProfiles[0]?.bio || '');
      setError('');
    } catch (requestError) {
      if (requestError.name !== 'AbortError') setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  useEffect(() => {
    if (!success) return undefined;
    const timer = window.setTimeout(() => setSuccess(''), 1800);
    return () => window.clearTimeout(timer);
  }, [success]);

  useEffect(() => {
    return () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    };
  }, [avatarPreview]);

  const profile = profiles[0] || null;
  const avatarUrl = profile?.avatar_url
    || (profile?.avatar
    ? (/^https?:\/\//i.test(profile.avatar) ? profile.avatar : apiAssetUrl(`/storage/${profile.avatar}`))
    : null);

  async function saveProfile(event) {
    event.preventDefault();
    if (bio.length > 500) {
      setError('La biographie ne peut pas dépasser 500 caractères.');
      return;
    }
    if (avatarFile && (!['image/jpeg', 'image/png', 'image/webp'].includes(avatarFile.type)
      || avatarFile.size > 2 * 1024 * 1024)) {
      setError('Choisis une photo JPG, PNG ou WebP de 2 Mo maximum.');
      return;
    }
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await createProfile({ bio, avatar: avatarFile, removeAvatar }, token);
      setAvatarFile(null);
      setAvatarPreview(null);
      setRemoveAvatar(false);
      setLoading(true);
      setSuccess('Profil enregistré.');
      await load();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function signOutAndReturn() {
    setBurning(true);
    setLogoutError('');
    try {
      await signOut();
      navigate('/obole', { replace: true });
    } catch (requestError) {
      setLogoutError(requestError.message);
    } finally {
      setBurning(false);
    }
  }

  function clearAvatar() {
    setAvatarFile(null);
    setAvatarPreview(null);
    setRemoveAvatar(Boolean(profile?.avatar));
  }

  return (
    <section className="page-section identity-page maquette-page">
      <h1 className="page-title">Ce qu’il reste de toi</h1>
      {loading && <LoadingMessage>Lecture du sceau et du profil…</LoadingMessage>}
      {error && (
        <ErrorMessage
          onRetry={() => {
            setError('');
            setLoading(true);
            void load();
          }}
        >
          {error}
        </ErrorMessage>
      )}
      {!loading && (
        <div className="maquette-profile">
          <aside className="maquette-profile-aside">
            {avatarPreview || (avatarUrl && !removeAvatar) ? (
              <img
                className="maquette-avatar"
                src={avatarPreview || avatarUrl}
                alt="Photo de profil"
              />
            ) : (
              <div className="maquette-avatar maquette-avatar-empty" role="img" aria-label="Aucune photo de profil" />
            )}
            <div className="maquette-photo-actions">
              <label className="maquette-button secondary" htmlFor="profile-avatar">Changer</label>
              <input
                id="profile-avatar"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => {
                  const file = event.target.files?.[0] ?? null;
                  setAvatarFile(file);
                  setAvatarPreview(file ? URL.createObjectURL(file) : null);
                  setRemoveAvatar(false);
                  event.target.value = '';
                }}
              />
              {(avatarFile || profile?.avatar) && (
                <button className="maquette-danger" type="button" onClick={clearAvatar}>supprimer</button>
              )}
            </div>
            <p className="field-note">JPG, PNG ou WebP, 2 Mo maximum.</p>
            <dl className="maquette-identity-details">
              <dt>pseudo</dt><dd>{user?.pseudo || 'sans pseudo'}</dd>
              <dt>empreinte</dt><dd>{fingerprint(user?.fingerprint)}</dd>
            </dl>
          </aside>
          <div className="maquette-profile-main">
            <form className="maquette-bio-form" onSubmit={saveProfile}>
              <h2>Ta biographie</h2>
              <textarea
                id="profile-bio"
                className="maquette-bio"
                maxLength={500}
                value={bio}
                onChange={(event) => setBio(event.target.value)}
                placeholder="Qui étais-tu ?"
                aria-label="Biographie"
              />
              <div className="maquette-bio-actions">
                <span className="field-note">{bio.length} / 500</span>
                <span>
                  <button className="maquette-danger" type="button" onClick={() => setBio('')}>effacer</button>
                  <button className="maquette-button" type="submit" disabled={saving}>
                    {saving ? 'enregistrement…' : 'Enregistrer'}
                  </button>
                </span>
              </div>
              {success && <p className="maquette-success" role="status">{success}</p>}
            </form>
            {user?.public_key && (
              <section className="maquette-profile-section">
                <h2>Ta clé</h2>
                <details className="public-key-details">
                  <summary>clé publique liée</summary>
                  <textarea readOnly rows={7} value={user.public_key} />
                </details>
              </section>
            )}
            <section className="maquette-profile-section">
              <h2>Partir</h2>
              {logoutError && <ErrorMessage>{logoutError}</ErrorMessage>}
              <button className="maquette-button secondary" type="button" onClick={signOutAndReturn} disabled={burning}>
                {burning ? 'déconnexion…' : 'Se déconnecter'}
              </button>
            </section>
          </div>
        </div>
      )}
    </section>
  );
}
