'use client';

import { useCallback, useEffect, useState } from 'react';
import { useToast } from '@/components/ui/ToastProvider';

const WEEKDAYS = [
  { id: 1, label: 'Sen' },
  { id: 2, label: 'Sel' },
  { id: 3, label: 'Rab' },
  { id: 4, label: 'Kam' },
  { id: 5, label: 'Jum' },
  { id: 6, label: 'Sab' },
  { id: 0, label: 'Min' }
];

const DEFAULT_WELCOME_TEXT = 'Halo kak! Terima kasih sudah menghubungi kami. Ada yang bisa kami bantu hari ini?';

export default function SettingsPage() {
  const { showToast } = useToast();
  const [accounts, setAccounts] = useState([]);
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [isBotEnabled, setIsBotEnabled] = useState(true);
  const [isAutoReplyEnabled, setIsAutoReplyEnabled] = useState(true);
  const [welcomeEnabled, setWelcomeEnabled] = useState(true);
  const [welcomeReply, setWelcomeReply] = useState(DEFAULT_WELCOME_TEXT);
  const [defaultReply, setDefaultReply] = useState('');
  const [fallbackReply, setFallbackReply] = useState('');
  const [businessHoursEnabled, setBusinessHoursEnabled] = useState(false);
  const [bhStart, setBhStart] = useState('09:00');
  const [bhEnd, setBhEnd] = useState('17:00');
  const [bhDays, setBhDays] = useState([1, 2, 3, 4, 5]);
  const [timezone, setTimezone] = useState('Asia/Jakarta');
  const [minDelaySeconds, setMinDelaySeconds] = useState(5);
  const [maxRepliesPerHour, setMaxRepliesPerHour] = useState(60);
  const [retentionDays, setRetentionDays] = useState(30);
  const [logRetentionDays, setLogRetentionDays] = useState(14);
  const [handoverPauseMinutes, setHandoverPauseMinutes] = useState(1440);
  const [storageStats, setStorageStats] = useState(null);
  const [cleaning, setCleaning] = useState(false);

  const loadSettings = useCallback(
    async (accId = '') => {
      setLoading(true);
      try {
        const res = await fetch(`/api/settings${accId ? `?accountId=${encodeURIComponent(accId)}` : ''}`, {
          cache: 'no-store'
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          setAccounts(data.accounts || []);
          setSelectedAccountId(data.selectedAccountId || '');
          setStorageStats(data.storageStats || null);
          const s = data.settings;
          if (s) {
            setIsBotEnabled(Boolean(s.isBotEnabled));
            setIsAutoReplyEnabled(Boolean(s.isAutoReplyEnabled));
            setWelcomeEnabled(s.businessHoursJson?.welcomeEnabled !== false);
            setWelcomeReply(s.businessHoursJson?.welcomeReply || DEFAULT_WELCOME_TEXT);
            setDefaultReply(s.defaultReply || '');
            setFallbackReply(s.fallbackReply || '');
            setBusinessHoursEnabled(Boolean(s.businessHoursEnabled));
            setBhStart(s.businessHoursJson?.start || '09:00');
            setBhEnd(s.businessHoursJson?.end || '17:00');
            setBhDays(Array.isArray(s.businessHoursJson?.days) ? s.businessHoursJson.days : [1, 2, 3, 4, 5]);
            setTimezone(s.timezone || 'Asia/Jakarta');
            setMinDelaySeconds(s.minDelaySeconds ?? 5);
            setMaxRepliesPerHour(s.maxRepliesPerHour ?? 60);
            setRetentionDays(s.retentionDays ?? 30);
            setLogRetentionDays(s.logRetentionDays ?? 14);
            setHandoverPauseMinutes(s.handoverPauseMinutes ?? 1440);
          }
        }
      } catch (_) {
        showToast('Gagal memuat pengaturan bot.', 'ri-error-warning-line');
      } finally {
        setLoading(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  function toggleDay(dayId) {
    setBhDays((prev) => (prev.includes(dayId) ? prev.filter((d) => d !== dayId) : [...prev, dayId]));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!selectedAccountId) return;
    setSaving(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instagramAccountId: selectedAccountId,
          isBotEnabled,
          isAutoReplyEnabled,
          defaultReply,
          fallbackReply,
          businessHoursEnabled,
          businessHoursJson: {
            start: bhStart,
            end: bhEnd,
            days: bhDays,
            welcomeEnabled,
            welcomeReply: welcomeReply.trim() || DEFAULT_WELCOME_TEXT
          },
          timezone,
          minDelaySeconds: Number(minDelaySeconds),
          maxRepliesPerHour: Number(maxRepliesPerHour),
          retentionDays: Number(retentionDays),
          logRetentionDays: Number(logRetentionDays),
          handoverPauseMinutes: Number(handoverPauseMinutes)
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(data.error || 'Gagal menyimpan pengaturan.', 'ri-error-warning-line');
        return;
      }
      showToast('Pengaturan bot & retensi tersimpan ke MySQL');
      await loadSettings(selectedAccountId);
    } catch (_) {
      showToast('Gagal menghubungi server.', 'ri-error-warning-line');
    } finally {
      setSaving(false);
    }
  }

  async function handleRunCleanupNow() {
    if (!selectedAccountId) return;
    setCleaning(true);
    try {
      const res = await fetch('/api/settings/cleanup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ instagramAccountId: selectedAccountId })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(data.error || 'Gagal membersihkan data kedaluwarsa.', 'ri-error-warning-line');
        return;
      }
      const s = data.summary || {};
      showToast(
        `Pembersihan selesai: ${s.deletedMessages || 0} pesan & ${s.deletedConversations || 0} percakapan kedaluwarsa dihapus`
      );
      await loadSettings(selectedAccountId);
    } catch (_) {
      showToast('Gagal menjalankan pembersihan data.', 'ri-error-warning-line');
    } finally {
      setCleaning(false);
    }
  }

  return (
    <div className="settings-grid">
      <article className="card">
        <div className="card-header">
          <div className="card-title-group">
            <div className="card-icon">
              <i className="ri-settings-4-line" aria-hidden="true" />
            </div>
            <div>
              <h3 className="card-title">Pengaturan Otomasi, Jam Kerja &amp; Retensi</h3>
              <p className="card-desc">Konfigurasi bot per akun Instagram tanpa mengubah kode sumber</p>
            </div>
          </div>

          {accounts.length > 0 && (
            <select
              className="form-select"
              style={{ width: 'auto', minWidth: '160px' }}
              value={selectedAccountId}
              onChange={(e) => loadSettings(e.target.value)}
              aria-label="Pilih akun Instagram"
            >
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  @{acc.username}
                </option>
              ))}
            </select>
          )}
        </div>

        {loading ? (
          <p className="card-desc">Memuat pengaturan...</p>
        ) : accounts.length === 0 ? (
          <p className="card-desc">
            Hubungkan akun Instagram di halaman <strong>Akun &amp; Koneksi</strong> untuk mengonfigurasi pengaturan
            bot.
          </p>
        ) : (
          <form id="settingsForm" className="form-grid" onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="login-check">
                <input
                  type="checkbox"
                  checked={isBotEnabled}
                  onChange={(e) => setIsBotEnabled(e.target.checked)}
                />
                <span>Aktifkan Bot Utama</span>
              </label>
            </div>
            <div className="form-group">
              <label className="login-check">
                <input
                  type="checkbox"
                  checked={isAutoReplyEnabled}
                  onChange={(e) => setIsAutoReplyEnabled(e.target.checked)}
                />
                <span>Aktifkan Balasan Otomatis</span>
              </label>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="settingTimezone">
                Zona Waktu
              </label>
              <input
                id="settingTimezone"
                className="form-input"
                type="text"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="settingRetention">
                Retensi Riwayat Percakapan (Hari)
              </label>
              <input
                id="settingRetention"
                className="form-input"
                type="number"
                min={1}
                max={365}
                value={retentionDays}
                onChange={(e) => setRetentionDays(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="settingLogRetention">
                Retensi Log Aktivitas (Hari)
              </label>
              <input
                id="settingLogRetention"
                className="form-input"
                type="number"
                min={1}
                max={365}
                value={logRetentionDays}
                onChange={(e) => setLogRetentionDays(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="settingMinDelay">
                Jeda Minimum Balasan (Detik)
              </label>
              <input
                id="settingMinDelay"
                className="form-input"
                type="number"
                min={0}
                max={120}
                value={minDelaySeconds}
                onChange={(e) => setMinDelaySeconds(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="settingMaxHourly">
                Maksimum Balasan / Jam
              </label>
              <input
                id="settingMaxHourly"
                className="form-input"
                type="number"
                min={1}
                max={500}
                value={maxRepliesPerHour}
                onChange={(e) => setMaxRepliesPerHour(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="settingHandoverPause">
                Durasi Jeda Handover Manual (Menit)
              </label>
              <input
                id="settingHandoverPause"
                className="form-input"
                type="number"
                min={0}
                max={10080}
                value={handoverPauseMinutes}
                onChange={(e) => setHandoverPauseMinutes(e.target.value)}
                required
              />
            </div>

            <div className="form-group full">
              <label className="login-check" style={{ marginBottom: '8px' }}>
                <input
                  type="checkbox"
                  checked={businessHoursEnabled}
                  onChange={(e) => setBusinessHoursEnabled(e.target.checked)}
                />
                <span>Batasi Otomasi Sesuai Jam Operasional</span>
              </label>
              {businessHoursEnabled && (
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                  <input
                    className="form-input"
                    style={{ width: '120px' }}
                    type="time"
                    value={bhStart}
                    onChange={(e) => setBhStart(e.target.value)}
                  />
                  <span>s/d</span>
                  <input
                    className="form-input"
                    style={{ width: '120px' }}
                    type="time"
                    value={bhEnd}
                    onChange={(e) => setBhEnd(e.target.value)}
                  />
                  <div className="filter-pills">
                    {WEEKDAYS.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        className={`pill-btn ${bhDays.includes(d.id) ? 'active' : ''}`.trim()}
                        onClick={() => toggleDay(d.id)}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="form-group full">
              <label className="login-check" style={{ marginBottom: '8px' }}>
                <input
                  type="checkbox"
                  checked={welcomeEnabled}
                  onChange={(e) => setWelcomeEnabled(e.target.checked)}
                />
                <span>Kirim Sapaan Otomatis saat Pelanggan DM Pertama Kali</span>
              </label>
              {welcomeEnabled && (
                <textarea
                  id="settingWelcomeReply"
                  className="form-textarea"
                  placeholder={DEFAULT_WELCOME_TEXT}
                  value={welcomeReply}
                  onChange={(e) => setWelcomeReply(e.target.value)}
                />
              )}
            </div>

            <div className="form-group full">
              <label className="form-label" htmlFor="settingDefaultReply">
                Balasan Di Luar Jam Operasional (Default Reply)
              </label>
              <textarea
                id="settingDefaultReply"
                className="form-textarea"
                placeholder="Contoh: Halo! Saat ini di luar jam operasional kami. Pesan Anda akan kami balas saat toko buka."
                value={defaultReply}
                onChange={(e) => setDefaultReply(e.target.value)}
              />
            </div>

            <div className="form-group full">
              <label className="form-label" htmlFor="settingFallback">
                Fallback Reply (jika tidak ada rule cocok)
              </label>
              <textarea
                id="settingFallback"
                className="form-textarea"
                placeholder="Contoh: Terima kasih sudah menghubungi kami, silakan tulis pertanyaan spesifik Anda."
                value={fallbackReply}
                onChange={(e) => setFallbackReply(e.target.value)}
              />
            </div>

            <div
              className="form-group full"
              style={{ display: 'flex', flexDirection: 'row', justifyContent: 'flex-end', paddingTop: '8px' }}
            >
              <button className="btn btn-primary" type="submit" disabled={saving}>
                <i className="ri-save-3-line" aria-hidden="true" />
                <span>{saving ? 'Menyimpan...' : 'Simpan Pengaturan'}</span>
              </button>
            </div>
          </form>
        )}
      </article>

      <article className="card">
        <div className="card-header">
          <div className="card-title-group">
            <div className="card-icon">
              <i className="ri-shield-star-line" aria-hidden="true" />
            </div>
            <div>
              <h3 className="card-title">Keamanan &amp; Retensi Data</h3>
              <p className="card-desc">Kebijakan penyimpanan sementara dan proteksi kredensial</p>
            </div>
          </div>
        </div>

        <div className="quota-meter">
          <div className="quota-head">
            <span>Enkripsi Token &amp; Secret</span>
            <span className="badge badge-green">Server-Only</span>
          </div>
          <p className="card-desc">
            Access token dienkripsi dengan AES-256-GCM sebelum masuk MySQL. Secret Meta dan sesi tidak pernah dikirim
            ke browser.
          </p>
        </div>

        <div className="quota-meter">
          <div className="quota-head">
            <span>Pembersihan Otomatis (Cron Job)</span>
            <span className="badge badge-blue">cPanel / CLI</span>
          </div>
          <p className="card-desc">
            Jalankan <code>node scripts/cleanup.js</code> atau <code>POST /api/cron/cleanup</code> secara berkala untuk
            menghapus pesan, percakapan, webhook, dan log kedaluwarsa tanpa menyentuh rule permanen, pengaturan bot,
            maupun data akun Instagram.
          </p>
        </div>

        {storageStats && (
          <div className="quota-meter">
            <div className="quota-head">
              <span>Data Sementara Tersimpan</span>
              <span className="badge badge-cyan">{storageStats.expiredMessagesCount} kedaluwarsa</span>
            </div>
            <p className="card-desc" style={{ marginBottom: '10px' }}>
              Percakapan: <strong>{storageStats.conversationsCount}</strong> &bull; Pesan:{' '}
              <strong>{storageStats.messagesCount}</strong> &bull; Log aktivitas:{' '}
              <strong>{storageStats.logsCount}</strong>
            </p>
            <button
              className="btn btn-secondary btn-sm"
              type="button"
              disabled={cleaning}
              onClick={handleRunCleanupNow}
            >
              <i className="ri-delete-bin-6-line" aria-hidden="true" />
              <span>{cleaning ? 'Membersihkan...' : 'Bersihkan Data Kedaluwarsa Sekarang'}</span>
            </button>
          </div>
        )}
      </article>
    </div>
  );
}
