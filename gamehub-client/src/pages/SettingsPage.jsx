import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getProfileByUsername, updateProfile } from '../api/profileApi';
import ThemeSwitcher from '../components/ThemeSwitcher';
import Spinner from '../components/Spinner';
import './SettingsPage.css';

export default function SettingsPage() {
  const { user } = useAuth();
  const [bio, setBio] = useState('');
  const [profilePictureUrl, setProfilePictureUrl] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!user?.username) return;
    setLoading(true);
    getProfileByUsername(user.username)
      .then(data => {
        setBio(data.bio ?? '');
        setProfilePictureUrl(data.profilePictureUrl ?? '');
      })
      .catch(err => console.error('Failed to load profile:', err))
      .finally(() => setLoading(false));
  }, [user?.username]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    setSubmitting(true);

    try {
      await updateProfile({
        bio: bio || null,
        profilePictureUrl: profilePictureUrl || null,
      });
      setMessage('Profile updated!');
    } catch (err) {
      console.error('Failed to update profile:', err);
      setError('Failed to update profile.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="settings-page">
      <div className="settings-container">
        <h1>Settings</h1>

        <section className="settings-section">
          <h2>Edit Profile</h2>
          {loading ? (
            <Spinner />
          ) : (
          <form onSubmit={handleSubmit} className="settings-form">
            {message && <p className="settings-message settings-message--success">{message}</p>}
            {error && <p className="settings-message settings-message--error">{error}</p>}

            <div className="settings-field">
              <label className="settings-label" htmlFor="settings-bio">Bio</label>
              <textarea
                className="settings-input"
                id="settings-bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                maxLength={500}
                rows={3}
                placeholder="Tell us about yourself…"
              />
            </div>

            <div className="settings-field">
              <label className="settings-label" htmlFor="settings-avatar">Profile Picture URL</label>
              <input
                className="settings-input"
                id="settings-avatar"
                value={profilePictureUrl}
                onChange={(e) => setProfilePictureUrl(e.target.value)}
                placeholder="https://example.com/avatar.jpg"
              />
            </div>

            <button type="submit" className="submit-btn" disabled={submitting || loading}>
              {submitting ? 'Saving…' : 'Save'}
            </button>
          </form>
          )}
        </section>

        <section className="settings-section">
          <ThemeSwitcher />
        </section>
      </div>
    </div>
  );
}
