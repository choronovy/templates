'use client';

import { useCallback, useEffect, useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/ToastProvider';

function statusBadgeClass(status) {
  if (status === 'CONNECTED') return 'badge-green';
  if (status === 'EXPIRED' || status === 'REVOKED' || status === 'ERROR') return 'badge-amber';
  return 'badge-blue';
}

export default function AccountsPage() {
  const { showToast } = useToast();
  const [accounts, setAccounts] = useState([]);
  const [oauthConfigured, setOauthConfigured] = useState(false);
  const [zernioConfigured, setZernioConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [oauthInfoOpen, setOauthInfoOpen] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [busyId, setBusyId] = useState('');

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/instagram/accounts', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setAccounts(data.accounts || []);
        setOauthConfigured(Boolean(data.oauthConfigured));
        setZernioConfigured(Boolean(data.zernioConfigured));
      } else {
        showToast(data.error || 'Gagal memuat akun Instagram.', 'ri-error-warning-line');
      }
    } catch (_) {
      showToast('Koneksi gagal saat memuat akun.', 'ri-error-warning-line');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAccounts();
    const params = new URLSearchParams(window.location.search);
    const connected = params.get('connected');
    const oauthErr = params.get('oauth_error');
    if (connected) {
      showToast(`Akun @${connected} berhasil terhubung!`);
      window.history.replaceState({}, '', '/accounts');
    } else if (oauthErr) {
      showToast(oauthErr, 'ri-error-warning-line');
      window.history.replaceState({}, '', '/accounts');
    }
  }, [loadAccounts, showToast]);

  function handleStartZernio() {
    if (!zernioConfigured) {
      setOauthInfoOpen(true);
      return;
    }
    window.location.href = '/api/zernio/connect';
  }

  function handleStartMetaDirect() {
    if (!oauthConfigured) {
      setOauthInfoOpen(true);
      return;
    }
    window.location.href = '/api/instagram/connect';
  }

  async function handleVerifyConnection(accountId) {
    setBusyId(accountId);
    try {
      const res = await fetch(`/api/instagram/accounts/${accountId}/verify`, { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(data.error || 'Koneksi akun bermasalah.', 'ri-error-warning-line');
      } else {
        showToast(`Koneksi @${data.account?.username} aktif & terverifikasi`);
      }
      await loadAccounts();
    } catch (_) {
      showToast('Gagal memverifikasi koneksi.', 'ri-error-warning-line');
    } finally {
      setBusyId('');
    }
  }

  async function handleRefreshToken(accountId) {
    setBusyId(accountId);
    try {
      const res = await fetch(`/api/instagram/accounts/${accountId}/refresh`, { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(data.error || 'Gagal memperbarui token.', 'ri-error-warning-line');
      } else {
        showToast('Token akses berhasil diperbarui');
      }
      await loadAccounts();
    } catch (_) {
      showToast('Terjadi kesalahan jaringan saat refresh token.', 'ri-error-warning-line');
    } finally {
      setBusyId('');
    }
  }

  async function handleDisconnect(account, permanentDelete = false) {
    setBusyId(account.id);
    try {
      const res = await fetch(`/api/instagram/accounts/${account.id}/disconnect`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ permanentDelete })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        showToast(data.error || 'Gagal memutus koneksi akun.', 'ri-error-warning-line');
      } else {
        showToast(permanentDelete ? 'Akun dihapus dari workspace' : 'Koneksi akun diputus');
      }
      setConfirmTarget(null);
      await loadAccounts();
    } catch (_) {
      showToast('Gagal memproses permintaan.', 'ri-error-warning-line');
    } finally {
      setBusyId('');
    }
  }

  return (
    <>
      <div className="toolbar-row">
        <div>
          <h2 className="card-title">Daftar Akun Instagram Profesional</h2>
          <p className="card-desc">
            Hubungkan melalui Zernio (tanpa App Review Meta sendiri) atau langsung lewat Meta OAuth resmi.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button className="btn btn-secondary" type="button" onClick={() => setOauthInfoOpen(true)}>
            <i className="ri-shield-check-line" aria-hidden="true" />
            <span>Panduan Setup</span>
          </button>
          <button className="btn btn-secondary" type="button" onClick={handleStartMetaDirect}>
            <i className="ri-links-line" aria-hidden="true" />
            <span>Meta Langsung</span>
          </button>
          <button className="btn btn-primary" type="button" onClick={handleStartZernio}>
            <i className="ri-instagram-line" aria-hidden="true" />
            <span>Hubungkan via Zernio</span>
          </button>
        </div>
      </div>

      {!zernioConfigured && !oauthConfigured && !loading && (
        <div className="card" style={{ marginBottom: '18px', borderColor: 'rgba(245, 196, 81, 0.45)' }}>
          <div className="card-header" style={{ marginBottom: '6px' }}>
            <div className="card-title-group">
              <div className="card-icon" style={{ color: 'var(--brand-amber)' }}>
                <i className="ri-alert-line" aria-hidden="true" />
              </div>
              <div>
                <h3 className="card-title">Kredensial Zernio Belum Diisi di Server</h3>
                <p className="card-desc">
                  Isi <code>ZERNIO_API_KEY</code>, <code>ZERNIO_REDIRECT_URI</code>, dan{' '}
                  <code>ZERNIO_WEBHOOK_SECRET</code> di file <code>.env</code> server untuk menghubungkan akun via
                  Zernio.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      <div id="accountsGrid" className="accounts-grid">
        {loading ? (
          <div className="card" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '28px' }}>
            <p className="card-desc">Memuat daftar akun Instagram...</p>
          </div>
        ) : accounts.length === 0 ? (
          <div className="card" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '32px 20px' }}>
            <p className="card-desc">
              Belum ada akun Instagram terhubung. Klik <strong>Hubungkan via Zernio</strong> untuk menyambungkan akun
              Instagram Business/Creator Anda.
            </p>
          </div>
        ) : (
          accounts.map((acc) => {
            const isZernio = acc.provider === 'ZERNIO';
            return (
              <article key={acc.id} className="account-card">
                <div className="account-head">
                  <div className="account-id-block">
                    <div className="card-icon">
                      <i className="ri-instagram-line" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="card-title">@{acc.username}</h3>
                      <span className="card-desc">
                        {isZernio ? 'Zernio' : 'Meta Direct'} &bull; {acc.accountType}
                      </span>
                    </div>
                  </div>
                  <span className={`badge ${statusBadgeClass(acc.connectionStatus)}`}>{acc.connectionStatus}</span>
                </div>

                <div className="account-metrics">
                  <div>
                    <div className="account-metric-val">{acc._count?.rules ?? 0}</div>
                    <div className="account-metric-lbl">Rules</div>
                  </div>
                  <div>
                    <div className="account-metric-val">{acc._count?.conversations ?? 0}</div>
                    <div className="account-metric-lbl">Percakapan</div>
                  </div>
                  <div>
                    <div className="account-metric-val">
                      {isZernio
                        ? 'Dikelola Zernio'
                        : acc.tokenExpiresAt
                        ? new Date(acc.tokenExpiresAt).toLocaleDateString('id-ID')
                        : '-'}
                    </div>
                    <div className="account-metric-lbl">Masa Token</div>
                  </div>
                </div>

                {acc.lastError && (
                  <p className="card-desc" style={{ color: 'var(--brand-amber)' }}>
                    Peringatan: {acc.lastError}
                  </p>
                )}

                <div className="action-row" style={{ justifyContent: 'flex-end', marginTop: 'auto', flexWrap: 'wrap' }}>
                  <button
                    className="btn btn-secondary btn-sm"
                    type="button"
                    disabled={busyId === acc.id || acc.connectionStatus === 'DISCONNECTED'}
                    onClick={() => handleVerifyConnection(acc.id)}
                  >
                    <i className="ri-shield-check-line" aria-hidden="true" />
                    <span>Cek Koneksi</span>
                  </button>
                  {acc.connectionStatus === 'CONNECTED' && !isZernio ? (
                    <button
                      className="btn btn-secondary btn-sm"
                      type="button"
                      disabled={busyId === acc.id}
                      onClick={() => handleRefreshToken(acc.id)}
                    >
                      <i className="ri-refresh-line" aria-hidden="true" />
                      <span>{busyId === acc.id ? 'Memproses...' : 'Refresh Token'}</span>
                    </button>
                  ) : acc.connectionStatus !== 'CONNECTED' ? (
                    <button
                      className="btn btn-primary btn-sm"
                      type="button"
                      disabled={busyId === acc.id}
                      onClick={isZernio ? handleStartZernio : handleStartMetaDirect}
                    >
                      <i className="ri-instagram-line" aria-hidden="true" />
                      <span>Hubungkan Ulang</span>
                    </button>
                  ) : null}
                  <button
                    className="btn btn-danger-ghost btn-sm"
                    type="button"
                    disabled={busyId === acc.id}
                    onClick={() => setConfirmTarget(acc)}
                  >
                    <i className="ri-link-unlink-m" aria-hidden="true" />
                    <span>Putuskan</span>
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>

      <Modal
        isOpen={oauthInfoOpen}
        onClose={() => setOauthInfoOpen(false)}
        title="Konfigurasi Koneksi Zernio &amp; Webhook"
        titleId="oauthInfoTitle"
      >
        <div className="flow-steps">
          <div className="flow-step-box">
            <span className="flow-step-num">1</span>
            <div>
              <strong>Buat API Key di Zernio</strong>
              <p className="card-desc">
                Daftar di zernio.com (gratis 2 akun terhubung), salin API Key ke <code>ZERNIO_API_KEY</code> di{' '}
                <code>.env</code>.
              </p>
            </div>
          </div>
          <div className="flow-step-box">
            <span className="flow-step-num">2</span>
            <div>
              <strong>Redirect URI OAuth</strong>
              <p className="card-desc">
                Isi <code>ZERNIO_REDIRECT_URI</code> dengan <code>https://domain-anda.com/api/zernio/callback</code>{' '}
                (atau <code>http://localhost:3000/api/zernio/callback</code> saat lokal).
              </p>
            </div>
          </div>
          <div className="flow-step-box">
            <span className="flow-step-num">3</span>
            <div>
              <strong>Webhook Zernio</strong>
              <p className="card-desc">
                Daftarkan URL webhook <code>https://domain-anda.com/api/zernio/webhook</code> untuk event{' '}
                <code>message.received</code> &amp; <code>account.disconnected</code>, lalu isi{' '}
                <code>ZERNIO_WEBHOOK_SECRET</code> di <code>.env</code>.
              </p>
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-primary" type="button" onClick={() => setOauthInfoOpen(false)}>
            Mengerti
          </button>
        </div>
      </Modal>

      <Modal
        isOpen={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        title="Putuskan Koneksi Akun?"
        titleId="disconnectTitle"
        size="sm"
      >
        <p className="confirm-desc">
          Akun <strong>@{confirmTarget?.username}</strong> akan diputus koneksinya dan berhenti membalas pesan secara
          otomatis.
        </p>
        <div className="modal-footer">
          <button className="btn btn-secondary" type="button" onClick={() => setConfirmTarget(null)}>
            Batal
          </button>
          <button
            className="btn btn-secondary"
            type="button"
            onClick={() => handleDisconnect(confirmTarget, false)}
          >
            Putus Koneksi
          </button>
          <button
            className="btn btn-primary"
            style={{ background: 'var(--brand-rose)', boxShadow: 'none' }}
            type="button"
            onClick={() => handleDisconnect(confirmTarget, true)}
          >
            Hapus Permanen
          </button>
        </div>
      </Modal>
    </>
  );
}
