'use client';

import { useCallback, useEffect, useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/ToastProvider';

const EMPTY_CONDITION = () => ({
  conditionType: 'MESSAGE_CONTAINS',
  operator: 'EQUALS',
  conditionValue: '',
  logicalGroup: 'AND'
});

const EMPTY_FORM = (accountId = '') => ({
  id: '',
  instagramAccountId: accountId,
  name: '',
  description: '',
  channel: 'DM',
  matchType: 'CONTAINS',
  keywords: '',
  replyText: '',
  replyMediaType: 'NONE',
  replyMediaUrl: '',
  priority: 10,
  isActive: true,
  stopAutomation: false,
  conditions: []
});

export default function RulesPage() {
  const { showToast } = useToast();
  const [accounts, setAccounts] = useState([]);
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM(''));
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [accRes, rulesRes] = await Promise.all([
        fetch('/api/instagram/accounts', { cache: 'no-store' }),
        fetch(`/api/automation/rules?status=${encodeURIComponent(filter)}&q=${encodeURIComponent(search)}`, {
          cache: 'no-store'
        })
      ]);
      const accData = await accRes.json().catch(() => ({}));
      const rulesData = await rulesRes.json().catch(() => ({}));
      if (accRes.ok) setAccounts(accData.accounts || []);
      if (rulesRes.ok) setRules(rulesData.rules || []);
    } catch (_) {
      showToast('Gagal memuat daftar rule.', 'ri-error-warning-line');
    } finally {
      setLoading(false);
    }
  }, [filter, search, showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  function openCreate() {
    setForm(EMPTY_FORM(accounts[0]?.id || ''));
    setModalOpen(true);
  }

  function openEdit(rule) {
    setForm({
      id: rule.id,
      instagramAccountId: rule.instagramAccountId,
      name: rule.name,
      description: rule.description || '',
      channel: rule.channel || 'DM',
      matchType: rule.matchType || 'CONTAINS',
      keywords: Array.isArray(rule.keywords) ? rule.keywords.join(', ') : String(rule.keywords || ''),
      replyText: rule.replyText || '',
      replyMediaType: rule.replyMediaType || 'NONE',
      replyMediaUrl: rule.replyMediaUrl || '',
      priority: rule.priority ?? 10,
      isActive: Boolean(rule.isActive),
      stopAutomation: Boolean(rule.stopAutomation),
      conditions: (rule.conditions || []).map((c) => ({
        conditionType: c.conditionType,
        operator: c.operator,
        conditionValue: c.conditionValue,
        logicalGroup: c.logicalGroup
      }))
    });
    setModalOpen(true);
  }

  async function handleSaveRule(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const isEdit = Boolean(form.id);
      const url = isEdit ? `/api/automation/rules/${form.id}` : '/api/automation/rules';
      const method = isEdit ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          priority: Number(form.priority) || 0,
          replyMediaUrl: form.replyMediaType === 'NONE' ? '' : form.replyMediaUrl
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(data.error || 'Gagal menyimpan rule.', 'ri-error-warning-line');
        return;
      }
      showToast(isEdit ? 'Rule berhasil diperbarui' : 'Rule baru berhasil dibuat');
      setModalOpen(false);
      await loadAll();
    } catch (_) {
      showToast('Terjadi kesalahan jaringan.', 'ri-error-warning-line');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(rule, nextVal) {
    try {
      const res = await fetch(`/api/automation/rules/${rule.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: nextVal })
      });
      if (!res.ok) {
        showToast('Gagal mengubah status rule.', 'ri-error-warning-line');
        return;
      }
      showToast(`Rule "${rule.name}" ${nextVal ? 'diaktifkan' : 'dinonaktifkan'}`);
      await loadAll();
    } catch (_) {
      showToast('Gagal memperbarui status rule.', 'ri-error-warning-line');
    }
  }

  async function handleDelete(rule) {
    try {
      const res = await fetch(`/api/automation/rules/${rule.id}`, { method: 'DELETE' });
      if (!res.ok) {
        showToast('Gagal menghapus rule.', 'ri-error-warning-line');
        return;
      }
      showToast(`Rule "${rule.name}" dihapus`, 'ri-delete-bin-line');
      setDeleteTarget(null);
      await loadAll();
    } catch (_) {
      showToast('Gagal menghapus rule.', 'ri-error-warning-line');
    }
  }

  return (
    <>
      <div className="toolbar-row">
        <div className="filter-pills" id="rulesFilterGroup">
          {[
            { id: 'all', label: 'Semua Rule' },
            { id: 'active', label: 'Aktif' },
            { id: 'inactive', label: 'Nonaktif' }
          ].map((pill) => (
            <button
              key={pill.id}
              className={`pill-btn ${filter === pill.id ? 'active' : ''}`.trim()}
              type="button"
              onClick={() => setFilter(pill.id)}
            >
              {pill.label}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <input
            id="ruleSearchInput"
            className="form-input"
            style={{ width: '220px' }}
            type="search"
            placeholder="Cari rule / keyword..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button
            id="openCreateRuleBtn"
            className="btn btn-primary"
            type="button"
            disabled={accounts.length === 0}
            onClick={openCreate}
          >
            <i className="ri-add-line" aria-hidden="true" />
            <span>Tambah Rule Baru</span>
          </button>
        </div>
      </div>

      {accounts.length === 0 && !loading && (
        <div className="card" style={{ marginBottom: '18px' }}>
          <p className="card-desc">
            Hubungkan akun Instagram terlebih dahulu di halaman <strong>Akun &amp; Koneksi</strong> untuk membuat aturan
            balasan otomatis.
          </p>
        </div>
      )}

      <div id="rulesGrid" className="rules-grid">
        {loading ? (
          <div className="card" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '28px' }}>
            <p className="card-desc">Memuat aturan balasan...</p>
          </div>
        ) : rules.length === 0 ? (
          <div className="card" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '28px' }}>
            <p className="card-desc">Belum ada rule auto-reply yang tersimpan.</p>
          </div>
        ) : (
          rules.map((rule) => {
            const kwList = Array.isArray(rule.keywords) ? rule.keywords : [];
            return (
              <article key={rule.id} className="rule-card">
                <div className="rule-top">
                  <div>
                    <div className="rule-badges">
                      <span className="badge badge-blue">{rule.matchType}</span>
                      <span className={`badge ${rule.isActive ? 'badge-green' : 'badge-amber'}`}>
                        {rule.isActive ? 'Aktif' : 'Nonaktif'}
                      </span>
                      <span className="badge badge-cyan">Prioritas {rule.priority}</span>
                    </div>
                    <h3 className="card-title">{rule.name}</h3>
                    <span className="card-desc">@{rule.instagramAccount?.username}</span>
                  </div>
                  <label className="switch" aria-label={`Aktifkan ${rule.name}`}>
                    <input
                      type="checkbox"
                      checked={Boolean(rule.isActive)}
                      onChange={(e) => handleToggleActive(rule, e.target.checked)}
                    />
                    <span className="switch-slider" />
                  </label>
                </div>

                <div className="rule-keywords">
                  {kwList.map((kw) => (
                    <span key={kw} className="tag-pill">
                      #{kw}
                    </span>
                  ))}
                </div>

                <div className="rule-reply-preview">
                  <div className="rule-reply-label">
                    Balasan Otomatis {rule.conditions?.length ? `(${rule.conditions.length} kondisi)` : ''}
                  </div>
                  {rule.stopAutomation ? (
                    <em>(Hentikan otomasi untuk pesan ini)</em>
                  ) : (
                    rule.replyText
                  )}
                </div>

                <div className="rule-footer">
                  <span className="card-desc">
                    <strong style={{ color: 'var(--text-primary)' }}>{rule.hitCount}</strong> kali dipicu
                  </span>
                  <div className="action-row">
                    <button className="btn-ghost" type="button" onClick={() => openEdit(rule)}>
                      <i className="ri-edit-line" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                    <button
                      className="btn-ghost"
                      type="button"
                      style={{ color: 'var(--brand-rose)' }}
                      onClick={() => setDeleteTarget(rule)}
                    >
                      <i className="ri-delete-bin-line" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? 'Edit Rule Auto-Reply' : 'Buat Rule Auto-Reply Baru'}
        titleId="ruleModalTitle"
        size="lg"
      >
        <form id="ruleForm" className="form-grid" onSubmit={handleSaveRule}>
          <div className="form-group">
            <label className="form-label" htmlFor="ruleAccount">
              Akun Instagram
            </label>
            <select
              id="ruleAccount"
              className="form-select"
              value={form.instagramAccountId}
              onChange={(e) => setForm((p) => ({ ...p, instagramAccountId: e.target.value }))}
              disabled={Boolean(form.id)}
              required
            >
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  @{a.username}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="rulePriority">
              Prioritas (angka lebih besar = dievaluasi duluan)
            </label>
            <input
              id="rulePriority"
              className="form-input"
              type="number"
              min={0}
              max={1000}
              value={form.priority}
              onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="ruleName">
              Nama Rule
            </label>
            <input
              id="ruleName"
              className="form-input"
              type="text"
              placeholder="Contoh: Auto Balas Tanya Harga"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="ruleMatchType">
              Mode Pencocokan Kata Kunci
            </label>
            <select
              id="ruleMatchType"
              className="form-select"
              value={form.matchType}
              onChange={(e) => setForm((p) => ({ ...p, matchType: e.target.value }))}
            >
              <option value="CONTAINS">CONTAINS (Mengandung kata kunci)</option>
              <option value="EXACT">EXACT (Persis sama)</option>
              <option value="STARTS_WITH">STARTS_WITH (Diawali kata kunci)</option>
            </select>
          </div>

          <div className="form-group full">
            <label className="form-label" htmlFor="ruleKeywords">
              Kata Kunci (pisahkan koma)
            </label>
            <input
              id="ruleKeywords"
              className="form-input"
              type="text"
              placeholder="halo, harga, katalog"
              value={form.keywords}
              onChange={(e) => setForm((p) => ({ ...p, keywords: e.target.value }))}
              required
            />
          </div>

          <div className="form-group full">
            <label className="form-label" htmlFor="ruleReply">
              Pesan Balasan Otomatis
            </label>
            <textarea
              id="ruleReply"
              className="form-textarea"
              placeholder="Tulis balasan bot ketika rule ini cocok..."
              value={form.replyText}
              onChange={(e) => setForm((p) => ({ ...p, replyText: e.target.value }))}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="ruleMediaType">
              Lampiran Media Opsional (via URL HTTPS)
            </label>
            <select
              id="ruleMediaType"
              className="form-select"
              value={form.replyMediaType}
              onChange={(e) => setForm((p) => ({ ...p, replyMediaType: e.target.value }))}
            >
              <option value="NONE">Tanpa Media (Teks saja)</option>
              <option value="IMAGE">Gambar (Image URL)</option>
              <option value="VIDEO">Video (Video URL)</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="ruleMediaUrl">
              URL Media Publik (HTTPS)
            </label>
            <input
              id="ruleMediaUrl"
              className="form-input"
              type="url"
              placeholder="https://domain.com/katalog.jpg"
              disabled={form.replyMediaType === 'NONE'}
              value={form.replyMediaUrl}
              onChange={(e) => setForm((p) => ({ ...p, replyMediaUrl: e.target.value }))}
            />
          </div>

          {/* Conditional Reply System Builder */}
          <div className="form-group full">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <span className="form-label">Kondisi Tambahan (Logika AND / OR)</span>
              <button
                className="btn btn-secondary btn-sm"
                type="button"
                onClick={() => setForm((p) => ({ ...p, conditions: [...p.conditions, EMPTY_CONDITION()] }))}
              >
                <i className="ri-add-line" aria-hidden="true" />
                <span>Tambah Kondisi</span>
              </button>
            </div>

            {form.conditions.map((cond, idx) => (
              <div
                key={idx}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '90px 1.2fr 1fr 1.2fr auto',
                  gap: '8px',
                  marginBottom: '8px',
                  alignItems: 'center'
                }}
              >
                <select
                  className="form-select"
                  value={cond.logicalGroup}
                  onChange={(e) => {
                    const next = [...form.conditions];
                    next[idx] = { ...next[idx], logicalGroup: e.target.value };
                    setForm((p) => ({ ...p, conditions: next }));
                  }}
                >
                  <option value="AND">AND</option>
                  <option value="OR">OR</option>
                </select>
                <select
                  className="form-select"
                  value={cond.conditionType}
                  onChange={(e) => {
                    const next = [...form.conditions];
                    next[idx] = { ...next[idx], conditionType: e.target.value };
                    setForm((p) => ({ ...p, conditions: next }));
                  }}
                >
                  <option value="MESSAGE_CONTAINS">Pesan Mengandung</option>
                  <option value="MESSAGE_EXACT">Pesan Persis</option>
                  <option value="MESSAGE_STARTS_WITH">Pesan Diawali</option>
                  <option value="MESSAGE_TYPE">Tipe Pesan (TEXT/IMAGE/VIDEO)</option>
                  <option value="BUSINESS_HOURS">Jam Operasional (true/false)</option>
                  <option value="ACCOUNT_STATUS">Status Akun (CONNECTED)</option>
                  <option value="HANDOVER_STATUS">Status Handover (BOT/HUMAN)</option>
                </select>
                <select
                  className="form-select"
                  value={cond.operator}
                  onChange={(e) => {
                    const next = [...form.conditions];
                    next[idx] = { ...next[idx], operator: e.target.value };
                    setForm((p) => ({ ...p, conditions: next }));
                  }}
                >
                  <option value="EQUALS">EQUALS</option>
                  <option value="NOT_EQUALS">NOT_EQUALS</option>
                </select>
                <input
                  className="form-input"
                  type="text"
                  placeholder="Nilai kondisi..."
                  value={cond.conditionValue}
                  onChange={(e) => {
                    const next = [...form.conditions];
                    next[idx] = { ...next[idx], conditionValue: e.target.value };
                    setForm((p) => ({ ...p, conditions: next }));
                  }}
                />
                <button
                  className="btn-ghost"
                  type="button"
                  style={{ color: 'var(--brand-rose)' }}
                  onClick={() =>
                    setForm((p) => ({ ...p, conditions: p.conditions.filter((_, cIdx) => cIdx !== idx) }))
                  }
                >
                  <i className="ri-close-line" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>

          <div className="form-group">
            <label className="login-check">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
              />
              <span>Rule Aktif</span>
            </label>
          </div>
          <div className="form-group">
            <label className="login-check">
              <input
                type="checkbox"
                checked={form.stopAutomation}
                onChange={(e) => setForm((p) => ({ ...p, stopAutomation: e.target.checked }))}
              />
              <span>Hentikan otomasi jika cocok</span>
            </label>
          </div>

          <div className="form-group full modal-footer">
            <button className="btn btn-secondary" type="button" onClick={() => setModalOpen(false)}>
              Batal
            </button>
            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? 'Menyimpan...' : 'Simpan Rule'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Hapus Rule?"
        titleId="deleteRuleTitle"
        size="sm"
      >
        <p className="confirm-desc">
          Yakin ingin menghapus rule <strong>{deleteTarget?.name}</strong>?
        </p>
        <div className="modal-footer">
          <button className="btn btn-secondary" type="button" onClick={() => setDeleteTarget(null)}>
            Batal
          </button>
          <button
            className="btn btn-primary"
            style={{ background: 'var(--brand-rose)', boxShadow: 'none' }}
            type="button"
            onClick={() => handleDelete(deleteTarget)}
          >
            Ya, Hapus
          </button>
        </div>
      </Modal>
    </>
  );
}
