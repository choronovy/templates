'use client';

import { useCallback, useEffect, useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/ToastProvider';

export default function LogsPage() {
  const { showToast } = useToast();
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [logs, setLogs] = useState([]);
  const [webhookEvents, setWebhookEvents] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [inspectItem, setInspectItem] = useState(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/logs?type=${encodeURIComponent(filter)}&page=${page}&pageSize=25`, {
        cache: 'no-store'
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setLogs(data.logs || []);
        setWebhookEvents(data.webhookEvents || []);
        setTotal(data.total || 0);
      }
    } catch (_) {
      showToast('Gagal memuat log aktivitas.', 'ri-error-warning-line');
    } finally {
      setLoading(false);
    }
  }, [filter, page, showToast]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <>
      <div className="toolbar-row">
        <div className="filter-pills" id="logsFilterGroup">
          {[
            { id: 'all', label: 'Semua' },
            { id: 'INCOMING', label: 'Pesan Masuk' },
            { id: 'OUTGOING', label: 'Pesan Keluar' },
            { id: 'SEND_', label: 'Rule / Balasan' },
            { id: 'ACCOUNT', label: 'Koneksi Akun' },
            { id: 'WEBHOOK', label: 'Webhook' }
          ].map((pill) => (
            <button
              key={pill.id}
              className={`pill-btn ${filter === pill.id ? 'active' : ''}`.trim()}
              type="button"
              onClick={() => {
                setFilter(pill.id);
                setPage(1);
              }}
            >
              {pill.label}
            </button>
          ))}
        </div>

        <button className="btn btn-secondary btn-sm" type="button" onClick={loadLogs}>
          <i className="ri-refresh-line" aria-hidden="true" />
          <span>Muat Ulang</span>
        </button>
      </div>

      <article className="card" style={{ marginBottom: '20px' }}>
        <div className="card-header">
          <div className="card-title-group">
            <div className="card-icon">
              <i className="ri-terminal-box-line" aria-hidden="true" />
            </div>
            <div>
              <h3 className="card-title">Log Aktivitas Bot ({total})</h3>
              <p className="card-desc">Klik baris log untuk melihat metadata tanpa token/rahasia</p>
            </div>
          </div>
          <div className="action-row">
            <button
              className="btn btn-secondary btn-sm"
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Prev
            </button>
            <span className="card-desc">Hal. {page}</span>
            <button
              className="btn btn-secondary btn-sm"
              type="button"
              disabled={page * 25 >= total}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
        </div>

        <div id="fullLogFeed" className="log-feed">
          {loading ? (
            <p className="card-desc" style={{ padding: '18px', textAlign: 'center' }}>
              Memuat log aktivitas...
            </p>
          ) : logs.length === 0 ? (
            <p className="card-desc" style={{ padding: '18px', textAlign: 'center' }}>
              Belum ada aktivitas bot tercatat.
            </p>
          ) : (
            logs.map((entry) => (
              <div
                key={entry.id}
                className="log-item"
                style={{ cursor: 'pointer' }}
                onClick={() => setInspectItem(entry)}
              >
                <span className="log-time">{new Date(entry.createdAt).toLocaleString('id-ID')}</span>
                <span className="badge badge-blue">{entry.activityType}</span>
                <span className="log-msg">{entry.description}</span>
                <span className="log-target">
                  {entry.instagramAccount ? `@${entry.instagramAccount.username}` : 'System'}
                </span>
              </div>
            ))
          )}
        </div>
      </article>

      <article className="card">
        <div className="card-header">
          <div className="card-title-group">
            <div className="card-icon">
              <i className="ri-webhook-line" aria-hidden="true" />
            </div>
            <div>
              <h3 className="card-title">Webhook Events Terbaru (Idempoten)</h3>
              <p className="card-desc">Status pemrosesan webhook resmi dari Meta (disimpan sementara 7 hari)</p>
            </div>
          </div>
        </div>

        <div className="log-feed">
          {webhookEvents.length === 0 ? (
            <p className="card-desc" style={{ padding: '14px', textAlign: 'center' }}>
              Belum ada webhook event diterima.
            </p>
          ) : (
            webhookEvents.map((ev) => (
              <div
                key={ev.id}
                className="log-item"
                style={{ cursor: 'pointer' }}
                onClick={() => setInspectItem(ev)}
              >
                <span className="log-time">{new Date(ev.createdAt).toLocaleString('id-ID')}</span>
                <span
                  className={`badge ${
                    ev.processingStatus === 'PROCESSED'
                      ? 'badge-green'
                      : ev.processingStatus === 'FAILED'
                      ? 'badge-amber'
                      : 'badge-blue'
                  }`}
                >
                  {ev.processingStatus}
                </span>
                <span className="log-msg">
                  {ev.eventType} {ev.errorMessage ? `• ${ev.errorMessage}` : ''}
                </span>
                <span className="log-target">{ev.eventKey}</span>
              </div>
            ))
          )}
        </div>
      </article>

      <Modal
        isOpen={Boolean(inspectItem)}
        onClose={() => setInspectItem(null)}
        title="Detail Log / Webhook Event"
        titleId="logDetailTitle"
        size="lg"
      >
        <pre className="json-code-block">{JSON.stringify(inspectItem, null, 2)}</pre>
        <div className="modal-footer">
          <button className="btn btn-primary" type="button" onClick={() => setInspectItem(null)}>
            Tutup
          </button>
        </div>
      </Modal>
    </>
  );
}
