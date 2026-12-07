'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [data, setData] = useState({
    accounts: [],
    stats: {
      connectedAccounts: 0,
      activeRules: 0,
      incomingMessages: 0,
      outgoingMessages: 0,
      activeAutomationAccounts: 0
    },
    weekly: [],
    recentConversations: [],
    recentLogs: []
  });

  const [chartMetric, setChartMetric] = useState('all');
  const [selectedDayIdx, setSelectedDayIdx] = useState(6);

  // Rule trigger tester backed by real DB rules
  const [testAccountId, setTestAccountId] = useState('');
  const [testInput, setTestInput] = useState('');
  const [testing, setTesting] = useState(false);
  const [testTranscript, setTestTranscript] = useState([]);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch('/api/dashboard', { cache: 'no-store' });
        const json = await res.json().catch(() => ({}));
        if (!active) return;
        if (!res.ok) {
          setErrorMsg(json.error || 'Gagal memuat ringkasan dashboard.');
          setLoading(false);
          return;
        }
        setData(json);
        if (json.accounts?.length > 0) {
          setTestAccountId((prev) => prev || json.accounts[0].id);
        }
        if (json.weekly?.length > 0) {
          setSelectedDayIdx(json.weekly.length - 1);
        }
      } catch (_) {
        if (active) setErrorMsg('Tidak dapat terhubung ke API dashboard.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  async function handleTestRule(e) {
    e.preventDefault();
    const text = testInput.trim();
    if (!text || !testAccountId) return;

    setTesting(true);
    setTestTranscript((prev) => [...prev, { from: 'user', text }]);
    setTestInput('');

    try {
      const res = await fetch('/api/automation/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instagramAccountId: testAccountId,
          messageText: text,
          messageType: 'TEXT'
        })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setTestTranscript((prev) => [
          ...prev,
          { from: 'bot', meta: 'Error', text: json.error || 'Gagal menguji rule.' }
        ]);
      } else {
        const d = json.decision;
        const reply =
          d.replyText ||
          `Tidak ada balasan otomatis (${d.reason}${d.matchedRuleName ? ` • ${d.matchedRuleName}` : ''}).`;
        const meta = d.matchedRuleName
          ? `Rule: ${d.matchedRuleName} (${d.matchedKeyword || d.reason})`
          : `Status: ${d.reason}`;
        setTestTranscript((prev) => [...prev, { from: 'bot', meta, text: reply }]);
      }
    } catch (_) {
      setTestTranscript((prev) => [...prev, { from: 'bot', meta: 'Error', text: 'Koneksi API gagal.' }]);
    } finally {
      setTesting(false);
    }
  }

  const weekly = data.weekly || [];
  const metricValues = weekly.map((w) =>
    chartMetric === 'dm' ? w.outgoing : chartMetric === 'comment' ? w.incoming : w.total
  );
  const maxVal = Math.max(1, ...metricValues);
  const selectedDay = weekly[selectedDayIdx] || null;

  return (
    <>
      <div className="hero-banner sky-banner">
        <div className="sky" aria-hidden="true">
          <span className="sky-sun" />
          {[0, 1, 2, 3].map((idx) => (
            <svg key={idx} className="sky-c" viewBox="0 -10 124 66">
              <path d="M22 46h76a16 16 0 0 0 2-32 24 24 0 0 0-46-6A18 18 0 0 0 22 46z" />
            </svg>
          ))}
        </div>
        <div className="hero-banner-info">
          <h2>Pusat Kendali Instagram Bot</h2>
          <p>
            Kelola balasan otomatis DM berbasis kata kunci &amp; kondisi, pantau percakapan masuk, serta atur jam
            operasional dan human handover melalui API resmi Meta.
          </p>
        </div>
        <div className="hero-banner-actions">
          <Link className="btn btn-primary" href="/rules">
            <i className="ri-add-line" aria-hidden="true" />
            <span>Kelola Rules</span>
          </Link>
          <Link className="btn btn-secondary" href="/accounts">
            <i className="ri-instagram-line" aria-hidden="true" />
            <span>Akun Instagram</span>
          </Link>
        </div>
      </div>

      {errorMsg && (
        <div className="card" style={{ marginBottom: '18px', borderColor: 'rgba(244,63,94,0.45)' }}>
          <p className="card-desc" style={{ color: 'var(--brand-rose)' }}>
            {errorMsg}
          </p>
        </div>
      )}

      {/* KPI Cards */}
      <div className="kpi-grid">
        <article className="kpi-card" onClick={() => router.push('/accounts')}>
          <div className="kpi-top">
            <span className="kpi-label">Akun IG Terhubung</span>
            <div className="kpi-icon emerald">
              <i className="ri-instagram-line" aria-hidden="true" />
            </div>
          </div>
          <div className="kpi-value">{loading ? '...' : data.stats.connectedAccounts}</div>
          <div className="kpi-foot">
            <span>{data.stats.activeAutomationAccounts} akun dengan otomasi aktif &rarr;</span>
          </div>
        </article>

        <article className="kpi-card" onClick={() => router.push('/inbox')}>
          <div className="kpi-top">
            <span className="kpi-label">Pesan Masuk</span>
            <div className="kpi-icon cyan">
              <i className="ri-chat-download-line" aria-hidden="true" />
            </div>
          </div>
          <div className="kpi-value">{loading ? '...' : data.stats.incomingMessages}</div>
          <div className="kpi-foot">
            <span>Diterima dari Instagram Webhook &rarr;</span>
          </div>
        </article>

        <article className="kpi-card" onClick={() => router.push('/inbox')}>
          <div className="kpi-top">
            <span className="kpi-label">Pesan Terkirim</span>
            <div className="kpi-icon blue">
              <i className="ri-chat-smile-3-line" aria-hidden="true" />
            </div>
          </div>
          <div className="kpi-value">{loading ? '...' : data.stats.outgoingMessages}</div>
          <div className="kpi-foot">
            <span>Balasan otomatis &amp; manual admin &rarr;</span>
          </div>
        </article>

        <article className="kpi-card" onClick={() => router.push('/rules')}>
          <div className="kpi-top">
            <span className="kpi-label">Rule Balasan Aktif</span>
            <div className="kpi-icon indigo">
              <i className="ri-robot-2-line" aria-hidden="true" />
            </div>
          </div>
          <div className="kpi-value">{loading ? '...' : data.stats.activeRules}</div>
          <div className="kpi-foot">
            <span>Aturan prioritas &amp; kondisi AND/OR &rarr;</span>
          </div>
        </article>
      </div>

      {/* Chart + Rule Evaluator */}
      <div className="dashboard-grid">
        <article className="card">
          <div className="card-header">
            <div className="card-title-group">
              <div className="card-icon">
                <i className="ri-bar-chart-grouped-line" aria-hidden="true" />
              </div>
              <div>
                <h3 className="card-title">Statistik Pesan 7 Hari Terakhir</h3>
                <p className="card-desc">Agregasi langsung pesan masuk &amp; keluar dari MySQL</p>
              </div>
            </div>
            <div className="mini-tab-group" id="chartMetricTabs">
              {[
                { id: 'all', label: 'Semua' },
                { id: 'comment', label: 'Masuk' },
                { id: 'dm', label: 'Keluar' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  className={`mini-tab ${chartMetric === tab.id ? 'active' : ''}`.trim()}
                  type="button"
                  onClick={() => setChartMetric(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div id="weeklyChart" className="chart-bars">
            {weekly.length === 0 ? (
              <p className="card-desc" style={{ gridColumn: '1 / -1', textAlign: 'center', margin: 'auto' }}>
                {loading ? 'Memuat statistik...' : 'Belum ada data pesan untuk ditampilkan.'}
              </p>
            ) : (
              weekly.map((item, idx) => {
                const val = metricValues[idx] || 0;
                const heightPct = val === 0 ? 4 : Math.max(10, Math.round((val / maxVal) * 100));
                return (
                  <div
                    key={item.date}
                    className={`chart-col ${idx === selectedDayIdx ? 'selected' : ''}`.trim()}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedDayIdx(idx)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedDayIdx(idx);
                      }
                    }}
                  >
                    <span className="chart-bar-val">{val}</span>
                    <div className="chart-bar-track">
                      <div className="chart-bar-fill" style={{ height: `${heightPct}%` }} />
                    </div>
                    <span className="chart-bar-day">{item.day}</span>
                  </div>
                );
              })
            )}
          </div>

          <div id="chartDetailBar" className="chart-detail-bar">
            <span>
              {selectedDay ? (
                <>
                  <strong style={{ color: 'var(--text-primary)' }}>
                    {selectedDay.day} ({selectedDay.date}):
                  </strong>{' '}
                  {selectedDay.incoming} masuk &bull; {selectedDay.outgoing} keluar
                </>
              ) : (
                'Belum ada aktivitas 7 hari terakhir.'
              )}
            </span>
            <Link href="/logs" style={{ color: 'var(--text-accent)', fontWeight: 600 }}>
              Lihat log &rarr;
            </Link>
          </div>
        </article>

        <article className="card sim-box">
          <div className="card-header">
            <div className="card-title-group">
              <div className="card-icon">
                <i className="ri-flask-line" aria-hidden="true" />
              </div>
              <div>
                <h3 className="card-title">Uji Logika Rule (Database)</h3>
                <p className="card-desc">Evaluasi rule &amp; kondisi aktif tanpa mengirim ke Instagram</p>
              </div>
            </div>
            {data.accounts.length > 0 && (
              <select
                className="form-select"
                style={{ width: 'auto', minWidth: '140px', padding: '6px 10px', fontSize: '0.78rem' }}
                value={testAccountId}
                onChange={(e) => setTestAccountId(e.target.value)}
                aria-label="Pilih akun untuk uji rule"
              >
                {data.accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    @{acc.username}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div id="simChatWindow" className="sim-chat-window">
            {testTranscript.length === 0 ? (
              <p className="card-desc" style={{ margin: 'auto', textAlign: 'center', padding: '16px' }}>
                {data.accounts.length === 0
                  ? 'Hubungkan akun Instagram dan buat rule untuk menguji pencocokan kata kunci.'
                  : 'Ketik contoh pesan pelanggan di bawah untuk melihat rule mana yang dieksekusi.'}
              </p>
            ) : (
              testTranscript.map((item, idx) => (
                <div key={idx} className={`chat-bubble ${item.from === 'user' ? 'incoming' : 'outgoing'}`.trim()}>
                  <span className="chat-meta">{item.from === 'user' ? 'Pesan Uji' : item.meta}</span>
                  {item.text}
                </div>
              ))
            )}
          </div>

          <form className="sim-input-row" onSubmit={handleTestRule}>
            <input
              className="form-input"
              type="text"
              placeholder="Ketik pesan pelanggan uji..."
              value={testInput}
              onChange={(e) => setTestInput(e.target.value)}
              disabled={!testAccountId || testing}
              required
            />
            <button className="btn btn-primary" type="submit" disabled={!testAccountId || testing}>
              <i className="ri-send-plane-fill" aria-hidden="true" />
              <span>{testing ? '...' : 'Uji'}</span>
            </button>
          </form>
        </article>
      </div>

      {/* Recent Conversations & Logs */}
      <div className="dashboard-grid">
        <article className="card">
          <div className="card-header">
            <div className="card-title-group">
              <div className="card-icon">
                <i className="ri-inbox-2-line" aria-hidden="true" />
              </div>
              <div>
                <h3 className="card-title">Percakapan Terbaru</h3>
                <p className="card-desc">Riwayat sementara pelanggan terbaru</p>
              </div>
            </div>
            <Link className="btn btn-secondary btn-sm" href="/inbox">
              <span>Buka Inbox</span>
              <i className="ri-arrow-right-line" aria-hidden="true" />
            </Link>
          </div>
          <div className="log-feed">
            {data.recentConversations.length === 0 ? (
              <p className="card-desc" style={{ padding: '14px' }}>
                Belum ada percakapan DM masuk.
              </p>
            ) : (
              data.recentConversations.map((c) => (
                <Link key={c.id} href={`/inbox?conversation=${c.id}`} className="log-item">
                  <span className="log-time">{c.handoverStatus}</span>
                  <span className="badge badge-blue">{c.participantUsername || c.participantId}</span>
                  <span className="log-msg">{c.lastMessagePreview || '(Lampiran)'}</span>
                  <span className="log-target">
                    {c.lastMessageAt ? new Date(c.lastMessageAt).toLocaleTimeString('id-ID') : ''}
                  </span>
                </Link>
              ))
            )}
          </div>
        </article>

        <article className="card">
          <div className="card-header">
            <div className="card-title-group">
              <div className="card-icon">
                <i className="ri-pulse-line" aria-hidden="true" />
              </div>
              <div>
                <h3 className="card-title">Aktivitas Bot Terbaru</h3>
                <p className="card-desc">Eksekusi webhook, rule, dan pengiriman pesan</p>
              </div>
            </div>
            <Link className="btn btn-secondary btn-sm" href="/logs">
              <span>Semua Log</span>
              <i className="ri-arrow-right-line" aria-hidden="true" />
            </Link>
          </div>
          <div className="log-feed">
            {data.recentLogs.length === 0 ? (
              <p className="card-desc" style={{ padding: '14px' }}>
                Belum ada aktivitas bot tercatat.
              </p>
            ) : (
              data.recentLogs.map((log) => (
                <div key={log.id} className="log-item">
                  <span className="log-time">{new Date(log.createdAt).toLocaleTimeString('id-ID')}</span>
                  <span className="badge badge-cyan">{log.activityType}</span>
                  <span className="log-msg">{log.description}</span>
                </div>
              ))
            )}
          </div>
        </article>
      </div>
    </>
  );
}
