/* ==========================================================================
   chronovyr IG-Bot — Multipage Dashboard & Modals Controller (Vanilla JS)
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_KEY = 'CHRONOVYR_IG_BOT_STATE_V2';
  const THEME_KEY = 'viryo_portfolio_theme';

  function getDefaultState() {
    return {
      botActive: true,
      stats: {
        dmReplied: 1284,
        commentsReplied: 846,
        apiHourlyUsed: 64,
        dmDailyUsed: 142,
        weekly: [
          { day: 'Sen', count: 245 },
          { day: 'Sel', count: 312 },
          { day: 'Rab', count: 289 },
          { day: 'Kam', count: 390 },
          { day: 'Jum', count: 428 },
          { day: 'Sab', count: 364 },
          { day: 'Min', count: 302 }
        ]
      },
      settings: {
        handle: '@chronovyr.id',
        appId: '849201948572103',
        webhook: 'https://api.kevs.my.id/webhooks/instagram',
        minDelay: 25,
        maxHourly: 45,
        blacklist: 'judol, slot, pinjol, spam',
        verifyToken: 'chv_ig_verify_94f2a8c1',
        webhookSecret: 'whsec_chronovyr_7c91e0b422a9'
      },
      rules: [
        {
          id: 'rule-1',
          name: 'Auto Balas Tanya Harga & Paket',
          channel: 'DM',
          keywords: ['harga', 'pricelist', 'biaya', 'tarif'],
          reply: 'Halo! Terima kasih sudah menghubungi chronovyr. Paket pembuatan bot mulai Rp250rb, cek detail di kevs.my.id atau balas "ORDER".',
          active: true,
          hits: 412
        },
        {
          id: 'rule-2',
          name: 'Kirim Link Portofolio Otomatis',
          channel: 'Komentar',
          keywords: ['link', 'web', 'portofolio', 'porto'],
          reply: 'Cek langsung karya & demo lengkapnya di kevs.my.id ya kak! Link juga sudah kami kirim lewat DM.',
          active: true,
          hits: 298
        },
        {
          id: 'rule-3',
          name: 'Alur Pemesanan Cepat',
          channel: 'DM',
          keywords: ['order', 'pesan', 'mau', 'minat'],
          reply: 'Siap kak! Silakan kirim detail fitur bot yang ingin dibuat, tim chronovyr akan segera menyiapkan estimasi waktu & biayanya.',
          active: true,
          hits: 185
        },
        {
          id: 'rule-4',
          name: 'Sambutan Mention & Balasan Story',
          channel: 'Story',
          keywords: ['keren', 'mantap', 'info'],
          reply: 'Makasih banyak apresiasinya! Kalau butuh sistem otomasi atau web custom, tinggal kabari lewat DM ya.',
          active: false,
          hits: 74
        }
      ],
      schedules: [
        {
          id: 'sched-1',
          title: 'Demo Sistem Auto-Reply DM Webhook',
          type: 'Reels',
          datetime: '2026-12-05T18:30',
          caption: 'Balas ratusan pertanyaan harga di DM Instagram dalam hitungan detik pakai Node.js & Graph API! #automation #chronovyr',
          status: 'Terjadwal'
        },
        {
          id: 'sched-2',
          title: '5 Tips Aman Jalankan Bot IG Tanpa Kena Limit',
          type: 'Carousel',
          datetime: '2026-12-06T12:00',
          caption: 'Pakai jeda acak 25-45 detik dan webhook resmi Meta biar akun bisnis kamu tetap sehat dan responsif.',
          status: 'Terjadwal'
        },
        {
          id: 'sched-3',
          title: 'Open Slot Custom Dashboard & API',
          type: 'Feed',
          datetime: '2026-12-07T19:00',
          caption: 'Butuh dashboard admin atau bot integrasi toko online? Kunjungi kevs.my.id untuk konsultasi.',
          status: 'Draft'
        }
      ],
      inbox: [
        {
          id: 'lead-1',
          username: '@rizky_dev',
          tag: 'Hot Lead',
          mode: 'auto',
          notes: 'Tertarik integrasi bot DM + stok database.',
          lastTime: '14:42',
          messages: [
            { from: 'user', time: '14:40', text: 'Halo min, info harga bikin bot IG untuk olshop dong.' },
            { from: 'bot', time: '14:42', text: 'Halo! Terima kasih sudah menghubungi chronovyr. Paket pembuatan bot mulai Rp250rb, cek detail di kevs.my.id atau balas "ORDER".' }
          ]
        },
        {
          id: 'lead-2',
          username: '@nabila.ui',
          tag: 'Prospek Baru',
          mode: 'auto',
          notes: 'Tanya link portofolio dari komentar Reels #14.',
          lastTime: '14:38',
          messages: [
            { from: 'user', time: '14:37', text: 'Keren tampilannya! Boleh minta link web portofolio?' },
            { from: 'bot', time: '14:38', text: 'Cek langsung karya & demo lengkapnya di kevs.my.id ya kak!' }
          ]
        },
        {
          id: 'lead-3',
          username: '@kevstore.id',
          tag: 'Follow-up Admin',
          mode: 'manual',
          notes: 'Sudah siap order paket custom webhook.',
          lastTime: '14:11',
          messages: [
            { from: 'user', time: '14:09', text: 'Saya mau order paket bot custom yang konek ke dashboard admin.' },
            { from: 'bot', time: '14:11', text: 'Siap kak! Silakan kirim detail fitur bot yang ingin dibuat, tim chronovyr akan segera menyiapkan estimasi waktu & biayanya.' }
          ]
        }
      ],
      accounts: [
        {
          id: 'acc-1',
          handle: '@chronovyr.id',
          role: 'Business',
          status: 'Terhubung',
          primary: true,
          followers: '18.4K',
          dailyDm: 142,
          latency: '84ms',
          tokenPreview: 'EAAG...8f92a'
        },
        {
          id: 'acc-2',
          handle: '@kevstore.id',
          role: 'Business',
          status: 'Terhubung',
          primary: false,
          followers: '9.2K',
          dailyDm: 68,
          latency: '102ms',
          tokenPreview: 'EAAG...31d0c'
        }
      ],
      logs: [
        {
          id: 'log-1',
          time: '14:42:18',
          type: 'DM',
          message: 'Auto-reply terkirim untuk keyword "harga"',
          target: '@rizky_dev',
          payload: { event: 'messages', sender: '@rizky_dev', matched_keyword: 'harga', rule_id: 'rule-1', status: 200 }
        },
        {
          id: 'log-2',
          time: '14:38:04',
          type: 'KOMENTAR',
          message: 'Membalas komentar pada Reels #14 ("link")',
          target: '@nabila.ui',
          payload: { event: 'comments', media_id: '1798421004', sender: '@nabila.ui', matched_keyword: 'link', status: 200 }
        },
        {
          id: 'log-3',
          time: '14:25:50',
          type: 'SYSTEM',
          message: 'Webhook heartbeat valid (latency 84ms)',
          target: 'Graph API',
          payload: { event: 'healthcheck', endpoint: '/webhooks/instagram', latency_ms: 84, ok: true }
        },
        {
          id: 'log-4',
          time: '14:11:09',
          type: 'DM',
          message: 'Auto-reply alur order dipicu',
          target: '@kevstore.id',
          payload: { event: 'messages', sender: '@kevstore.id', matched_keyword: 'order', rule_id: 'rule-3', status: 200 }
        },
        {
          id: 'log-5',
          time: '13:55:32',
          type: 'POST',
          message: 'Antrean media Carousel tervalidasi siap tayang',
          target: 'Queue #2',
          payload: { event: 'scheduler_validate', schedule_id: 'sched-2', media_type: 'Carousel', ready: true }
        }
      ]
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return getDefaultState();
      const parsed = JSON.parse(raw);
      const def = getDefaultState();
      return {
        ...def,
        ...parsed,
        rules: Array.isArray(parsed.rules) ? parsed.rules : def.rules,
        schedules: Array.isArray(parsed.schedules) ? parsed.schedules : def.schedules,
        inbox: Array.isArray(parsed.inbox) ? parsed.inbox : def.inbox,
        accounts: Array.isArray(parsed.accounts) ? parsed.accounts : def.accounts,
        logs: Array.isArray(parsed.logs) ? parsed.logs : def.logs,
        stats: {
          ...def.stats,
          ...(parsed.stats || {}),
          weekly: Array.isArray(parsed.stats?.weekly) ? parsed.stats.weekly : def.stats.weekly
        },
        settings: { ...def.settings, ...(parsed.settings || {}) }
      };
    } catch (_) {
      return getDefaultState();
    }
  }

  let state = loadState();
  let activeRuleFilter = 'all';
  let activeRuleSearch = '';
  let activeSchedFilter = 'all';
  let activeLogFilter = 'all';
  let activeLeadId = state.inbox[0]?.id || null;
  let selectedChartIdx = state.stats.weekly.length - 1;
  let selectedChartMetric = 'all';
  let simMode = 'DM';
  let hasAnimatedKpis = false;
  let hasAnimatedChart = false;
  let liveStreamTimer = null;
  let pendingConfirmCallback = null;

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // Ignore quota issues
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function nowTimeStr() {
    return new Date().toTimeString().slice(0, 8);
  }

  function formatDatetimeId(isoStr) {
    if (!isoStr) return '-';
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return isoStr;
    return d.toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function showToast(message, iconClass = 'ri-checkbox-circle-line') {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<i class="${iconClass}"></i><span>${escapeHtml(message)}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'all 0.2s ease';
      setTimeout(() => toast.remove(), 220);
    }, 2800);
  }

  function addLog(type, message, target, payload = null) {
    state.logs.unshift({
      id: `log-${Date.now()}`,
      time: nowTimeStr(),
      type,
      message,
      target,
      payload: payload || { event: type.toLowerCase(), target, message, timestamp: new Date().toISOString() }
    });
    if (state.logs.length > 60) state.logs.pop();
  }

  /* ======================================================================
     Theme & Mobile Sidebar
     ====================================================================== */
  function initTheme() {
    const btn = document.getElementById('themeToggleBtn');
    const root = document.documentElement;
    if (!btn) return;

    btn.addEventListener('click', () => {
      const isLight = root.getAttribute('data-theme') === 'light';
      if (isLight) {
        root.removeAttribute('data-theme');
        localStorage.setItem(THEME_KEY, 'dark');
        showToast('Tema Gelap (Midnight Blue) aktif', 'ri-moon-clear-line');
      } else {
        root.setAttribute('data-theme', 'light');
        localStorage.setItem(THEME_KEY, 'light');
        showToast('Tema Terang (Frost Alabaster) aktif', 'ri-sun-line');
      }
    });
  }

  function initSidebarDrawer() {
    const menuBtn = document.getElementById('mobileMenuBtn');
    const backdrop = document.getElementById('sidebarBackdrop');
    const sidebar = document.getElementById('sidebar');

    menuBtn?.addEventListener('click', () => {
      sidebar?.classList.toggle('open');
      backdrop?.classList.toggle('open');
    });
    backdrop?.addEventListener('click', () => {
      sidebar?.classList.remove('open');
      backdrop?.classList.remove('open');
    });
  }

  /* ======================================================================
     Modals & Confirmation Helper
     ====================================================================== */
  function openModal(id) {
    document.getElementById(id)?.classList.add('open');
  }

  function closeModal(id) {
    document.getElementById(id)?.classList.remove('open');
  }

  function askConfirm(title, desc, onConfirm) {
    const t = document.getElementById('confirmTitle');
    const d = document.getElementById('confirmDesc');
    if (t) t.textContent = title;
    if (d) d.textContent = desc;
    pendingConfirmCallback = onConfirm;
    openModal('confirmModal');
  }

  function initModals() {
    document.querySelectorAll('[data-open-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const modalId = btn.dataset.openModal;
        if (modalId === 'ruleModal') {
          document.getElementById('ruleForm')?.reset();
          const editField = document.getElementById('ruleEditId');
          if (editField) editField.value = '';
          const title = document.getElementById('ruleModalTitle');
          if (title) title.textContent = 'Buat Rule Auto-Reply Baru';
        }
        if (modalId === 'scheduleModal') {
          document.getElementById('scheduleForm')?.reset();
          const editField = document.getElementById('schedEditId');
          if (editField) editField.value = '';
          const title = document.getElementById('scheduleModalTitle');
          if (title) title.textContent = 'Jadwalkan Konten Instagram';
        }
        openModal(modalId);
      });
    });

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });

    document.querySelectorAll('.modal-overlay').forEach((overlay) => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) overlay.classList.remove('open');
      });
    });

    document.getElementById('confirmActionBtn')?.addEventListener('click', () => {
      closeModal('confirmModal');
      if (typeof pendingConfirmCallback === 'function') {
        pendingConfirmCallback();
        pendingConfirmCallback = null;
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-overlay.open').forEach((m) => m.classList.remove('open'));
        document.getElementById('sidebar')?.classList.remove('open');
        document.getElementById('sidebarBackdrop')?.classList.remove('open');
      }
    });
  }

  /* ======================================================================
     Shared Chrome Rendering (Sidebar Badges, Master Status)
     ====================================================================== */
  function renderSharedChrome() {
    const toggle = document.getElementById('masterBotToggle');
    const badge = document.getElementById('botStatusBadge');
    const pulseDot = document.getElementById('sidebarPulseDot');
    const connText = document.getElementById('sidebarConnText');
    const mascotSprite = document.getElementById('mascotSprite');
    const mascotQuote = document.getElementById('mascotQuote');

    if (toggle) toggle.checked = state.botActive;

    if (state.botActive) {
      if (badge) {
        badge.textContent = 'ENGINE: AKTIF';
        badge.classList.remove('paused');
      }
      pulseDot?.classList.remove('paused');
      if (connText) connText.textContent = 'Graph API Terhubung';
      if (mascotSprite) mascotSprite.src = 'assets/img/mascot-happy.png';
      if (mascotQuote) {
        mascotQuote.textContent = `Delay aman ${state.settings.minDelay}s • Max ${state.settings.maxHourly}/jam.`;
      }
    } else {
      if (badge) {
        badge.textContent = 'ENGINE: JEDA';
        badge.classList.add('paused');
      }
      pulseDot?.classList.add('paused');
      if (connText) connText.textContent = 'Bot Dijeda Sementara';
      if (mascotSprite) mascotSprite.src = 'assets/img/mascot-peek.png';
      if (mascotQuote) mascotQuote.textContent = 'Auto-reply sedang berhenti sementara.';
    }

    const handleEl = document.getElementById('sidebarHandle');
    if (handleEl) handleEl.textContent = state.settings.handle;

    const activeRules = state.rules.filter((r) => r.active).length;
    const setCount = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(val);
    };
    setCount('navRulesCount', activeRules);
    setCount('navScheduleCount', state.schedules.length);
    setCount('navInboxCount', state.inbox.length);
    setCount('navAccountsCount', state.accounts.length);
    setCount('navLogsCount', state.logs.length);
  }

  function initMascotInteraction() {
    const helper = document.querySelector('.mascot-helper');
    const quoteEl = document.getElementById('mascotQuote');
    if (!helper || !quoteEl) return;

    const tips = [
      'Tip: Tekan Ctrl+K kapan saja untuk navigasi cepat.',
      'Bot Guard: Jeda acak menjaga akun tetap aman.',
      'Aktifkan Live Auto di Dashboard untuk uji trafik.',
      `Total ${state.rules.filter((r) => r.active).length} rule aktif siap membalas.`
    ];
    let idx = 0;

    helper.addEventListener('click', () => {
      helper.classList.remove('bounce');
      void helper.offsetWidth;
      helper.classList.add('bounce');
      idx = (idx + 1) % tips.length;
      quoteEl.textContent = tips[idx];
    });
  }

  function initCommandPalette() {
    const triggerBtn = document.getElementById('openCmdBtn');
    const overlay = document.createElement('div');
    overlay.id = 'cmdPaletteOverlay';
    overlay.className = 'modal-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.innerHTML = `
      <div class="cmd-box">
        <div class="cmd-input-wrap">
          <i class="ri-search-line"></i>
          <input id="cmdSearchInput" class="cmd-input" type="text" placeholder="Ketik nama halaman atau aksi cepat..." autocomplete="off" />
          <span class="cmd-kbd">ESC</span>
        </div>
        <div id="cmdResultsList" class="cmd-list"></div>
      </div>
    `;
    document.body.appendChild(overlay);

    const inputEl = document.getElementById('cmdSearchInput');
    const listEl = document.getElementById('cmdResultsList');
    let selectedIndex = 0;

    function getCommands() {
      const cmds = [
        { label: 'Buka Ringkasan Dashboard', cat: 'Halaman', icon: 'ri-dashboard-3-line', run: () => { window.location.href = 'index.html'; } },
        { label: 'Kelola Auto-Reply Rules', cat: 'Halaman', icon: 'ri-robot-2-line', run: () => { window.location.href = 'rules.html'; } },
        { label: 'Kelola Jadwal Postingan', cat: 'Halaman', icon: 'ri-calendar-schedule-line', run: () => { window.location.href = 'scheduler.html'; } },
        { label: 'Buka Live Inbox & Leads', cat: 'Halaman', icon: 'ri-inbox-2-line', run: () => { window.location.href = 'inbox.html'; } },
        { label: 'Kelola Akun IG & OAuth', cat: 'Halaman', icon: 'ri-instagram-line', run: () => { window.location.href = 'accounts.html'; } },
        { label: 'Lihat Log & Tes Webhook', cat: 'Halaman', icon: 'ri-terminal-box-line', run: () => { window.location.href = 'logs.html'; } },
        { label: 'Pengaturan & Batas Aman API', cat: 'Halaman', icon: 'ri-settings-4-line', run: () => { window.location.href = 'settings.html'; } },
        {
          label: state.botActive ? 'Jeda Mesin Bot Utama' : 'Aktifkan Mesin Bot Utama',
          cat: 'Aksi',
          icon: 'ri-shut-down-line',
          run: () => {
            const t = document.getElementById('masterBotToggle');
            if (t) { t.checked = !state.botActive; t.dispatchEvent(new Event('change')); }
          }
        },
        {
          label: 'Ganti Tema Gelap / Terang',
          cat: 'Tampilan',
          icon: 'ri-contrast-2-line',
          run: () => { document.getElementById('themeToggleBtn')?.click(); }
        }
      ];
      if (document.getElementById('ruleModal')) {
        cmds.unshift({ label: 'Buat Rule Auto-Reply Baru', cat: 'Aksi', icon: 'ri-add-circle-line', run: () => openModal('ruleModal') });
      }
      if (document.getElementById('scheduleModal')) {
        cmds.unshift({ label: 'Jadwalkan Konten Baru', cat: 'Aksi', icon: 'ri-calendar-add-line', run: () => openModal('scheduleModal') });
      }
      return cmds;
    }

    function renderList() {
      const q = (inputEl?.value || '').toLowerCase();
      const filtered = getCommands().filter((c) => c.label.toLowerCase().includes(q) || c.cat.toLowerCase().includes(q));
      if (selectedIndex >= filtered.length) selectedIndex = Math.max(0, filtered.length - 1);

      if (!listEl) return;
      if (filtered.length === 0) {
        listEl.innerHTML = '<p class="card-desc" style="padding:14px; text-align:center;">Tidak ada perintah yang cocok.</p>';
        return;
      }
      listEl.innerHTML = filtered
        .map(
          (c, i) => `
          <button class="cmd-item ${i === selectedIndex ? 'selected' : ''}" type="button" data-cmd-idx="${i}">
            <span class="cmd-item-left"><i class="${c.icon}"></i><span>${escapeHtml(c.label)}</span></span>
            <span class="cmd-item-cat">${escapeHtml(c.cat)}</span>
          </button>
        `
        )
        .join('');

      listEl.querySelectorAll('.cmd-item').forEach((btn, i) => {
        btn.addEventListener('click', () => {
          overlay.classList.remove('open');
          filtered[i]?.run();
        });
      });
    }

    function openPalette() {
      overlay.classList.add('open');
      if (inputEl) {
        inputEl.value = '';
        selectedIndex = 0;
        renderList();
        setTimeout(() => inputEl.focus(), 40);
      }
    }

    triggerBtn?.addEventListener('click', openPalette);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) overlay.classList.remove('open');
    });

    inputEl?.addEventListener('input', () => {
      selectedIndex = 0;
      renderList();
    });

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (overlay.classList.contains('open')) overlay.classList.remove('open');
        else openPalette();
        return;
      }
      if (!overlay.classList.contains('open')) return;
      const items = listEl?.querySelectorAll('.cmd-item') || [];
      if (e.key === 'ArrowDown' && items.length > 0) {
        e.preventDefault();
        selectedIndex = (selectedIndex + 1) % items.length;
        renderList();
      } else if (e.key === 'ArrowUp' && items.length > 0) {
        e.preventDefault();
        selectedIndex = (selectedIndex - 1 + items.length) % items.length;
        renderList();
      } else if (e.key === 'Enter' && items[selectedIndex]) {
        e.preventDefault();
        items[selectedIndex].click();
      }
    });
  }

  function initMasterSwitch() {
    document.getElementById('masterBotToggle')?.addEventListener('change', (e) => {
      state.botActive = e.target.checked;
      addLog(
        'SYSTEM',
        state.botActive ? 'Mesin bot diaktifkan kembali oleh admin' : 'Mesin bot dijeda oleh admin',
        'Engine'
      );
      saveState();
      renderCurrentPage();
      showToast(state.botActive ? 'Bot Instagram aktif berjalan' : 'Bot Instagram dijeda');
    });
  }

  /* ======================================================================
     Page 1: Dashboard (index.html)
     ====================================================================== */
  function animateCount(el, targetVal) {
    if (!el) return;
    if (hasAnimatedKpis) {
      const prev = el.textContent;
      const next = targetVal.toLocaleString('id-ID');
      el.textContent = next;
      if (prev !== next) {
        el.classList.remove('pop');
        void el.offsetWidth;
        el.classList.add('pop');
      }
      return;
    }
    const start = Math.max(0, Math.round(targetVal * 0.45));
    const steps = 16;
    let step = 0;
    const timer = setInterval(() => {
      step += 1;
      const val = Math.round(start + ((targetVal - start) * step) / steps);
      el.textContent = val.toLocaleString('id-ID');
      if (step >= steps) clearInterval(timer);
    }, 24);
  }

  function renderDashboardPage() {
    const dmEl = document.getElementById('kpiDmCount');
    const cmEl = document.getElementById('kpiCommentCount');
    const scEl = document.getElementById('kpiScheduledCount');
    const nextEl = document.getElementById('kpiNextSchedule');

    animateCount(dmEl, state.stats.dmReplied);
    animateCount(cmEl, state.stats.commentsReplied);
    if (scEl) scEl.textContent = String(state.schedules.length);
    hasAnimatedKpis = true;
    if (nextEl) {
      nextEl.textContent = state.schedules[0]
        ? `Terdekat: ${formatDatetimeId(state.schedules[0].datetime)}`
        : 'Belum ada jadwal antrean';
    }

    const chart = document.getElementById('weeklyChart');
    const detailBar = document.getElementById('chartDetailBar');
    if (chart) {
      const getVal = (d) => {
        const dm = Math.round(d.count * 0.62);
        if (selectedChartMetric === 'dm') return dm;
        if (selectedChartMetric === 'comment') return d.count - dm;
        return d.count;
      };
      const maxVal = Math.max(...state.stats.weekly.map(getVal), 60);
      const metricLabel = selectedChartMetric === 'dm' ? 'DM' : selectedChartMetric === 'comment' ? 'Komentar' : 'Total';
      const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const shouldAnimateEntrance = !hasAnimatedChart && !prefersReducedMotion;

      const animateChartValue = (el, targetVal, delayMs) => {
        const duration = 560;
        const startVal = Math.max(0, Math.round(targetVal * 0.25));
        const startAt = performance.now() + delayMs;
        el.textContent = String(startVal);
        const tick = (now) => {
          if (now < startAt) {
            requestAnimationFrame(tick);
            return;
          }
          const progress = Math.min(1, (now - startAt) / duration);
          const eased = 1 - Math.pow(1 - progress, 3);
          el.textContent = String(Math.round(startVal + (targetVal - startVal) * eased));
          if (progress < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      };

      if (chart.children.length !== state.stats.weekly.length) {
        chart.innerHTML = state.stats.weekly
          .map((item, idx) => {
            const val = getVal(item);
            const pct = Math.max(12, Math.round((val / maxVal) * 100));
            const selCls = idx === selectedChartIdx ? 'selected' : '';
            const delayMs = shouldAnimateEntrance ? idx * 60 : 0;
            const initHeight = shouldAnimateEntrance ? '0%' : `${pct}%`;
            return `
              <div class="chart-col ${selCls}" data-chart-idx="${idx}" tabindex="0" role="button" aria-label="${escapeHtml(item.day)}: ${val} ${metricLabel}">
                <span class="chart-tooltip">${escapeHtml(item.day)}: ${val} ${metricLabel}</span>
                <span class="chart-bar-val">${val}</span>
                <div class="chart-bar-track"><div class="chart-bar-fill" data-target-height="${pct}%" style="height: ${initHeight}; transition-delay: ${delayMs}ms;"></div></div>
                <span class="chart-bar-day">${escapeHtml(item.day)}</span>
              </div>
            `;
          })
          .join('');

        if (shouldAnimateEntrance) {
          const cols = chart.querySelectorAll('.chart-col');
          cols.forEach((col, idx) => {
            const valEl = col.querySelector('.chart-bar-val');
            const targetVal = getVal(state.stats.weekly[idx]);
            if (valEl) animateChartValue(valEl, targetVal, idx * 60);
          });
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              chart.querySelectorAll('.chart-bar-fill').forEach((fill) => {
                fill.style.height = fill.dataset.targetHeight || '0%';
              });
            });
          });
        }
        hasAnimatedChart = true;
      } else {
        Array.from(chart.children).forEach((col, idx) => {
          const item = state.stats.weekly[idx];
          const val = getVal(item);
          const pct = Math.max(12, Math.round((val / maxVal) * 100));
          col.classList.toggle('selected', idx === selectedChartIdx);
          col.setAttribute('aria-label', `${item.day}: ${val} ${metricLabel}`);
          const tooltipEl = col.querySelector('.chart-tooltip');
          const valEl = col.querySelector('.chart-bar-val');
          const fillEl = col.querySelector('.chart-bar-fill');
          if (tooltipEl) tooltipEl.textContent = `${item.day}: ${val} ${metricLabel}`;
          if (valEl) valEl.textContent = String(val);
          if (fillEl) {
            fillEl.style.transitionDelay = prefersReducedMotion ? '0ms' : `${idx * 30}ms`;
            fillEl.style.height = `${pct}%`;
          }
        });
      }
    }
    if (detailBar && state.stats.weekly[selectedChartIdx]) {
      const chosen = state.stats.weekly[selectedChartIdx];
      const dmEst = Math.round(chosen.count * 0.62);
      const cmEst = chosen.count - dmEst;
      detailBar.innerHTML = `
        <span><strong style="color:var(--text-primary);">${escapeHtml(chosen.day)}:</strong> ${chosen.count} total interaksi (<span style="color:var(--text-accent);">${dmEst} DM</span> • ${cmEst} Komentar)</span>
        <a href="logs.html" style="color:var(--text-accent); font-weight:600;">Lihat log &rarr;</a>
      `;
    }

    const recent = document.getElementById('dashboardRecentLogs');
    if (recent) recent.innerHTML = buildLogMarkup(state.logs.slice(0, 5));
  }

  function initDashboardPage() {
    function triggerSimulatedActivity(silentToast = false) {
      if (!state.botActive) {
        if (!silentToast) showToast('Aktifkan engine bot terlebih dahulu untuk simulasi.', 'ri-alert-line');
        return;
      }
      const samples = [
        { type: 'DM', target: '@akbar.codes', msg: 'Auto-reply terkirim untuk keyword "pricelist"', kind: 'dm' },
        { type: 'KOMENTAR', target: '@sinta_store', msg: 'Membalas komentar Reels ("link") & kirim DM', kind: 'comment' },
        { type: 'DM', target: '@farhan.ux', msg: 'Auto-reply alur pemesanan ("order")', kind: 'dm' },
        { type: 'KOMENTAR', target: '@nadia.studio', msg: 'Trigger keyword "harga" di postingan Carousel', kind: 'comment' }
      ];
      const pick = samples[Math.floor(Math.random() * samples.length)];
      if (pick.kind === 'dm') {
        state.stats.dmReplied += 1;
        state.stats.dmDailyUsed += 1;
      } else {
        state.stats.commentsReplied += 1;
      }
      state.stats.apiHourlyUsed += 1;
      state.stats.weekly[state.stats.weekly.length - 1].count += 1;
      addLog(pick.type, pick.msg, pick.target);
      saveState();
      renderCurrentPage();
      const firstLog = document.querySelector('#dashboardRecentLogs .log-item');
      firstLog?.classList.add('flash-new');
      if (!silentToast) showToast(`Simulasi: ${pick.type} ke ${pick.target}`);
    }

    document.getElementById('simulateEventBtn')?.addEventListener('click', () => triggerSimulatedActivity(false));

    document.querySelectorAll('[data-kpi-href]').forEach((card) => {
      card.addEventListener('click', () => {
        window.location.href = card.dataset.kpiHref;
      });
    });

    document.getElementById('chartMetricTabs')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-chart-metric]');
      if (!btn) return;
      selectedChartMetric = btn.dataset.chartMetric;
      document.querySelectorAll('[data-chart-metric]').forEach((el) => el.classList.toggle('active', el === btn));
      renderDashboardPage();
    });

    document.getElementById('simModeTabs')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-sim-mode]');
      if (!btn) return;
      simMode = btn.dataset.simMode;
      document.querySelectorAll('[data-sim-mode]').forEach((el) => el.classList.toggle('active', el === btn));
      const inp = document.getElementById('simInput');
      if (inp) inp.placeholder = simMode === 'Komentar' ? 'Ketik komentar postingan uji...' : 'Ketik pesan DM uji...';
    });

    const weeklyChartEl = document.getElementById('weeklyChart');
    weeklyChartEl?.addEventListener('click', (e) => {
      const col = e.target.closest('[data-chart-idx]');
      if (!col) return;
      selectedChartIdx = Number(col.dataset.chartIdx);
      renderDashboardPage();
    });
    weeklyChartEl?.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const col = e.target.closest('[data-chart-idx]');
      if (!col) return;
      e.preventDefault();
      selectedChartIdx = Number(col.dataset.chartIdx);
      renderDashboardPage();
    });

    const liveBtn = document.getElementById('liveStreamBtn');
    liveBtn?.addEventListener('click', () => {
      const dot = liveBtn.querySelector('.pulse-dot');
      if (liveStreamTimer) {
        clearInterval(liveStreamTimer);
        liveStreamTimer = null;
        liveBtn.classList.remove('active');
        dot?.classList.add('paused');
        showToast('Mode Live Auto dimatikan');
      } else {
        if (!state.botActive) {
          showToast('Aktifkan engine bot dulu untuk Live Auto.', 'ri-alert-line');
          return;
        }
        liveBtn.classList.add('active');
        dot?.classList.remove('paused');
        showToast('Mode Live Auto aktif (update tiap 5 dtk)');
        triggerSimulatedActivity(true);
        liveStreamTimer = setInterval(() => triggerSimulatedActivity(true), 5000);
      }
    });

    const simForm = document.getElementById('simForm');
    const simInput = document.getElementById('simInput');
    const simWindow = document.getElementById('simChatWindow');

    function runTriggerSim(text) {
      if (!simWindow) return;
      const inc = document.createElement('div');
      inc.className = 'chat-bubble incoming';
      inc.innerHTML = `<span class="chat-meta">@pengunjung_uji • ${escapeHtml(simMode)}</span>${escapeHtml(text)}`;
      simWindow.appendChild(inc);

      const typing = document.createElement('div');
      typing.className = 'typing-indicator';
      typing.innerHTML = '<span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span>';
      simWindow.appendChild(typing);
      simWindow.scrollTop = simWindow.scrollHeight;

      setTimeout(() => {
        typing.remove();
        const lower = text.toLowerCase();
        const matched =
          state.rules.find((r) => r.active && r.channel === simMode && r.keywords.some((kw) => lower.includes(kw.toLowerCase()))) ||
          state.rules.find((r) => r.active && r.keywords.some((kw) => lower.includes(kw.toLowerCase())));

        const out = document.createElement('div');
        out.className = 'chat-bubble outgoing';
        if (!state.botActive) {
          out.innerHTML = `<span class="chat-meta">Engine Dijeda</span>Bot tidak membalas karena engine dalam status JEDA.`;
        } else if (matched) {
          matched.hits += 1;
          state.stats.dmReplied += 1;
          addLog(
            matched.channel === 'Komentar' ? 'KOMENTAR' : 'DM',
            `Simulator memicu rule "${matched.name}"`,
            '@pengunjung_uji'
          );
          saveState();
          renderCurrentPage();
          out.innerHTML = `<span class="chat-meta">chronovyr IG-Bot • Rule: ${escapeHtml(matched.name)}</span>${escapeHtml(matched.reply)}`;
        } else {
          out.innerHTML = `<span class="chat-meta">Tidak Ada Kata Kunci Cocok</span>Pesan diteruskan ke kotak masuk manual (admin).`;
        }
        simWindow.appendChild(out);
        simWindow.scrollTop = simWindow.scrollHeight;
      }, 420);
    }

    simForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const txt = simInput?.value.trim();
      if (!txt) return;
      runTriggerSim(txt);
      simInput.value = '';
    });

    document.querySelectorAll('[data-sim-preset]').forEach((chip) => {
      chip.addEventListener('click', () => runTriggerSim(chip.dataset.simPreset));
    });
  }

  /* ======================================================================
     Page 2: Rules (rules.html) + Rule Modal (shared with index.html)
     ====================================================================== */
  function renderRulesPage() {
    const grid = document.getElementById('rulesGrid');
    if (!grid) return;

    const q = activeRuleSearch.toLowerCase();
    const filtered = state.rules.filter((r) => {
      const catMatch = activeRuleFilter === 'all' || r.channel === activeRuleFilter;
      const textMatch =
        !q ||
        r.name.toLowerCase().includes(q) ||
        r.reply.toLowerCase().includes(q) ||
        r.keywords.some((k) => k.toLowerCase().includes(q));
      return catMatch && textMatch;
    });

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div class="card" style="grid-column: 1 / -1; text-align:center; padding:36px;">
          <p class="card-desc">Tidak ada rule yang cocok dengan filter atau pencarian saat ini.</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = filtered
      .map((rule) => {
        const badgeCls =
          rule.channel === 'DM' ? 'badge-blue' : rule.channel === 'Komentar' ? 'badge-cyan' : 'badge-amber';
        return `
          <article class="rule-card ${rule.active ? '' : 'disabled'}">
            <div class="rule-head">
              <div>
                <span class="badge ${badgeCls}">${escapeHtml(rule.channel)}</span>
                <h3 class="rule-title" style="margin-top:8px;">${escapeHtml(rule.name)}</h3>
              </div>
              <label class="switch" title="Aktifkan/nonaktifkan rule">
                <input type="checkbox" data-toggle-rule="${escapeHtml(rule.id)}" ${rule.active ? 'checked' : ''} />
                <span class="switch-slider"></span>
              </label>
            </div>
            <div class="rule-keywords">
              ${rule.keywords.map((kw) => `<span class="kw-tag" data-copy-kw="${escapeHtml(kw)}" title="Klik untuk salin kata kunci">#${escapeHtml(kw)}</span>`).join('')}
            </div>
            <div class="rule-reply-preview">${escapeHtml(rule.reply)}</div>
            <div class="rule-foot">
              <span>Dipicu <strong>${rule.hits}x</strong></span>
              <div class="action-row">
                <button class="btn-ghost" type="button" data-flow-rule="${escapeHtml(rule.id)}" title="Preview Alur">
                  <i class="ri-flow-chart"></i><span>Alur</span>
                </button>
                <button class="btn-ghost" type="button" data-edit-rule="${escapeHtml(rule.id)}" title="Edit Rule">
                  <i class="ri-edit-line"></i><span>Edit</span>
                </button>
                <button class="btn-danger-ghost btn-sm" type="button" data-delete-rule="${escapeHtml(rule.id)}" aria-label="Hapus">
                  <i class="ri-delete-bin-line"></i>
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function initRuleHandlers() {
    document.getElementById('ruleForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const editId = document.getElementById('ruleEditId')?.value || '';
      const name = document.getElementById('ruleName').value.trim();
      const channel = document.getElementById('ruleChannel').value;
      const keywords = document
        .getElementById('ruleKeywords')
        .value.split(',')
        .map((k) => k.trim())
        .filter(Boolean);
      const reply = document.getElementById('ruleReply').value.trim();

      if (!name || keywords.length === 0 || !reply) return;

      if (editId) {
        const target = state.rules.find((r) => r.id === editId);
        if (target) {
          target.name = name;
          target.channel = channel;
          target.keywords = keywords;
          target.reply = reply;
          addLog('SYSTEM', `Rule "${name}" diperbarui`, channel);
          showToast('Rule berhasil diperbarui');
        }
      } else {
        state.rules.unshift({
          id: `rule-${Date.now()}`,
          name,
          channel,
          keywords,
          reply,
          active: true,
          hits: 0
        });
        addLog('SYSTEM', `Rule baru ditambahkan: "${name}"`, channel);
        showToast('Rule auto-reply baru disimpan');
      }

      saveState();
      renderCurrentPage();
      e.target.reset();
      closeModal('ruleModal');
    });

    document.getElementById('rulesFilterGroup')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-rule-filter]');
      if (!btn) return;
      activeRuleFilter = btn.dataset.ruleFilter;
      document.querySelectorAll('[data-rule-filter]').forEach((el) => el.classList.toggle('active', el === btn));
      renderRulesPage();
    });

    document.getElementById('ruleSearchInput')?.addEventListener('input', (e) => {
      activeRuleSearch = e.target.value;
      renderRulesPage();
    });

    document.getElementById('rulesGrid')?.addEventListener('change', (e) => {
      const toggle = e.target.closest('[data-toggle-rule]');
      if (!toggle) return;
      const rule = state.rules.find((r) => r.id === toggle.dataset.toggleRule);
      if (!rule) return;
      rule.active = toggle.checked;
      addLog('SYSTEM', `Rule "${rule.name}" ${rule.active ? 'diaktifkan' : 'dinonaktifkan'}`, rule.channel);
      saveState();
      renderCurrentPage();
      showToast(`Rule "${rule.name}" diperbarui`);
    });

    document.getElementById('rulesGrid')?.addEventListener('click', (e) => {
      const kwEl = e.target.closest('[data-copy-kw]');
      if (kwEl) {
        const kw = kwEl.dataset.copyKw;
        if (navigator.clipboard && kw) navigator.clipboard.writeText(kw).catch(() => {});
        showToast(`Kata kunci "#${kw}" disalin`);
        return;
      }

      const editBtn = e.target.closest('[data-edit-rule]');
      if (editBtn) {
        const rule = state.rules.find((r) => r.id === editBtn.dataset.editRule);
        if (!rule) return;
        document.getElementById('ruleEditId').value = rule.id;
        document.getElementById('ruleName').value = rule.name;
        document.getElementById('ruleChannel').value = rule.channel;
        document.getElementById('ruleKeywords').value = rule.keywords.join(', ');
        document.getElementById('ruleReply').value = rule.reply;
        document.getElementById('ruleModalTitle').textContent = 'Edit Rule Auto-Reply';
        openModal('ruleModal');
        return;
      }

      const flowBtn = e.target.closest('[data-flow-rule]');
      if (flowBtn) {
        const rule = state.rules.find((r) => r.id === flowBtn.dataset.flowRule);
        const body = document.getElementById('ruleFlowBody');
        if (!rule || !body) return;
        body.innerHTML = `
          <div class="flow-step-box">
            <span class="flow-step-num">1</span>
            <div>
              <strong>Pemicu Masuk (${escapeHtml(rule.channel)})</strong>
              <p class="card-desc">Webhook mendeteksi pesan baru dengan salah satu kata kunci: ${rule.keywords.map((k) => `#${escapeHtml(k)}`).join(', ')}</p>
            </div>
          </div>
          <div class="flow-step-box">
            <span class="flow-step-num">2</span>
            <div>
              <strong>Validasi Keamanan &amp; Jeda Natural</strong>
              <p class="card-desc">Bot menyaring kata blacklist lalu menunggu jeda aman minimal ${state.settings.minDelay} detik.</p>
            </div>
          </div>
          <div class="flow-step-box">
            <span class="flow-step-num">3</span>
            <div>
              <strong>Kirim Balasan Otomatis</strong>
              <p class="card-desc">${escapeHtml(rule.reply)}</p>
            </div>
          </div>
        `;
        openModal('ruleFlowModal');
        return;
      }

      const delBtn = e.target.closest('[data-delete-rule]');
      if (delBtn) {
        const targetId = delBtn.dataset.deleteRule;
        const rule = state.rules.find((r) => r.id === targetId);
        askConfirm('Hapus Rule Ini?', `Rule "${rule?.name || ''}" akan dihapus permanen dari daftar otomasi.`, () => {
          state.rules = state.rules.filter((r) => r.id !== targetId);
          saveState();
          renderCurrentPage();
          showToast('Rule berhasil dihapus', 'ri-delete-bin-line');
        });
      }
    });
  }

  /* ======================================================================
     Page 3: Scheduler (scheduler.html) + Schedule Modal (shared)
     ====================================================================== */
  function renderSchedulerPage() {
    const list = document.getElementById('scheduleList');
    if (!list) return;

    const filtered = state.schedules.filter(
      (s) => activeSchedFilter === 'all' || s.type === activeSchedFilter
    );

    if (filtered.length === 0) {
      list.innerHTML = `
        <div class="card" style="grid-column: 1 / -1; text-align:center; padding:36px;">
          <p class="card-desc">Belum ada antrean konten pada kategori ini.</p>
        </div>
      `;
      return;
    }

    const iconMap = {
      Reels: 'ri-film-line',
      Carousel: 'ri-carousel-view',
      Feed: 'ri-image-2-line',
      Story: 'ri-smartphone-line'
    };

    list.innerHTML = filtered
      .map((item) => {
        const icon = iconMap[item.type] || 'ri-instagram-line';
        const statusCls = item.status === 'Terjadwal' ? 'badge-green' : 'badge-amber';
        return `
          <article class="schedule-card">
            <div class="rule-head">
              <span class="badge badge-blue">${escapeHtml(item.type)}</span>
              <span class="badge ${statusCls} status-toggle-badge" data-toggle-sched-status="${escapeHtml(item.id)}" title="Klik untuk ubah Terjadwal / Draft">${escapeHtml(item.status)}</span>
            </div>
            <div class="schedule-preview">
              <div class="schedule-thumb"><i class="${icon}"></i></div>
              <div style="min-width:0;">
                <h3 class="rule-title">${escapeHtml(item.title)}</h3>
                <p class="schedule-caption">${escapeHtml(item.caption)}</p>
              </div>
            </div>
            <div class="rule-foot">
              <span><i class="ri-time-line"></i> ${escapeHtml(formatDatetimeId(item.datetime))}</span>
              <div class="action-row">
                <button class="btn-ghost" type="button" data-publish-sched="${escapeHtml(item.id)}" title="Publish Sekarang">
                  <i class="ri-send-plane-line"></i><span>Tayang</span>
                </button>
                <button class="btn-ghost" type="button" data-preview-sched="${escapeHtml(item.id)}">
                  <i class="ri-eye-line"></i><span>Preview</span>
                </button>
                <button class="btn-ghost" type="button" data-edit-sched="${escapeHtml(item.id)}">
                  <i class="ri-edit-line"></i>
                </button>
                <button class="btn-danger-ghost btn-sm" type="button" data-delete-sched="${escapeHtml(item.id)}" aria-label="Hapus jadwal">
                  <i class="ri-delete-bin-line"></i>
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function initScheduleHandlers() {
    document.getElementById('scheduleForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const editId = document.getElementById('schedEditId')?.value || '';
      const title = document.getElementById('schedTitle').value.trim();
      const type = document.getElementById('schedType').value;
      const datetime = document.getElementById('schedDatetime').value;
      const statusEl = document.getElementById('schedStatus');
      const status = statusEl ? statusEl.value : 'Terjadwal';
      const caption = document.getElementById('schedCaption').value.trim();

      if (!title || !datetime || !caption) return;

      if (editId) {
        const item = state.schedules.find((s) => s.id === editId);
        if (item) {
          item.title = title;
          item.type = type;
          item.datetime = datetime;
          item.status = status;
          item.caption = caption;
          addLog('POST', `Jadwal "${title}" diperbarui`, type);
          showToast('Jadwal konten diperbarui');
        }
      } else {
        state.schedules.unshift({
          id: `sched-${Date.now()}`,
          title,
          type,
          datetime,
          caption,
          status
        });
        addLog('POST', `Jadwal konten baru ditambahkan (${type})`, title);
        showToast('Konten berhasil masuk antrean jadwal');
      }

      saveState();
      renderCurrentPage();
      e.target.reset();
      closeModal('scheduleModal');
    });

    document.getElementById('schedFilterGroup')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-sched-filter]');
      if (!btn) return;
      activeSchedFilter = btn.dataset.schedFilter;
      document.querySelectorAll('[data-sched-filter]').forEach((el) => el.classList.toggle('active', el === btn));
      renderSchedulerPage();
    });

    document.getElementById('scheduleList')?.addEventListener('click', (e) => {
      const stBadge = e.target.closest('[data-toggle-sched-status]');
      if (stBadge) {
        const item = state.schedules.find((s) => s.id === stBadge.dataset.toggleSchedStatus);
        if (!item) return;
        item.status = item.status === 'Terjadwal' ? 'Draft' : 'Terjadwal';
        saveState();
        renderCurrentPage();
        showToast(`Status "${item.title}" diubah ke ${item.status}`);
        return;
      }

      const pubBtn = e.target.closest('[data-publish-sched]');
      if (pubBtn) {
        const id = pubBtn.dataset.publishSched;
        const item = state.schedules.find((s) => s.id === id);
        if (!item) return;
        state.schedules = state.schedules.filter((s) => s.id !== id);
        state.stats.apiHourlyUsed += 1;
        addLog('POST', `Konten "${item.title}" dipublikasikan sekarang (${item.type})`, state.settings.handle);
        saveState();
        renderCurrentPage();
        showToast(`"${item.title}" berhasil dipublikasikan!`);
        return;
      }

      const prevBtn = e.target.closest('[data-preview-sched]');
      if (prevBtn) {
        const item = state.schedules.find((s) => s.id === prevBtn.dataset.previewSched);
        const container = document.getElementById('postPreviewContainer');
        if (!item || !container) return;
        container.innerHTML = `
          <div class="ig-mockup-card">
            <div class="ig-mockup-head">
              <div class="ig-mockup-user">
                <div class="ig-mockup-avatar"><img src="assets/img/chronovyr-icon.png" alt="IG" /></div>
                <span>${escapeHtml(state.settings.handle)}</span>
              </div>
              <span class="badge badge-blue">${escapeHtml(item.type)}</span>
            </div>
            <div class="ig-mockup-media">
              <i class="ri-instagram-line"></i>
              <strong>${escapeHtml(item.title)}</strong>
              <span class="card-desc">Tayang: ${escapeHtml(formatDatetimeId(item.datetime))}</span>
            </div>
            <div class="ig-mockup-body">
              <div class="ig-mockup-actions">
                <i class="ri-heart-3-line"></i>
                <i class="ri-chat-3-line"></i>
                <i class="ri-send-plane-line"></i>
              </div>
              <p><strong>${escapeHtml(state.settings.handle.replace('@', ''))}</strong> ${escapeHtml(item.caption)}</p>
            </div>
          </div>
        `;
        openModal('postPreviewModal');
        return;
      }

      const editBtn = e.target.closest('[data-edit-sched]');
      if (editBtn) {
        const item = state.schedules.find((s) => s.id === editBtn.dataset.editSched);
        if (!item) return;
        document.getElementById('schedEditId').value = item.id;
        document.getElementById('schedTitle').value = item.title;
        document.getElementById('schedType').value = item.type;
        document.getElementById('schedDatetime').value = item.datetime;
        const stEl = document.getElementById('schedStatus');
        if (stEl) stEl.value = item.status;
        document.getElementById('schedCaption').value = item.caption;
        document.getElementById('scheduleModalTitle').textContent = 'Edit Jadwal Konten';
        openModal('scheduleModal');
        return;
      }

      const delBtn = e.target.closest('[data-delete-sched]');
      if (delBtn) {
        const id = delBtn.dataset.deleteSched;
        askConfirm('Hapus Jadwal Postingan?', 'Konten ini akan dikeluarkan dari antrean publikasi otomatis.', () => {
          state.schedules = state.schedules.filter((s) => s.id !== id);
          saveState();
          renderCurrentPage();
          showToast('Jadwal postingan dihapus', 'ri-delete-bin-line');
        });
      }
    });
  }

  /* ======================================================================
     Page 4: Live Inbox & CRM Leads (inbox.html)
     ====================================================================== */
  function renderInboxPage() {
    const listEl = document.getElementById('threadList');
    const msgEl = document.getElementById('threadMessages');
    if (!listEl || !msgEl) return;

    const q = (document.getElementById('inboxSearchInput')?.value || '').toLowerCase();
    const filtered = state.inbox.filter(
      (t) =>
        !q ||
        t.username.toLowerCase().includes(q) ||
        t.messages.some((m) => m.text.toLowerCase().includes(q))
    );

    listEl.innerHTML = filtered
      .map((t) => {
        const lastMsg = t.messages[t.messages.length - 1]?.text || '';
        const isActive = t.id === activeLeadId;
        return `
          <button class="thread-item ${isActive ? 'active' : ''}" type="button" data-select-lead="${escapeHtml(t.id)}">
            <div class="thread-top">
              <span class="thread-user">${escapeHtml(t.username)}</span>
              <span class="thread-time">${escapeHtml(t.lastTime)}</span>
            </div>
            <div class="thread-snippet">${escapeHtml(lastMsg)}</div>
            <div style="display:flex; gap:6px; margin-top:2px;">
              <span class="badge badge-blue">${escapeHtml(t.tag)}</span>
              <span class="badge ${t.mode === 'auto' ? 'badge-green' : 'badge-amber'}">${t.mode === 'auto' ? 'Auto' : 'Manual'}</span>
            </div>
          </button>
        `;
      })
      .join('');

    const current = state.inbox.find((t) => t.id === activeLeadId) || state.inbox[0];
    if (!current) return;
    activeLeadId = current.id;

    document.getElementById('activeLeadUsername').textContent = current.username;
    document.getElementById('activeLeadStatusLine').textContent = `${
      current.mode === 'auto' ? 'Bot Aktif' : 'Manual Admin'
    } • ${current.tag}`;

    msgEl.innerHTML = current.messages
      .map(
        (m) => `
        <div class="chat-bubble ${m.from === 'user' ? 'incoming' : 'outgoing'}">
          <span class="chat-meta">${m.from === 'user' ? escapeHtml(current.username) : m.from === 'admin' ? 'Admin Manual' : 'chronovyr IG-Bot'} • ${escapeHtml(m.time)}</span>
          ${escapeHtml(m.text)}
        </div>
      `
      )
      .join('');
    msgEl.scrollTop = msgEl.scrollHeight;
  }

  function initInboxPage() {
    document.getElementById('inboxSearchInput')?.addEventListener('input', renderInboxPage);

    document.getElementById('simIncomingInboxBtn')?.addEventListener('click', () => {
      const lead = state.inbox.find((t) => t.id === activeLeadId);
      if (!lead) return;
      const prompts = ['Halo min, info harga terbarunya dong?', 'Cara order paket custom gmn ya?', 'Bisa minta link web portofolionya?'];
      const text = prompts[Math.floor(Math.random() * prompts.length)];
      const tStr = nowTimeStr().slice(0, 5);
      lead.messages.push({ from: 'user', time: tStr, text });
      lead.lastTime = tStr;
      saveState();
      renderInboxPage();

      if (state.botActive && lead.mode === 'auto') {
        const msgBox = document.getElementById('threadMessages');
        if (msgBox) {
          const typing = document.createElement('div');
          typing.className = 'typing-indicator';
          typing.innerHTML = '<span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span>';
          msgBox.appendChild(typing);
          msgBox.scrollTop = msgBox.scrollHeight;
        }
        setTimeout(() => {
          const lower = text.toLowerCase();
          const matched = state.rules.find((r) => r.active && r.keywords.some((k) => lower.includes(k.toLowerCase())));
          const replyText = matched
            ? matched.reply
            : 'Terima kasih sudah menghubungi chronovyr! Admin kami akan segera membalas pesan Anda.';
          lead.messages.push({ from: 'bot', time: nowTimeStr().slice(0, 5), text: replyText });
          state.stats.dmReplied += 1;
          addLog('DM', `Bot membalas otomatis di Live Inbox`, lead.username);
          saveState();
          renderInboxPage();
          renderSharedChrome();
          showToast(`Bot membalas otomatis ke ${lead.username}`);
        }, 550);
      } else {
        showToast(`Pesan masuk baru dari ${lead.username} (Mode Manual)`);
      }
    });

    document.getElementById('threadList')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-select-lead]');
      if (!btn) return;
      activeLeadId = btn.dataset.selectLead;
      renderInboxPage();
    });

    document.getElementById('inboxReplyForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('inboxReplyInput');
      const text = input?.value.trim();
      const lead = state.inbox.find((t) => t.id === activeLeadId);
      if (!text || !lead) return;

      const tStr = nowTimeStr().slice(0, 5);
      lead.messages.push({ from: 'admin', time: tStr, text });
      lead.lastTime = tStr;
      lead.mode = 'manual';
      addLog('DM', 'Balasan manual dikirim admin dari Live Inbox', lead.username);
      saveState();
      input.value = '';
      renderInboxPage();
      renderSharedChrome();
      showToast(`Pesan terkirim ke ${lead.username}`);
    });

    document.getElementById('openLeadDetailBtn')?.addEventListener('click', () => {
      const lead = state.inbox.find((t) => t.id === activeLeadId);
      if (!lead) return;
      document.getElementById('leadTagSelect').value = lead.tag;
      document.getElementById('leadBotPausedSelect').value = lead.mode;
      document.getElementById('leadNotesInput').value = lead.notes || '';
    });

    document.getElementById('leadDetailForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const lead = state.inbox.find((t) => t.id === activeLeadId);
      if (!lead) return;
      lead.tag = document.getElementById('leadTagSelect').value;
      lead.mode = document.getElementById('leadBotPausedSelect').value;
      lead.notes = document.getElementById('leadNotesInput').value.trim();
      saveState();
      closeModal('leadDetailModal');
      renderInboxPage();
      showToast(`Status lead ${lead.username} diperbarui`);
    });

    document.querySelectorAll('[data-pick-template]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const input = document.getElementById('inboxReplyInput');
        if (input) {
          input.value = btn.dataset.pickTemplate;
          input.focus();
        }
        closeModal('templateModal');
      });
    });
  }

  /* ======================================================================
     Page 5: Accounts (accounts.html)
     ====================================================================== */
  function renderAccountsPage() {
    const grid = document.getElementById('accountsGrid');
    if (!grid) return;

    grid.innerHTML = state.accounts
      .map(
        (acc) => `
      <article class="account-card">
        <div class="account-head">
          <div class="account-id-block">
            <div class="ig-avatar"><div class="ig-avatar-inner"><img src="assets/img/chronovyr-icon.png" alt="IG" /></div></div>
            <div>
              <h3 class="rule-title">${escapeHtml(acc.handle)}</h3>
              <span class="card-desc">${escapeHtml(acc.role)} Account</span>
            </div>
          </div>
          <span class="badge ${acc.primary ? 'badge-blue' : 'badge-green'}">${acc.primary ? 'Utama' : escapeHtml(acc.status)}</span>
        </div>

        <div class="account-metrics">
          <div>
            <div class="account-metric-val">${escapeHtml(acc.followers)}</div>
            <div class="account-metric-lbl">Pengikut</div>
          </div>
          <div>
            <div class="account-metric-val">${acc.dailyDm}</div>
            <div class="account-metric-lbl">DM Hari Ini</div>
          </div>
          <div>
            <div class="account-metric-val">${escapeHtml(acc.latency)}</div>
            <div class="account-metric-lbl">Latensi API</div>
          </div>
        </div>

        <div class="rule-foot">
          <button class="btn-ghost" type="button" data-inspect-acc="${escapeHtml(acc.id)}">
            <i class="ri-pulse-line"></i><span>Cek Token</span>
          </button>
          <div class="action-row">
            ${
              !acc.primary
                ? `<button class="btn-ghost" type="button" data-primary-acc="${escapeHtml(acc.id)}">Jadikan Utama</button>`
                : ''
            }
            ${
              state.accounts.length > 1
                ? `<button class="btn-danger-ghost btn-sm" type="button" data-remove-acc="${escapeHtml(acc.id)}"><i class="ri-link-unlink-m"></i></button>`
                : ''
            }
          </div>
        </div>
      </article>
    `
      )
      .join('');
  }

  function initAccountsPage() {
    document.getElementById('connectAccountForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      let handle = document.getElementById('accHandleInput').value.trim();
      const role = document.getElementById('accRoleInput').value;
      const token = document.getElementById('accTokenInput').value.trim();
      if (!handle || !token) return;
      if (!handle.startsWith('@')) handle = `@${handle}`;

      state.accounts.push({
        id: `acc-${Date.now()}`,
        handle,
        role,
        status: 'Terhubung',
        primary: false,
        followers: '1.2K',
        dailyDm: 0,
        latency: '92ms',
        tokenPreview: `${token.slice(0, 4)}...${token.slice(-4)}`
      });
      addLog('SYSTEM', `Akun Instagram baru terhubung: ${handle}`, 'Graph API');
      saveState();
      renderCurrentPage();
      e.target.reset();
      closeModal('connectAccountModal');
      showToast(`Akun ${handle} berhasil dihubungkan`);
    });

    document.getElementById('copyOauthUrlBtn')?.addEventListener('click', () => {
      const txt = document.getElementById('oauthConnectUrl')?.textContent || '';
      if (navigator.clipboard && txt) navigator.clipboard.writeText(txt).catch(() => {});
      showToast('Link OAuth disalin ke clipboard');
    });

    document.getElementById('accountsGrid')?.addEventListener('click', (e) => {
      const inspBtn = e.target.closest('[data-inspect-acc]');
      if (inspBtn) {
        const acc = state.accounts.find((a) => a.id === inspBtn.dataset.inspectAcc);
        const body = document.getElementById('accountDetailBody');
        if (!acc || !body) return;
        body.innerHTML = `
          <div class="flow-step-box">
            <span class="flow-step-num"><i class="ri-check-line"></i></span>
            <div><strong>Token Aktif (${escapeHtml(acc.handle)})</strong><p class="card-desc">Potongan token: <code>${escapeHtml(acc.tokenPreview)}</code></p></div>
          </div>
          <div class="flow-step-box">
            <span class="flow-step-num"><i class="ri-shield-check-line"></i></span>
            <div><strong>Izin Graph API Valid</strong><p class="card-desc">Scope: instagram_basic, instagram_manage_messages, instagram_manage_comments</p></div>
          </div>
        `;
        openModal('accountDetailModal');
        return;
      }

      const primBtn = e.target.closest('[data-primary-acc]');
      if (primBtn) {
        const id = primBtn.dataset.primaryAcc;
        state.accounts.forEach((a) => {
          a.primary = a.id === id;
          if (a.primary) state.settings.handle = a.handle;
        });
        saveState();
        renderCurrentPage();
        showToast(`Akun utama diubah ke ${state.settings.handle}`);
        return;
      }

      const remBtn = e.target.closest('[data-remove-acc]');
      if (remBtn) {
        const id = remBtn.dataset.removeAcc;
        const acc = state.accounts.find((a) => a.id === id);
        askConfirm('Putuskan Koneksi Akun?', `Akun ${acc?.handle || ''} akan dilepas dari integrasi bot.`, () => {
          state.accounts = state.accounts.filter((a) => a.id !== id);
          if (!state.accounts.some((a) => a.primary) && state.accounts[0]) {
            state.accounts[0].primary = true;
            state.settings.handle = state.accounts[0].handle;
          }
          saveState();
          renderCurrentPage();
          showToast('Koneksi akun diputuskan', 'ri-link-unlink-m');
        });
      }
    });
  }

  /* ======================================================================
     Page 6: Logs (logs.html) + Log Payload Inspector Modal
     ====================================================================== */
  function logBadgeClass(type) {
    if (type === 'DM') return 'badge-blue';
    if (type === 'KOMENTAR') return 'badge-cyan';
    if (type === 'POST') return 'badge-green';
    return 'badge-amber';
  }

  function buildLogMarkup(entries) {
    if (entries.length === 0) {
      return '<p class="card-desc" style="padding:14px;">Belum ada catatan aktivitas yang cocok.</p>';
    }
    return entries
      .map(
        (entry) => `
        <div class="log-item" data-inspect-log="${escapeHtml(entry.id)}" style="cursor:pointer;" title="Klik untuk lihat detail payload JSON">
          <span class="log-time">${escapeHtml(entry.time)}</span>
          <span class="badge ${logBadgeClass(entry.type)}">${escapeHtml(entry.type)}</span>
          <span class="log-msg">${escapeHtml(entry.message)}</span>
          <span class="log-target">${escapeHtml(entry.target)}</span>
        </div>
      `
      )
      .join('');
  }

  function renderLogsPage() {
    const fullEl = document.getElementById('fullLogFeed');
    if (!fullEl) return;
    const filtered = state.logs.filter(
      (l) => activeLogFilter === 'all' || l.type === activeLogFilter
    );
    fullEl.innerHTML = buildLogMarkup(filtered);
  }

  function initLogsPage() {
    document.getElementById('logsFilterGroup')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-log-filter]');
      if (!btn) return;
      activeLogFilter = btn.dataset.logFilter;
      document.querySelectorAll('[data-log-filter]').forEach((el) => el.classList.toggle('active', el === btn));
      renderLogsPage();
    });

    document.getElementById('fullLogFeed')?.addEventListener('click', (e) => {
      const row = e.target.closest('[data-inspect-log]');
      if (!row) return;
      const entry = state.logs.find((l) => l.id === row.dataset.inspectLog);
      const code = document.getElementById('logPayloadCode');
      if (!entry || !code) return;
      code.textContent = JSON.stringify(entry.payload || entry, null, 2);
      openModal('logPayloadModal');
    });

    document.getElementById('testWebhookBtn')?.addEventListener('click', () => {
      const payload = {
        event: 'post.published',
        event_id: `evt_${Date.now()}`,
        headers: {
          'X-Chronovyr-Event': 'post.published',
          'X-Chronovyr-Signature': 'sha256=9c4e18b7a1f3d209...'
        },
        data: {
          account: state.settings.handle,
          media_type: 'Reels',
          status: 'published',
          delivery_ms: 74
        }
      };
      addLog('SYSTEM', 'Test webhook terkirim (200 OK • 74ms)', state.settings.webhook, payload);
      saveState();
      renderCurrentPage();
      const code = document.getElementById('logPayloadCode');
      if (code) code.textContent = JSON.stringify(payload, null, 2);
      openModal('logPayloadModal');
      showToast('Test webhook berhasil dikirim (200 OK)');
    });

    document.getElementById('exportLogsBtn')?.addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state.logs, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `chronovyr-igbot-logs-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('File JSON log diunduh');
    });

    document.getElementById('clearLogsBtn')?.addEventListener('click', () => {
      askConfirm('Bersihkan Semua Log?', 'Riwayat log aktivitas yang tersimpan di browser akan dikosongkan.', () => {
        state.logs = [];
        saveState();
        renderCurrentPage();
        showToast('Riwayat log dibersihkan', 'ri-eraser-line');
      });
    });
  }

  /* ======================================================================
     Page 7: Settings (settings.html)
     ====================================================================== */
  function renderSettingsPage() {
    const s = state.settings;
    const setVal = (id, v) => {
      const el = document.getElementById(id);
      if (el) el.value = v;
    };
    setVal('settingHandle', s.handle);
    setVal('settingAppId', s.appId);
    setVal('settingWebhook', s.webhook);
    setVal('settingMinDelay', s.minDelay);
    setVal('settingMaxHourly', s.maxHourly);
    setVal('settingBlacklist', s.blacklist || '');
    setVal('verifyTokenField', s.verifyToken);
    setVal('webhookSecretField', s.webhookSecret);

    const apiUsageLabel = document.getElementById('apiUsageLabel');
    const apiUsageBar = document.getElementById('apiUsageBar');
    const dmQuotaLabel = document.getElementById('dmQuotaLabel');
    const dmQuotaBar = document.getElementById('dmQuotaBar');

    if (apiUsageLabel && apiUsageBar) {
      const pct = Math.min(100, Math.round((state.stats.apiHourlyUsed / 200) * 100));
      apiUsageLabel.textContent = `${state.stats.apiHourlyUsed} / 200`;
      apiUsageBar.style.width = `${pct}%`;
    }
    if (dmQuotaLabel && dmQuotaBar) {
      const pctDm = Math.min(100, Math.round((state.stats.dmDailyUsed / 500) * 100));
      dmQuotaLabel.textContent = `${state.stats.dmDailyUsed} / 500`;
      dmQuotaBar.style.width = `${pctDm}%`;
    }
  }

  function initSettingsPage() {
    document.getElementById('settingsForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      state.settings = {
        ...state.settings,
        handle: document.getElementById('settingHandle').value.trim() || '@chronovyr.id',
        appId: document.getElementById('settingAppId').value.trim(),
        webhook: document.getElementById('settingWebhook').value.trim(),
        minDelay: Number(document.getElementById('settingMinDelay').value) || 25,
        maxHourly: Number(document.getElementById('settingMaxHourly').value) || 45,
        blacklist: document.getElementById('settingBlacklist')?.value.trim() || ''
      };
      addLog('SYSTEM', 'Konfigurasi Graph API & rate-limit diperbarui', state.settings.handle);
      saveState();
      renderCurrentPage();
      showToast('Pengaturan API & batas aman tersimpan');
    });

    document.getElementById('regenerateSecretBtn')?.addEventListener('click', () => {
      const randHex = () => Math.random().toString(16).slice(2, 12);
      state.settings.verifyToken = `chv_ig_verify_${randHex()}`;
      state.settings.webhookSecret = `whsec_chronovyr_${randHex()}${randHex()}`;
      saveState();
      renderSettingsPage();
      showToast('Verify token & signing secret diperbarui');
    });

    document.getElementById('copySecretBtn')?.addEventListener('click', () => {
      const val = document.getElementById('verifyTokenField')?.value || '';
      if (navigator.clipboard && val) {
        navigator.clipboard.writeText(val).catch(() => {});
      }
      showToast('Verify token disalin ke clipboard');
    });

    document.getElementById('resetDemoBtn')?.addEventListener('click', () => {
      askConfirm('Reset Semua Data Demo?', 'Seluruh perubahan rule, jadwal, inbox, dan pengaturan akan dikembalikan seperti semula.', () => {
        state = getDefaultState();
        saveState();
        renderCurrentPage();
        showToast('Data demo dikembalikan ke setelan awal', 'ri-refresh-line');
      });
    });
  }

  /* ======================================================================
     Page 8: Login (login.html)
     ====================================================================== */
  function initLoginPage() {
    const form = document.getElementById('loginForm');
    const passInput = document.getElementById('loginPass');
    const toggleBtn = document.getElementById('toggleLoginPass');
    const submitBtn = document.getElementById('loginSubmitBtn');

    toggleBtn?.addEventListener('click', () => {
      if (!passInput) return;
      const show = passInput.type === 'password';
      passInput.type = show ? 'text' : 'password';
      toggleBtn.setAttribute('aria-pressed', String(show));
      toggleBtn.setAttribute('aria-label', show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
      const icon = toggleBtn.querySelector('i');
      if (icon) icon.className = show ? 'ri-eye-off-line' : 'ri-eye-line';
    });

    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="ri-loader-4-line spin-icon" aria-hidden="true"></i><span>Memverifikasi sesi...</span>';
      }
      showToast('Berhasil masuk, mengarahkan ke dashboard...');
      setTimeout(() => {
        window.location.href = 'index.html';
      }, 650);
    });
  }

  /* ======================================================================
     Router / Dispatcher
     ====================================================================== */
  function renderCurrentPage() {
    const page = document.body.dataset.page || 'dashboard';
    if (page !== 'login') renderSharedChrome();

    if (page === 'dashboard') renderDashboardPage();
    else if (page === 'rules') renderRulesPage();
    else if (page === 'scheduler') renderSchedulerPage();
    else if (page === 'inbox') renderInboxPage();
    else if (page === 'accounts') renderAccountsPage();
    else if (page === 'logs') renderLogsPage();
    else if (page === 'settings') renderSettingsPage();
  }

  document.addEventListener('DOMContentLoaded', () => {
    const page = document.body.dataset.page || 'dashboard';
    initTheme();
    initModals();

    if (page === 'login') {
      initLoginPage();
      return;
    }

    initSidebarDrawer();
    initMasterSwitch();
    initMascotInteraction();
    initCommandPalette();

    if (page === 'dashboard') {
      initDashboardPage();
      initRuleHandlers();
      initScheduleHandlers();
    } else if (page === 'rules') {
      initRuleHandlers();
    } else if (page === 'scheduler') {
      initScheduleHandlers();
    } else if (page === 'inbox') {
      initInboxPage();
    } else if (page === 'accounts') {
      initAccountsPage();
    } else if (page === 'logs') {
      initLogsPage();
    } else if (page === 'settings') {
      initSettingsPage();
    }

    renderCurrentPage();
  });
})();
