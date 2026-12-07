'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/ui/ToastProvider';

export default function ProfilePage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState(null);
  const [name, setName] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const loadProfile = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/auth/profile', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.user) {
        setProfile(data.user);
        setName(data.user.name || '');
      } else {
        showToast(data.error || 'Gagal memuat data profil.', 'ri-error-warning-line');
      }
    } catch (_) {
      showToast('Gagal menghubungi server.', 'ri-error-warning-line');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  async function handleSubmit(e) {
    e.preventDefault();

    if (newPassword && newPassword !== confirmPassword) {
      showToast('Konfirmasi kata sandi baru tidak cocok.', 'ri-error-warning-line');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          currentPassword,
          newPassword
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(data.error || 'Gagal memperbarui profil.', 'ri-error-warning-line');
        return;
      }

      setProfile(data.user);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast('Profil berhasil diperbarui');
      router.refresh();
    } catch (_) {
      showToast('Terjadi kesalahan jaringan saat menyimpan profil.', 'ri-error-warning-line');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="toolbar-row">
        <div>
          <h2 className="card-title">Profil Pengguna</h2>
          <p className="card-desc">Kelola informasi akun dan keamanan kata sandi workspace Anda.</p>
        </div>
      </div>

      {loading ? (
        <div className="card" style={{ padding: '28px', textAlign: 'center' }}>
          <p className="card-desc">Memuat profil...</p>
        </div>
      ) : (
        <div className="settings-grid">
          <section className="card">
            <div className="card-header">
              <div className="card-title-group">
                <div className="card-icon">
                  <i className="ri-user-3-line" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="card-title">{profile?.name || 'Pengguna'}</h3>
                  <p className="card-desc">{profile?.email || '-'}</p>
                </div>
              </div>
              <span className="badge badge-blue">{profile?.role || 'USER'}</span>
            </div>

            <div className="account-metrics" style={{ marginTop: '12px' }}>
              <div>
                <div className="account-metric-val">{profile?._count?.instagramAccounts ?? 0}</div>
                <div className="account-metric-lbl">Akun IG</div>
              </div>
              <div>
                <div className="account-metric-val">{profile?._count?.sessions ?? 0}</div>
                <div className="account-metric-lbl">Sesi Aktif</div>
              </div>
              <div>
                <div className="account-metric-val">
                  {profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString('id-ID') : '-'}
                </div>
                <div className="account-metric-lbl">Bergabung</div>
              </div>
            </div>
          </section>

          <form className="card" onSubmit={handleSubmit}>
            <div className="card-header">
              <div className="card-title-group">
                <div className="card-icon">
                  <i className="ri-shield-user-line" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="card-title">Edit Profil &amp; Kata Sandi</h3>
                  <p className="card-desc">Kosongkan kolom kata sandi jika hanya ingin mengubah nama.</p>
                </div>
              </div>
            </div>

            <div className="form-grid" style={{ marginTop: '14px' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="profileName">
                  Nama Lengkap
                </label>
                <input
                  id="profileName"
                  className="form-input"
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="profileEmail">
                  Email Login
                </label>
                <input
                  id="profileEmail"
                  className="form-input"
                  type="email"
                  value={profile?.email || ''}
                  disabled
                  readOnly
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="profileCurrentPass">
                  Kata Sandi Saat Ini
                </label>
                <input
                  id="profileCurrentPass"
                  className="form-input"
                  type="password"
                  placeholder="Isi jika ingin mengganti kata sandi"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="profileNewPass">
                  Kata Sandi Baru
                </label>
                <input
                  id="profileNewPass"
                  className="form-input"
                  type="password"
                  minLength={8}
                  placeholder="Minimal 8 karakter"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>

              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-label" htmlFor="profileConfirmPass">
                  Konfirmasi Kata Sandi Baru
                </label>
                <input
                  id="profileConfirmPass"
                  className="form-input"
                  type="password"
                  minLength={8}
                  placeholder="Ulangi kata sandi baru"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
            </div>

            <div className="action-row" style={{ justifyContent: 'flex-end', marginTop: '18px' }}>
              <button className="btn btn-primary" type="submit" disabled={saving}>
                <i className="ri-save-3-line" aria-hidden="true" />
                <span>{saving ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
