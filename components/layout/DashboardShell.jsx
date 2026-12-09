'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { useToast } from '@/components/ui/ToastProvider';

export function DashboardShell({ user, children }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [summary, setSummary] = useState({
    accounts: [],
    counts: { rules: 0, schedules: 0, inbox: 0, accounts: 0, logs: 0 }
  });

  useEffect(() => {
    try {
      setSidebarCollapsed(localStorage.getItem('CHRONOVYR_SIDEBAR_COLLAPSED_V1') === '1');
    } catch (_) {}
  }, []);

  function expandSidebar() {
    setSidebarCollapsed(false);
    try {
      localStorage.setItem('CHRONOVYR_SIDEBAR_COLLAPSED_V1', '0');
    } catch (_) {}
  }

  function toggleSidebarCollapsed() {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('CHRONOVYR_SIDEBAR_COLLAPSED_V1', next ? '1' : '0');
      } catch (_) {}
      return next;
    });
  }

  const refreshChrome = useCallback(async () => {
    try {
      const res = await fetch('/api/dashboard', { cache: 'no-store' });
      if (res.status === 401) {
        router.push('/login');
        return;
      }
      if (!res.ok) return;
      const data = await res.json();
      setSummary({
        accounts: data.accounts || [],
        counts: {
          rules: data.stats?.activeRules || 0,
          schedules: 0,
          inbox: data.recentConversations?.length || 0,
          accounts: data.accounts?.length || 0,
          logs: data.recentLogs?.length || 0
        }
      });
    } catch (_) {}
  }, [router]);

  useEffect(() => {
    refreshChrome();
  }, [refreshChrome]);

  const primaryAccount = summary.accounts[0] || null;
  const botActive = Boolean(
    primaryAccount &&
      primaryAccount.connectionStatus === 'CONNECTED' &&
      primaryAccount.botSetting?.isBotEnabled
  );

  async function handleToggleBot(nextState) {
    if (!primaryAccount) {
      showToast('Hubungkan akun Instagram terlebih dahulu.', 'ri-alert-line');
      return;
    }
    const cur = primaryAccount.botSetting || {};
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instagramAccountId: primaryAccount.id,
          isBotEnabled: nextState,
          isAutoReplyEnabled: cur.isAutoReplyEnabled ?? true,
          defaultReply: cur.defaultReply || '',
          fallbackReply: cur.fallbackReply || '',
          businessHoursEnabled: Boolean(cur.businessHoursEnabled),
          businessHoursJson: cur.businessHoursJson || { start: '09:00', end: '17:00', days: [1, 2, 3, 4, 5] },
          timezone: cur.timezone || 'Asia/Jakarta',
          minDelaySeconds: cur.minDelaySeconds ?? 5,
          maxRepliesPerHour: cur.maxRepliesPerHour ?? 60,
          retentionDays: cur.retentionDays ?? 30,
          logRetentionDays: cur.logRetentionDays ?? 14,
          handoverPauseMinutes: cur.handoverPauseMinutes ?? 1440
        })
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        showToast(err.error || 'Gagal memperbarui status bot.', 'ri-error-warning-line');
        return;
      }
      await refreshChrome();
      showToast(nextState ? 'Bot Instagram diaktifkan' : 'Bot Instagram dinonaktifkan');
    } catch (_) {
      showToast('Koneksi gagal saat mengubah status bot.', 'ri-error-warning-line');
    }
  }

  async function handleLogout() {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (_) {}
    router.push('/login');
    router.refresh();
  }

  return (
    <>
      <div className="bg-ambient" aria-hidden="true" />
      <div className="bg-orb bg-orb--1" aria-hidden="true" />
      <div className="bg-orb bg-orb--2" aria-hidden="true" />

      <div className={`app-shell ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`.trim()}>
        <div
          id="sidebarBackdrop"
          className={`sidebar-backdrop ${sidebarOpen ? 'open' : ''}`.trim()}
          onClick={() => setSidebarOpen(false)}
        />

        <Sidebar
          isOpen={sidebarOpen}
          collapsed={sidebarCollapsed}
          onClose={() => setSidebarOpen(false)}
          onExpand={expandSidebar}
          onLogout={handleLogout}
          botActive={botActive}
          accountHandle={primaryAccount ? `@${primaryAccount.username}` : 'Belum terhubung'}
          counts={summary.counts}
          user={user}
        />

        <div className="main-area">
          <Topbar
            onOpenMobileMenu={() => setSidebarOpen((prev) => !prev)}
            sidebarCollapsed={sidebarCollapsed}
            onToggleSidebarCollapse={toggleSidebarCollapsed}
            botActive={botActive}
            hasAccount={Boolean(primaryAccount)}
            onToggleBot={handleToggleBot}
            onLogout={handleLogout}
          />
          <main className="content-wrap">{children}</main>
        </div>
      </div>
    </>
  );
}
