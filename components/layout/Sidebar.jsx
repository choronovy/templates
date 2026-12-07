'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

const GROUPS_KEY = 'CHRONOVYR_SIDEBAR_GROUPS_V1';

const NAV_GROUPS = [
  {
    key: 'automation',
    label: 'Otomasi & Konten',
    icon: 'ri-sparkling-2-line',
    items: [
      { href: '/rules', label: 'Auto-Reply Rules', icon: 'ri-robot-2-line', countKey: 'rules' },
      { href: '/inbox', label: 'Live Inbox & Leads', icon: 'ri-inbox-2-line', countKey: 'inbox' },
      { href: '/scheduler', label: 'Jadwal Postingan', icon: 'ri-calendar-schedule-line', countKey: 'schedules' }
    ]
  },
  {
    key: 'system',
    label: 'Koneksi & Sistem',
    icon: 'ri-plug-line',
    items: [
      { href: '/accounts', label: 'Akun & Koneksi', icon: 'ri-instagram-line', countKey: 'accounts' },
      { href: '/logs', label: 'Log & Webhooks', icon: 'ri-terminal-box-line', countKey: 'logs' },
      { href: '/settings', label: 'Pengaturan & API', icon: 'ri-settings-4-line' }
    ]
  }
];

export function Sidebar({
  isOpen,
  collapsed = false,
  onToggleCollapse,
  onClose,
  botActive = false,
  accountHandle = 'Belum terhubung',
  counts = {},
  user
}) {
  const pathname = usePathname();
  const [openGroups, setOpenGroups] = useState({ automation: true, system: false });

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(GROUPS_KEY) || 'null');
      if (saved && typeof saved === 'object') {
        setOpenGroups((prev) => ({ ...prev, ...saved }));
      }
    } catch (_) {}
  }, []);

  function toggleGroup(key) {
    setOpenGroups((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem(GROUPS_KEY, JSON.stringify(next));
      } catch (_) {}
      return next;
    });
  }

  const isDashboardActive = pathname === '/' || pathname === '/dashboard';

  return (
    <aside
      id="sidebar"
      className={`sidebar ${isOpen ? 'open' : ''} ${collapsed ? 'collapsed' : ''}`.trim()}
      aria-label="Navigasi Dashboard Bot"
    >
      <div className="sidebar-brand">
        <div className="brand-logo-wrap">
          <img src="/assets/img/logo-c.png" alt="Logo chronovyr" />
        </div>
        <div className="brand-text-col">
          <div className="brand-name">
            chronovyr
            <span className="brand-badge">IG BOT</span>
          </div>
          <span className="brand-sub">{user?.name || 'Automation Control'}</span>
        </div>
        {onToggleCollapse && (
          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
            title={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
            aria-pressed={collapsed}
          >
            <i className={collapsed ? 'ri-sidebar-unfold-line' : 'ri-sidebar-fold-line'} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="ig-account-pill" title={`${accountHandle} (${botActive ? 'Otomasi Aktif' : 'Otomasi Nonaktif'})`}>
        <div className="ig-avatar">
          <div className="ig-avatar-inner">
            <img src="/assets/img/chronovyr-icon.png" alt="Avatar Akun IG" />
          </div>
        </div>
        <div className="ig-account-meta">
          <div id="sidebarHandle" className="ig-handle">
            {accountHandle}
          </div>
          <div className="ig-status-line">
            <span id="sidebarPulseDot" className={`pulse-dot ${botActive ? '' : 'paused'}`.trim()} />
            <span id="sidebarConnText">{botActive ? 'Otomasi Aktif' : 'Otomasi Nonaktif'}</span>
          </div>
        </div>
      </div>

      <span className="sidebar-section-label">Menu Utama</span>
      <nav className="sidebar-nav">
        <Link
          className={`nav-item ${isDashboardActive ? 'active' : ''}`.trim()}
          href="/dashboard"
          title="Ringkasan"
          aria-current={isDashboardActive ? 'page' : undefined}
          onClick={onClose}
        >
          <i className="ri-dashboard-3-line" aria-hidden="true" />
          <span>Ringkasan</span>
        </Link>

        {NAV_GROUPS.map((group) => {
          const hasActiveChild = group.items.some((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
          const groupOpen = hasActiveChild || Boolean(openGroups[group.key]);

          return (
            <div
              key={group.key}
              className={`nav-group ${groupOpen ? 'open' : ''} ${hasActiveChild ? 'has-active' : ''}`.trim()}
              data-nav-group={group.key}
            >
              <button
                className="nav-item nav-dropdown-toggle"
                type="button"
                aria-expanded={groupOpen}
                onClick={() => toggleGroup(group.key)}
              >
                <i className={group.icon} aria-hidden="true" />
                <span>{group.label}</span>
                <i className="ri-arrow-down-s-line nav-chevron" aria-hidden="true" />
              </button>
              <div className="nav-submenu">
                <div className="nav-submenu-inner">
                  {group.items.map((item) => {
                    const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
                    const badgeVal = item.countKey ? counts[item.countKey] : undefined;
                    return (
                      <Link
                        key={item.href}
                        className={`nav-subitem ${isActive ? 'active' : ''}`.trim()}
                        href={item.href}
                        title={item.label}
                        aria-current={isActive ? 'page' : undefined}
                        onClick={onClose}
                      >
                        <i className={item.icon} aria-hidden="true" />
                        <span>{item.label}</span>
                        {badgeVal !== undefined && <span className="nav-count">{badgeVal}</span>}
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
