'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

const SEARCH_TABS = [
  { id: 'all', label: 'Semua' },
  { id: 'Halaman', label: 'Halaman' },
  { id: 'Aksi', label: 'Aksi' }
];

function renderHighlighted(text, query) {
  const raw = String(text ?? '');
  const q = (query || '').trim();
  if (!q) return raw;
  const lower = raw.toLowerCase();
  const qLower = q.toLowerCase();
  const parts = [];
  let pos = 0;
  let idx = lower.indexOf(qLower, pos);
  let key = 0;

  while (idx !== -1) {
    if (idx > pos) parts.push(raw.slice(pos, idx));
    parts.push(
      <mark key={key++} className="cmd-mark">
        {raw.slice(idx, idx + q.length)}
      </mark>
    );
    pos = idx + q.length;
    idx = lower.indexOf(qLower, pos);
  }
  if (pos < raw.length) parts.push(raw.slice(pos));
  return parts;
}

export function Topbar({
  onOpenMobileMenu,
  sidebarCollapsed = false,
  onToggleSidebarCollapse,
  botActive,
  hasAccount,
  onToggleBot,
  onLogout
}) {
  const router = useRouter();
  const wrapRef = useRef(null);
  const inputRef = useRef(null);

  const [query, setQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('all');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const allItems = useMemo(
    () => [
      {
        tab: 'Halaman',
        group: 'Halaman Dashboard',
        cat: 'Halaman',
        title: 'Ringkasan Dashboard',
        subtitle: 'Statistik akun, pesan masuk/keluar, dan penguji rule',
        icon: 'ri-dashboard-3-line',
        tone: '',
        run: () => router.push('/dashboard')
      },
      {
        tab: 'Halaman',
        group: 'Halaman Dashboard',
        cat: 'Halaman',
        title: 'Auto-Reply Rules',
        subtitle: 'Buat rule kata kunci, prioritas, dan kondisi AND/OR',
        icon: 'ri-robot-2-line',
        tone: 'tone-green',
        run: () => router.push('/rules')
      },
      {
        tab: 'Halaman',
        group: 'Halaman Dashboard',
        cat: 'Halaman',
        title: 'Live Inbox & Leads',
        subtitle: 'Riwayat percakapan DM, kirim media, dan human handover',
        icon: 'ri-inbox-2-line',
        tone: '',
        run: () => router.push('/inbox')
      },
      {
        tab: 'Halaman',
        group: 'Halaman Dashboard',
        cat: 'Halaman',
        title: 'Akun & Koneksi',
        subtitle: 'Hubungkan akun Instagram Profesional melalui Meta OAuth',
        icon: 'ri-instagram-line',
        tone: 'tone-green',
        run: () => router.push('/accounts')
      },
      {
        tab: 'Halaman',
        group: 'Halaman Dashboard',
        cat: 'Halaman',
        title: 'Log & Webhooks',
        subtitle: 'Pantau webhook event dan aktivitas pengiriman bot',
        icon: 'ri-terminal-box-line',
        tone: 'tone-amber',
        run: () => router.push('/logs')
      },
      {
        tab: 'Halaman',
        group: 'Halaman Dashboard',
        cat: 'Halaman',
        title: 'Pengaturan & API',
        subtitle: 'Jam operasional, fallback reply, delay, dan retensi data',
        icon: 'ri-settings-4-line',
        tone: '',
        run: () => router.push('/settings')
      },
      {
        tab: 'Halaman',
        group: 'Halaman Dashboard',
        cat: 'Akun',
        title: 'Profil Saya',
        subtitle: 'Kelola nama akun dan ubah kata sandi login',
        icon: 'ri-user-3-line',
        tone: 'tone-indigo',
        run: () => router.push('/profile')
      },
      {
        tab: 'Aksi',
        group: 'Aksi Cepat',
        cat: 'Engine',
        title: botActive ? 'Nonaktifkan Bot Otomatis' : 'Aktifkan Bot Otomatis',
        subtitle: hasAccount ? `Status saat ini: ${botActive ? 'AKTIF' : 'NONAKTIF'}` : 'Hubungkan akun IG dulu',
        icon: 'ri-shut-down-line',
        tone: botActive ? 'tone-rose' : 'tone-green',
        run: () => onToggleBot?.(!botActive)
      },
      {
        tab: 'Aksi',
        group: 'Aksi Cepat',
        cat: 'Tampilan',
        title: 'Ganti Tema Gelap / Terang',
        subtitle: 'Beralih antara Midnight Void dan Frost Alabaster',
        icon: 'ri-contrast-2-line',
        tone: 'tone-indigo',
        run: () => document.getElementById('themeToggleBtn')?.click()
      },
      {
        tab: 'Aksi',
        group: 'Aksi Cepat',
        cat: 'Sesi',
        title: 'Keluar (Logout)',
        subtitle: 'Akhiri sesi login dengan aman',
        icon: 'ri-logout-box-r-line',
        tone: 'tone-rose',
        run: () => onLogout?.()
      }
    ],
    [botActive, hasAccount, onLogout, onToggleBot, router]
  );

  const qLower = query.trim().toLowerCase();

  const tabCounts = useMemo(() => {
    const counts = { all: 0, Halaman: 0, Aksi: 0 };
    allItems.forEach((item) => {
      const matches =
        !qLower ||
        item.title.toLowerCase().includes(qLower) ||
        item.subtitle.toLowerCase().includes(qLower) ||
        item.cat.toLowerCase().includes(qLower);
      if (!matches) return;
      counts.all += 1;
      if (counts[item.tab] !== undefined) counts[item.tab] += 1;
    });
    return counts;
  }, [allItems, qLower]);

  const filteredItems = useMemo(() => {
    return allItems.filter((item) => {
      if (activeTab !== 'all' && item.tab !== activeTab) return false;
      if (!qLower) return true;
      return (
        item.title.toLowerCase().includes(qLower) ||
        item.subtitle.toLowerCase().includes(qLower) ||
        item.cat.toLowerCase().includes(qLower)
      );
    });
  }, [allItems, activeTab, qLower]);

  useEffect(() => {
    if (selectedIndex >= filteredItems.length) {
      setSelectedIndex(Math.max(0, filteredItems.length - 1));
    }
  }, [filteredItems.length, selectedIndex]);

  useEffect(() => {
    function handleOutside(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    }
    function handleGlobalKey(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
        setDropdownOpen(true);
      }
    }
    document.addEventListener('click', handleOutside);
    document.addEventListener('keydown', handleGlobalKey);
    return () => {
      document.removeEventListener('click', handleOutside);
      document.removeEventListener('keydown', handleGlobalKey);
    };
  }, []);

  function runItem(item) {
    if (!item) return;
    setDropdownOpen(false);
    item.run();
  }

  function handleInputKeyDown(e) {
    if (!dropdownOpen) return;
    if (e.key === 'Escape') {
      setDropdownOpen(false);
      inputRef.current?.blur();
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const idx = SEARCH_TABS.findIndex((t) => t.id === activeTab);
      const nextIdx = (idx + (e.shiftKey ? -1 : 1) + SEARCH_TABS.length) % SEARCH_TABS.length;
      setActiveTab(SEARCH_TABS[nextIdx].id);
      setSelectedIndex(0);
    } else if (e.key === 'ArrowDown' && filteredItems.length > 0) {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % filteredItems.length);
    } else if (e.key === 'ArrowUp' && filteredItems.length > 0) {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filteredItems.length) % filteredItems.length);
    } else if (e.key === 'Enter' && filteredItems[selectedIndex]) {
      e.preventDefault();
      runItem(filteredItems[selectedIndex]);
    }
  }

  let lastGroup = '';

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          id="mobileMenuBtn"
          className="mobile-menu-btn"
          type="button"
          aria-label="Buka Menu"
          onClick={onOpenMobileMenu}
        >
          <i className="ri-menu-2-line" aria-hidden="true" />
        </button>

        {onToggleSidebarCollapse && (
          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={onToggleSidebarCollapse}
            aria-label={sidebarCollapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
            title={sidebarCollapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
            aria-pressed={sidebarCollapsed}
          >
            <i className={sidebarCollapsed ? 'ri-sidebar-unfold-line' : 'ri-sidebar-fold-line'} aria-hidden="true" />
          </button>
        )}

        <div id="topbarSearchWrap" ref={wrapRef} className="topbar-search-wrap">
          <label className="topbar-search-box" htmlFor="topbarSearchInput">
            <i className="ri-search-line" aria-hidden="true" />
            <input
              ref={inputRef}
              id="topbarSearchInput"
              className="topbar-search-input"
              type="search"
              placeholder="Cari halaman, rule, percakapan, atau aksi..."
              autoComplete="off"
              aria-label="Pencarian Dashboard"
              value={query}
              onFocus={() => setDropdownOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setSelectedIndex(0);
                setDropdownOpen(true);
              }}
              onKeyDown={handleInputKeyDown}
            />
            {query.length > 0 && (
              <button
                id="topbarSearchClear"
                className="topbar-search-clear"
                type="button"
                aria-label="Bersihkan pencarian"
                onClick={() => {
                  setQuery('');
                  setSelectedIndex(0);
                  setDropdownOpen(true);
                  inputRef.current?.focus();
                }}
              >
                <i className="ri-close-line" aria-hidden="true" />
              </button>
            )}
            <span className="cmd-kbd">Ctrl+K</span>
          </label>

          {dropdownOpen && (
            <div id="topbarSearchDropdown" className="topbar-search-dropdown" role="listbox" aria-label="Hasil pencarian">
              <div className="cmd-tabs-bar" role="tablist" aria-label="Filter kategori pencarian">
                {SEARCH_TABS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === t.id}
                    className={`cmd-tab ${activeTab === t.id ? 'active' : ''}`.trim()}
                    onClick={() => {
                      setActiveTab(t.id);
                      setSelectedIndex(0);
                      inputRef.current?.focus();
                    }}
                  >
                    <span>{t.label}</span>
                    <span className="cmd-tab-count">{tabCounts[t.id] ?? 0}</span>
                  </button>
                ))}
              </div>

              <div className="cmd-list">
                {filteredItems.length === 0 ? (
                  <div style={{ padding: '22px 12px', textAlign: 'center' }}>
                    <p className="card-desc">
                      Tidak ada hasil cocok untuk &ldquo;<strong>{query}</strong>&rdquo;.
                    </p>
                  </div>
                ) : (
                  filteredItems.map((item, idx) => {
                    const showGroup = activeTab === 'all' && item.group !== lastGroup;
                    lastGroup = item.group;
                    return (
                      <div key={item.title}>
                        {showGroup && <div className="cmd-group-title">{item.group}</div>}
                        <button
                          type="button"
                          role="option"
                          aria-selected={idx === selectedIndex}
                          className={`cmd-item ${idx === selectedIndex ? 'selected' : ''}`.trim()}
                          onMouseEnter={() => setSelectedIndex(idx)}
                          onClick={() => runItem(item)}
                        >
                          <span className="cmd-item-left">
                            <span className={`cmd-item-icon ${item.tone}`.trim()}>
                              <i className={item.icon} aria-hidden="true" />
                            </span>
                            <span className="cmd-item-text">
                              <div className="cmd-item-title">{renderHighlighted(item.title, query)}</div>
                              <div className="cmd-item-sub">{renderHighlighted(item.subtitle, query)}</div>
                            </span>
                          </span>
                          <span className="cmd-item-cat">{item.cat}</span>
                        </button>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="cmd-footer">
                <div className="cmd-footer-hints">
                  <span className="cmd-footer-hint">
                    <span className="cmd-kbd">↑↓</span> Pilih
                  </span>
                  <span className="cmd-footer-hint">
                    <span className="cmd-kbd">Tab</span> Kategori
                  </span>
                  <span className="cmd-footer-hint">
                    <span className="cmd-kbd">Enter</span> Buka
                  </span>
                </div>
                <span>{filteredItems.length} hasil</span>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="topbar-actions">
        <div className="bot-master-control" title="Aktifkan atau nonaktifkan bot pada akun utama">
          <span id="botStatusBadge" className={`bot-status-badge ${botActive ? '' : 'paused'}`.trim()}>
            {botActive ? 'ENGINE: AKTIF' : 'ENGINE: JEDA'}
          </span>
          <label className="switch" aria-label="Status Utama Bot">
            <input
              id="masterBotToggle"
              type="checkbox"
              checked={botActive}
              disabled={!hasAccount}
              onChange={(e) => onToggleBot?.(e.target.checked)}
            />
            <span className="switch-slider" />
          </label>
        </div>

        <ThemeToggle />

        <Link
          id="profileBtn"
          href="/profile"
          className="theme-toggle-btn"
          title="Profil Saya"
          aria-label="Buka halaman profil"
        >
          <i className="ri-user-3-line" aria-hidden="true" />
        </Link>
      </div>
    </header>
  );
}
