'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/ToastProvider';

const THREAD_COLORS_KEY = 'CHRONOVYR_THREAD_COLORS_V1';

const MEJIKUHIBINIU_COLORS = [
  { id: 'merah', label: 'Merah', hex: '#ef4444' },
  { id: 'jingga', label: 'Jingga', hex: '#f97316' },
  { id: 'kuning', label: 'Kuning', hex: '#eab308' },
  { id: 'hijau', label: 'Hijau', hex: '#22c55e' },
  { id: 'biru', label: 'Biru', hex: '#3b82f6' },
  { id: 'nila', label: 'Nila', hex: '#6366f1' },
  { id: 'ungu', label: 'Ungu', hex: '#a855f7' }
];

const COLOR_MAP = Object.fromEntries(MEJIKUHIBINIU_COLORS.map((c) => [c.id, c]));

export default function InboxPage() {
  const { showToast } = useToast();
  const [conversations, setConversations] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [detail, setDetail] = useState(null);
  const [messages, setMessages] = useState([]);
  const [quickReplies, setQuickReplies] = useState([]);
  const [accounts, setAccounts] = useState([]);

  const [search, setSearch] = useState('');
  const [handoverFilter, setHandoverFilter] = useState('all');
  const [panelTab, setPanelTab] = useState('all');
  const [sortOrder, setSortOrder] = useState('desc');
  const [threadColors, setThreadColors] = useState({});
  const [colorFilter, setColorFilter] = useState('all');
  const [colorPickerTargetId, setColorPickerTargetId] = useState('');
  const [loadingList, setLoadingList] = useState(true);
  const [loadingThread, setLoadingThread] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const [msgType, setMsgType] = useState('TEXT');
  const [replyText, setReplyText] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [mediaMenuOpen, setMediaMenuOpen] = useState(false);
  const [mediaFileName, setMediaFileName] = useState('');
  const [mediaPreviewUrl, setMediaPreviewUrl] = useState('');
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [manualMediaType, setManualMediaType] = useState('IMAGE');
  const [manualMediaUrl, setManualMediaUrl] = useState('');

  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrTitle, setQrTitle] = useState('');
  const [qrMessage, setQrMessage] = useState('');
  const [slashDismissed, setSlashDismissed] = useState(false);
  const [slashIndex, setSlashIndex] = useState(0);

  const threadBoxRef = useRef(null);
  const replyInputRef = useRef(null);
  const mediaFileInputRef = useRef(null);
  const uploadPromiseRef = useRef(null);
  const prevMsgCountRef = useRef(0);
  const prevSelectedRef = useRef('');
  const pollBusyRef = useRef(false);
  const syncBusyRef = useRef(false);
  const pendingOptimisticRef = useRef([]);

  const isSlashMode = msgType === 'TEXT' && replyText.startsWith('/') && !slashDismissed;
  const slashQuery = isSlashMode ? replyText.slice(1).trim().toLowerCase() : '';
  const filteredQuickReplies = isSlashMode
    ? quickReplies.filter((qr) => {
        const cleanTitle = String(qr.title || '').replace(/^\/+/, '').toLowerCase();
        return (
          !slashQuery ||
          cleanTitle.includes(slashQuery) ||
          String(qr.message || '').toLowerCase().includes(slashQuery)
        );
      })
    : [];

  function applyQuickReply(qr) {
    setMsgType('TEXT');
    setReplyText(qr.message);
    setSlashDismissed(true);
    setSlashIndex(0);
    setTimeout(() => replyInputRef.current?.focus(), 0);
  }

  function handleReplyKeyDown(e) {
    if (!isSlashMode) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      setSlashDismissed(true);
      return;
    }
    if (filteredQuickReplies.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSlashIndex((prev) => (prev + 1) % filteredQuickReplies.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSlashIndex((prev) => (prev - 1 + filteredQuickReplies.length) % filteredQuickReplies.length);
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      const chosen = filteredQuickReplies[Math.min(slashIndex, filteredQuickReplies.length - 1)];
      if (chosen) applyQuickReply(chosen);
    }
  }

  const loadConversations = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setLoadingList(true);
      try {
        const res = await fetch(`/api/conversations?q=${encodeURIComponent(search)}`, {
          cache: 'no-store'
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          const list = data.conversations || [];
          setConversations(list);
          setSelectedId((prev) => {
            if (prev && list.some((c) => c.id === prev)) return prev;
            const urlId = new URLSearchParams(window.location.search).get('conversation');
            if (urlId && list.some((c) => c.id === urlId)) return urlId;
            return list[0]?.id || '';
          });
        }
      } catch (_) {
        if (!silent) showToast('Gagal memuat daftar percakapan.', 'ri-error-warning-line');
      } finally {
        if (!silent) setLoadingList(false);
      }
    },
    [search, showToast]
  );

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(THREAD_COLORS_KEY) || '{}');
      if (saved && typeof saved === 'object') setThreadColors(saved);
    } catch (_) {}
  }, []);

  function setConversationColor(convId, colorId) {
    setThreadColors((prev) => {
      const next = { ...prev };
      if (!colorId || next[convId] === colorId) {
        delete next[convId];
      } else {
        next[convId] = colorId;
      }
      try {
        localStorage.setItem(THREAD_COLORS_KEY, JSON.stringify(next));
      } catch (_) {}
      return next;
    });
    setColorPickerTargetId('');
  }

  const loadThread = useCallback(
    async (convId, { silent = false } = {}) => {
      if (!convId) {
        setDetail(null);
        setMessages([]);
        return;
      }
      if (!silent) setLoadingThread(true);
      try {
        const res = await fetch(`/api/conversations/${convId}`, { cache: 'no-store' });
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          const serverMsgs = data.messages || [];
          const pendingForConv = pendingOptimisticRef.current
            .filter((p) => p.conversationId === convId)
            .map((p) => p.msg)
            .filter((pm) => !serverMsgs.some((sm) => sm.id === pm.id));
          setDetail(data.conversation || null);
          setMessages([...serverMsgs, ...pendingForConv]);
        }
      } catch (_) {
        if (!silent) showToast('Gagal memuat detail percakapan.', 'ri-error-warning-line');
      } finally {
        if (!silent) setLoadingThread(false);
      }
    },
    [showToast]
  );

  const runZernioSync = useCallback(
    async ({ silent = false } = {}) => {
      if (syncBusyRef.current) return;
      syncBusyRef.current = true;
      if (!silent) setSyncing(true);
      try {
        const res = await fetch('/api/inbox/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ conversationId: selectedId || '' })
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          if (!silent && !data.skipped) {
            showToast(`Sinkronisasi selesai (${data.syncedConversations || 0} chat)`);
          }
          await loadConversations({ silent: true });
          if (selectedId) await loadThread(selectedId, { silent: true });
        } else if (!silent) {
          showToast(data.error || 'Gagal menyinkronkan Zernio.', 'ri-error-warning-line');
        }
      } catch (_) {
        if (!silent) showToast('Gagal menyinkronkan inbox Zernio.', 'ri-error-warning-line');
      } finally {
        syncBusyRef.current = false;
        if (!silent) setSyncing(false);
      }
    },
    [loadConversations, loadThread, selectedId, showToast]
  );

  const loadQuickRepliesAndAccounts = useCallback(async () => {
    try {
      const [qrRes, accRes] = await Promise.all([
        fetch('/api/quick-replies', { cache: 'no-store' }),
        fetch('/api/instagram/accounts', { cache: 'no-store' })
      ]);
      const qrData = await qrRes.json().catch(() => ({}));
      const accData = await accRes.json().catch(() => ({}));
      if (qrRes.ok) setQuickReplies(qrData.quickReplies || []);
      if (accRes.ok) setAccounts(accData.accounts || []);
    } catch (_) {}
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    loadQuickRepliesAndAccounts();
  }, [loadQuickRepliesAndAccounts]);

  useEffect(() => {
    if (selectedId) loadThread(selectedId);
  }, [selectedId, loadThread]);

  // Initial Zernio inbox sync when a Zernio account is connected
  useEffect(() => {
    const hasZernio = accounts.some((a) => a.provider === 'ZERNIO' && a.connectionStatus === 'CONNECTED');
    if (hasZernio) {
      runZernioSync({ silent: true });
    }
  }, [accounts, runZernioSync]);

  // Realtime polling (2.5s DB updates + 12.5s Zernio inbox sync while tab is visible)
  useEffect(() => {
    let tick = 0;
    const interval = setInterval(async () => {
      if (document.visibilityState !== 'visible' || pollBusyRef.current) return;
      pollBusyRef.current = true;
      tick += 1;
      try {
        await loadConversations({ silent: true });
        if (selectedId) {
          await loadThread(selectedId, { silent: true });
        }
        if (tick % 5 === 0) {
          const hasZernio = accounts.some((a) => a.provider === 'ZERNIO' && a.connectionStatus === 'CONNECTED');
          if (hasZernio) await runZernioSync({ silent: true });
        }
      } finally {
        pollBusyRef.current = false;
      }
    }, 2500);

    return () => clearInterval(interval);
  }, [accounts, loadConversations, loadThread, runZernioSync, selectedId]);

  // Scroll to bottom once a thread finishes loading, or when new messages arrive near bottom
  useEffect(() => {
    const el = threadBoxRef.current;
    if (!el || loadingThread || !selectedId || detail?.id !== selectedId) return;

    const switchedThread = prevSelectedRef.current !== selectedId;
    const newArrived = messages.length > prevMsgCountRef.current;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 160;

    if (switchedThread || (newArrived && nearBottom)) {
      el.scrollTop = el.scrollHeight;
      requestAnimationFrame(() => {
        if (threadBoxRef.current) {
          threadBoxRef.current.scrollTop = threadBoxRef.current.scrollHeight;
        }
      });
    }
    prevSelectedRef.current = selectedId;
    prevMsgCountRef.current = messages.length;
  }, [messages, selectedId, loadingThread, detail?.id]);

  async function handleToggleHandover() {
    if (!detail) return;
    const nextStatus = detail.handoverStatus === 'HUMAN' ? 'BOT' : 'HUMAN';
    try {
      const res = await fetch(`/api/conversations/${detail.id}/handover`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ handoverStatus: nextStatus })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        showToast(data.error || 'Gagal mengubah mode handover.', 'ri-error-warning-line');
        return;
      }
      showToast(
        nextStatus === 'HUMAN'
          ? 'Percakapan diambil alih manual (bot dijeda untuk thread ini)'
          : 'Percakapan dikembalikan ke bot otomatis'
      );
      await loadThread(detail.id, { silent: true });
      await loadConversations({ silent: true });
    } catch (_) {
      showToast('Gagal mengubah mode handover.', 'ri-error-warning-line');
    }
  }

  function clearMediaAttachment() {
    if (mediaPreviewUrl && mediaPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(mediaPreviewUrl);
    }
    uploadPromiseRef.current = null;
    setMsgType('TEXT');
    setMediaUrl('');
    setMediaFileName('');
    setMediaPreviewUrl('');
    setManualMediaUrl('');
    setUploadingMedia(false);
    if (mediaFileInputRef.current) mediaFileInputRef.current.value = '';
  }

  async function uploadMediaFile(file) {
    // Try direct browser PUT to presigned R2 URL first (saves server RAM/bandwidth)
    const presignRes = await fetch('/api/inbox/media', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        filename: file.name,
        contentType: file.type,
        size: file.size
      })
    });
    const presignData = await presignRes.json().catch(() => ({}));
    if (!presignRes.ok) {
      throw new Error(presignData.error || 'Gagal menyiapkan upload media.');
    }

    if (presignData.uploadUrl && presignData.publicUrl) {
      try {
        const putRes = await fetch(presignData.uploadUrl, {
          method: 'PUT',
          headers: { 'Content-Type': presignData.contentType || file.type },
          body: file
        });
        if (putRes.ok) {
          return { publicUrl: presignData.publicUrl, mediaType: presignData.mediaType };
        }
      } catch (_) {
        // Fallback to server-side proxy upload if browser CORS blocks direct R2 PUT
      }
    }

    const fd = new FormData();
    fd.append('file', file);
    const proxyRes = await fetch('/api/inbox/media', {
      method: 'POST',
      body: fd
    });
    const proxyData = await proxyRes.json().catch(() => ({}));
    if (!proxyRes.ok || !proxyData.publicUrl) {
      throw new Error(proxyData.error || 'Gagal mengunggah media.');
    }
    return { publicUrl: proxyData.publicUrl, mediaType: proxyData.mediaType };
  }

  async function handlePickMediaFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    const isVideo = String(file.type || '').toLowerCase().startsWith('video/');
    const isImage = String(file.type || '').toLowerCase().startsWith('image/');
    if (!isImage && !isVideo) {
      showToast('Pilih file foto (JPG/PNG/WebP/GIF) atau video (MP4/MOV/WebM).', 'ri-error-warning-line');
      return;
    }

    const maxBytes = isVideo ? 25 * 1024 * 1024 : 8 * 1024 * 1024;
    if (file.size > maxBytes) {
      showToast(
        isVideo ? 'Ukuran video maksimal 25 MB.' : 'Ukuran foto maksimal 8 MB.',
        'ri-error-warning-line'
      );
      return;
    }

    if (mediaPreviewUrl && mediaPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(mediaPreviewUrl);
    }

    const localBlobUrl = URL.createObjectURL(file);
    setMsgType(isVideo ? 'VIDEO' : 'IMAGE');
    setMediaFileName(file.name);
    setMediaPreviewUrl(localBlobUrl);
    setMediaUrl('');
    setMediaMenuOpen(false);
    setUploadingMedia(true);

    const task = uploadMediaFile(file)
      .then((res) => {
        setMediaUrl(res.publicUrl);
        setMsgType(res.mediaType || (isVideo ? 'VIDEO' : 'IMAGE'));
        return res;
      })
      .catch((err) => {
        showToast(err?.message || 'Gagal mengunggah media.', 'ri-error-warning-line');
        clearMediaAttachment();
        return null;
      })
      .finally(() => {
        setUploadingMedia(false);
      });

    uploadPromiseRef.current = task;
  }

  function handleAttachManualUrl() {
    const url = manualMediaUrl.trim();
    if (!url) return;
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'https:') {
        showToast('URL media harus menggunakan HTTPS.', 'ri-error-warning-line');
        return;
      }
    } catch (_) {
      showToast('Format URL media tidak valid.', 'ri-error-warning-line');
      return;
    }
    if (mediaPreviewUrl && mediaPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(mediaPreviewUrl);
    }
    setMsgType(manualMediaType);
    setMediaUrl(url);
    setMediaPreviewUrl(url);
    setMediaFileName(url.split('/').pop()?.split('?')[0] || (manualMediaType === 'VIDEO' ? 'Video' : 'Foto'));
    setManualMediaUrl('');
    setMediaMenuOpen(false);
  }

  async function handleSendReply(e) {
    e.preventDefault();
    const target = detail;
    if (!target) return;

    let curType = msgType;
    const cleanText = replyText.trim();
    let cleanMedia = curType === 'TEXT' ? '' : mediaUrl.trim();
    const previewRef = mediaPreviewUrl || cleanMedia;
    const pendingUpload = curType !== 'TEXT' && !cleanMedia ? uploadPromiseRef.current : null;

    if (curType === 'TEXT' && !cleanText) return;
    if (curType !== 'TEXT' && !cleanMedia && !pendingUpload) return;

    const tempId = `optimistic-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const nowIso = new Date().toISOString();
    const optimisticMsg = {
      id: tempId,
      direction: 'OUTGOING',
      messageType: curType,
      messageText: cleanText || null,
      mediaReference: previewRef || cleanMedia || null,
      deliveryStatus: 'SENT',
      createdAt: nowIso
    };

    pendingOptimisticRef.current = [
      ...pendingOptimisticRef.current,
      { tempId, conversationId: target.id, msg: optimisticMsg }
    ];

    setReplyText('');
    setSlashDismissed(true);
    setMediaMenuOpen(false);
    uploadPromiseRef.current = null;
    setMsgType('TEXT');
    setMediaUrl('');
    setMediaFileName('');
    setMediaPreviewUrl('');
    setManualMediaUrl('');
    setUploadingMedia(false);
    if (mediaFileInputRef.current) mediaFileInputRef.current.value = '';

    setMessages((prev) => [...prev, optimisticMsg]);
    setConversations((prev) =>
      prev.map((c) =>
        c.id === target.id
          ? {
              ...c,
              lastMessagePreview: cleanText || (curType === 'VIDEO' ? '[Video]' : '[Foto]'),
              lastMessageAt: nowIso
            }
          : c
      )
    );
    requestAnimationFrame(() => {
      if (threadBoxRef.current) {
        threadBoxRef.current.scrollTop = threadBoxRef.current.scrollHeight;
      }
      replyInputRef.current?.focus();
    });

    try {
      if (!cleanMedia && pendingUpload) {
        const uploaded = await pendingUpload;
        if (!uploaded?.publicUrl) {
          pendingOptimisticRef.current = pendingOptimisticRef.current.filter((p) => p.tempId !== tempId);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === tempId ? { ...m, deliveryStatus: 'FAILED', errorMessage: 'Upload media gagal.' } : m
            )
          );
          return;
        }
        cleanMedia = uploaded.publicUrl;
        curType = uploaded.mediaType || curType;
      }

      const res = await fetch(`/api/conversations/${target.id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messageType: curType,
          messageText: cleanText,
          mediaUrl: cleanMedia
        })
      });
      const data = await res.json().catch(() => ({}));
      pendingOptimisticRef.current = pendingOptimisticRef.current.filter((p) => p.tempId !== tempId);

      if (!res.ok) {
        const errMsg = data.error || 'Gagal mengirim pesan ke Instagram.';
        showToast(errMsg, 'ri-error-warning-line');
        setMessages((prev) =>
          prev.map((m) => (m.id === tempId ? { ...m, deliveryStatus: 'FAILED', errorMessage: errMsg } : m))
        );
        return;
      }

      if (previewRef && previewRef.startsWith('blob:')) {
        URL.revokeObjectURL(previewRef);
      }

      if (data.message) {
        setMessages((prev) => {
          const alreadyHasReal = prev.some((m) => m.id === data.message.id);
          if (alreadyHasReal) return prev.filter((m) => m.id !== tempId);
          return prev.map((m) => (m.id === tempId ? data.message : m));
        });
      }
      loadConversations({ silent: true });
    } catch (_) {
      pendingOptimisticRef.current = pendingOptimisticRef.current.filter((p) => p.tempId !== tempId);
      const errMsg = 'Gagal mengirim pesan.';
      showToast(errMsg, 'ri-error-warning-line');
      setMessages((prev) =>
        prev.map((m) => (m.id === tempId ? { ...m, deliveryStatus: 'FAILED', errorMessage: errMsg } : m))
      );
    }
  }

  async function handleCreateQuickReply(e) {
    e.preventDefault();
    const accountId = detail?.instagramAccountId || accounts[0]?.id;
    if (!accountId) {
      showToast('Hubungkan akun Instagram terlebih dahulu.', 'ri-alert-line');
      return;
    }
    const cleanTitle = qrTitle.trim().replace(/^\/+/, '').replace(/\s+/g, '-');
    if (cleanTitle.length < 2) {
      showToast('Shortcut minimal 2 karakter (contoh: sapa).', 'ri-error-warning-line');
      return;
    }
    try {
      const res = await fetch('/api/quick-replies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instagramAccountId: accountId,
          title: cleanTitle,
          message: qrMessage.trim()
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(data.error || 'Gagal menyimpan quick reply.', 'ri-error-warning-line');
        return;
      }
      setQrTitle('');
      setQrMessage('');
      showToast(`Template /${cleanTitle} disimpan`);
      await loadQuickRepliesAndAccounts();
    } catch (_) {
      showToast('Gagal menyimpan quick reply.', 'ri-error-warning-line');
    }
  }

  async function handleDeleteQuickReply(id) {
    try {
      const res = await fetch(`/api/quick-replies/${id}`, { method: 'DELETE' });
      if (res.ok) {
        showToast('Quick reply dihapus');
        await loadQuickRepliesAndAccounts();
      }
    } catch (_) {}
  }

  const unreadTotal = conversations.filter((c) => c.unreadCount > 0).length;
  const activeColorFilterInfo = colorFilter !== 'all' ? COLOR_MAP[colorFilter] : null;
  const activeDetailColor = detail ? COLOR_MAP[threadColors[detail.id]] : null;

  const displayedConversations = [...conversations]
    .filter((c) => {
      if (handoverFilter === 'unreplied' && c.lastMessageDirection !== 'INCOMING') return false;
      if (handoverFilter === 'HUMAN' && c.handoverStatus !== 'HUMAN') return false;
      if (panelTab === 'unread' && !(c.unreadCount > 0)) return false;
      if (panelTab === 'color') {
        const tag = threadColors[c.id];
        if (!tag) return false;
        if (colorFilter !== 'all' && tag !== colorFilter) return false;
      }
      return true;
    })
    .sort((a, b) => {
      const aTime = new Date(a.lastMessageAt || a.createdAt || 0).getTime();
      const bTime = new Date(b.lastMessageAt || b.createdAt || 0).getTime();
      return sortOrder === 'asc' ? aTime - bTime : bTime - aTime;
    });

  return (
    <>
      <div className="toolbar-row" style={{ marginBottom: '14px' }}>
        <div className="filter-pills">
          {[
            { id: 'all', label: 'Semua' },
            { id: 'unreplied', label: 'Belum Dibalas' },
            { id: 'HUMAN', label: 'Handover Manual' }
          ].map((pill) => (
            <button
              key={pill.id}
              className={`pill-btn ${handoverFilter === pill.id ? 'active' : ''}`.trim()}
              type="button"
              onClick={() => setHandoverFilter(pill.id)}
            >
              {pill.label}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <span className="badge badge-green" title="Chat diperbarui otomatis setiap 2,5 detik">
            Live &bull; Realtime
          </span>
          <button
            className="btn btn-secondary btn-sm"
            type="button"
            disabled={syncing}
            onClick={() => runZernioSync({ silent: false })}
          >
            <i className={syncing ? 'ri-loader-4-line spin-icon' : 'ri-refresh-line'} aria-hidden="true" />
            <span>{syncing ? 'Menyinkronkan...' : 'Sinkronkan Zernio'}</span>
          </button>
        </div>
      </div>

      <div className="inbox-layout">
        <section className="card thread-list-card">
          <div className="inbox-panel-tabs" role="tablist" aria-label="Filter daftar pesan">
            <button
              type="button"
              role="tab"
              aria-selected={panelTab === 'all'}
              className={`inbox-panel-tab ${panelTab === 'all' ? 'active' : ''}`.trim()}
              onClick={() => setPanelTab('all')}
            >
              <span>Semua</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={panelTab === 'unread'}
              className={`inbox-panel-tab ${panelTab === 'unread' ? 'active' : ''}`.trim()}
              title="Belum dibaca"
              onClick={() => setPanelTab('unread')}
            >
              <i className="ri-chat-unread-line" aria-hidden="true" />
              <span>Belum Dibaca</span>
              {unreadTotal > 0 && <span className="inbox-tab-dot">{unreadTotal}</span>}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={panelTab === 'color'}
              className={`inbox-panel-tab ${panelTab === 'color' ? 'active' : ''}`.trim()}
              title="Filter penanda warna Mejikuhibiniu"
              onClick={() => setPanelTab('color')}
            >
              {activeColorFilterInfo ? (
                <span className="thread-color-dot" style={{ background: activeColorFilterInfo.hex }} />
              ) : (
                <i className="ri-palette-line" aria-hidden="true" />
              )}
              <span>Warna</span>
            </button>
          </div>

          {panelTab === 'color' && (
            <div className="color-filter-strip" aria-label="Filter warna mejikuhibiniu">
              <button
                type="button"
                className={`color-filter-all ${colorFilter === 'all' ? 'active' : ''}`.trim()}
                onClick={() => setColorFilter('all')}
              >
                Semua
              </button>
              {MEJIKUHIBINIU_COLORS.map((col) => (
                <button
                  key={col.id}
                  type="button"
                  title={col.label}
                  aria-label={`Filter warna ${col.label}`}
                  className={`color-swatch-btn ${colorFilter === col.id ? 'active' : ''}`.trim()}
                  style={{ background: col.hex }}
                  onClick={() => setColorFilter((prev) => (prev === col.id ? 'all' : col.id))}
                />
              ))}
            </div>
          )}

          <div className="thread-sort-row">
            <button
              type="button"
              className="thread-sort-btn"
              onClick={() => setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'))}
              title={
                sortOrder === 'desc'
                  ? 'Saat ini: Teratas (terbaru di atas). Klik untuk urut dari bawah (terlama di atas).'
                  : 'Saat ini: Dari bawah (terlama di atas). Klik untuk urut terbaru di atas.'
              }
            >
              <span>Urutan</span>
              <span className="thread-sort-arrows" aria-hidden="true">
                <span className={sortOrder === 'asc' ? 'active' : ''}>&uarr;</span>
                <span className={sortOrder === 'desc' ? 'active' : ''}>&darr;</span>
              </span>
              <span className="thread-sort-label">{sortOrder === 'desc' ? 'Teratas' : 'Dari Bawah'}</span>
            </button>
            <span className="card-desc" style={{ fontSize: '0.72rem' }}>
              {displayedConversations.length} chat
            </span>
          </div>

          <input
            id="inboxSearchInput"
            className="form-input"
            type="search"
            placeholder="Cari pengirim / pesan..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div id="threadList" className="thread-list">
            {loadingList ? (
              <p className="card-desc" style={{ padding: '18px 8px', textAlign: 'center' }}>
                Memuat percakapan...
              </p>
            ) : displayedConversations.length === 0 ? (
              <p className="card-desc" style={{ padding: '18px 8px', textAlign: 'center' }}>
                {conversations.length === 0
                  ? 'Belum ada percakapan DM masuk dari Webhook.'
                  : 'Tidak ada percakapan yang cocok dengan filter ini.'}
              </p>
            ) : (
              displayedConversations.map((c) => {
                const tagColor = COLOR_MAP[threadColors[c.id]];
                const isCardPickerOpen = colorPickerTargetId === `card:${c.id}`;
                return (
                  <div
                    key={c.id}
                    className={`thread-item ${c.id === selectedId ? 'active' : ''}`.trim()}
                    style={
                      tagColor
                        ? {
                            borderLeft: `3px solid ${tagColor.hex}`,
                            background: c.id === selectedId ? undefined : `${tagColor.hex}12`
                          }
                        : undefined
                    }
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedId(c.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedId(c.id);
                      }
                    }}
                  >
                    <div className="thread-top">
                      <span className="thread-user-wrap">
                        {tagColor && (
                          <span
                            className="thread-color-dot"
                            style={{ background: tagColor.hex }}
                            title={`Ditandai: ${tagColor.label}`}
                          />
                        )}
                        <span className="thread-user">{c.participantUsername || c.participantId}</span>
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexShrink: 0 }}>
                        {c.unreadCount > 0 && <span className="badge badge-blue">{c.unreadCount}</span>}
                        <span className="thread-time">
                          {c.lastMessageAt ? new Date(c.lastMessageAt).toLocaleTimeString('id-ID') : ''}
                        </span>
                        <button
                          type="button"
                          className="thread-color-trigger"
                          title="Tandai warna (Mejikuhibiniu)"
                          aria-label={`Tandai warna ${c.participantUsername || c.participantId}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setColorPickerTargetId((prev) => (prev === `card:${c.id}` ? '' : `card:${c.id}`));
                          }}
                        >
                          <i
                            className={tagColor ? 'ri-bookmark-fill' : 'ri-bookmark-line'}
                            style={tagColor ? { color: tagColor.hex } : undefined}
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    </div>
                    <div className="thread-snippet">{c.lastMessagePreview || '(Lampiran)'}</div>
                    {isCardPickerOpen && (
                      <div className="thread-inline-palette" onClick={(e) => e.stopPropagation()}>
                        {MEJIKUHIBINIU_COLORS.map((col) => (
                          <button
                            key={col.id}
                            type="button"
                            title={col.label}
                            className={`color-swatch-btn ${threadColors[c.id] === col.id ? 'active' : ''}`.trim()}
                            style={{ background: col.hex }}
                            onClick={() => setConversationColor(c.id, col.id)}
                          />
                        ))}
                        {tagColor && (
                          <button
                            type="button"
                            className="color-clear-btn"
                            title="Hapus tanda warna"
                            onClick={() => setConversationColor(c.id, '')}
                          >
                            &times;
                          </button>
                        )}
                      </div>
                    )}
                    {c.handoverStatus === 'HUMAN' && (
                      <div style={{ display: 'flex', gap: '6px', marginTop: '2px' }}>
                        <span className="badge badge-amber">Manual Admin</span>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>

        <section className="card thread-chat-card">
          <div className="thread-chat-header">
            <div>
              <h2 id="activeLeadUsername" className="card-title">
                {detail ? detail.participantUsername || detail.participantId : 'Pilih Percakapan'}
              </h2>
              <span id="activeLeadStatusLine" className="card-desc">
                {detail
                  ? `@${detail.accountUsername} • ${detail.handoverStatus === 'BOT' ? 'Bot Otomatis' : 'Diambil Alih Admin'} • ${
                      detail.windowActive ? 'Jendela 24j Aktif' : 'Di Luar Jendela 24j'
                    }`
                  : 'Riwayat sementara akan muncul saat pesan masuk melalui Webhook.'}
              </span>
            </div>
            <div className="action-row" style={{ position: 'relative' }}>
              {detail && (
                <button
                  className="btn-ghost"
                  type="button"
                  title="Tandai warna (Mejikuhibiniu)"
                  onClick={() =>
                    setColorPickerTargetId((prev) => (prev === 'header' ? '' : 'header'))
                  }
                >
                  {activeDetailColor ? (
                    <span className="thread-color-dot" style={{ background: activeDetailColor.hex }} />
                  ) : (
                    <i className="ri-palette-line" aria-hidden="true" />
                  )}
                  <span>{activeDetailColor ? activeDetailColor.label : 'Warna'}</span>
                </button>
              )}
              {detail && colorPickerTargetId === 'header' && (
                <div className="header-color-popover" role="dialog" aria-label="Pilih warna Mejikuhibiniu">
                  {MEJIKUHIBINIU_COLORS.map((col) => (
                    <button
                      key={col.id}
                      type="button"
                      title={col.label}
                      className={`color-swatch-btn ${threadColors[detail.id] === col.id ? 'active' : ''}`.trim()}
                      style={{ background: col.hex }}
                      onClick={() => setConversationColor(detail.id, col.id)}
                    />
                  ))}
                  {activeDetailColor && (
                    <button
                      type="button"
                      className="color-clear-btn"
                      title="Hapus tanda warna"
                      onClick={() => setConversationColor(detail.id, '')}
                    >
                      &times;
                    </button>
                  )}
                </div>
              )}
              <button
                className="btn-ghost"
                type="button"
                title="Buat & kelola template balasan cepat (/)"
                onClick={() => setQrModalOpen(true)}
              >
                <i className="ri-chat-quote-line" aria-hidden="true" />
                <span>Template Reply</span>
              </button>
              {detail && (
                <button className="btn-ghost" type="button" onClick={handleToggleHandover}>
                  <i className="ri-user-settings-line" aria-hidden="true" />
                  <span>{detail.handoverStatus === 'HUMAN' ? 'Kembalikan ke Bot' : 'Ambil Alih Manual'}</span>
                </button>
              )}
            </div>
          </div>

          <div id="threadMessages" ref={threadBoxRef} className="thread-messages">
            {loadingThread ? (
              <p className="card-desc" style={{ margin: 'auto', textAlign: 'center' }}>
                Memuat pesan...
              </p>
            ) : !detail ? (
              <p className="card-desc" style={{ margin: 'auto', textAlign: 'center' }}>
                Pilih salah satu percakapan di panel kiri untuk melihat riwayat pesan sementara.
              </p>
            ) : messages.length === 0 ? (
              <p className="card-desc" style={{ margin: 'auto', textAlign: 'center' }}>
                Belum ada pesan tersimpan (atau pesan telah melewati masa retensi).
              </p>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`chat-bubble ${m.direction === 'INCOMING' ? 'incoming' : 'outgoing'}`.trim()}
                >
                  <span className="chat-meta">
                    {m.direction === 'INCOMING' ? detail.participantUsername || detail.participantId : 'Bot / Admin'} &bull;{' '}
                    {new Date(m.createdAt).toLocaleString('id-ID')} &bull; {m.deliveryStatus}
                  </span>
                  {m.messageText && <div>{m.messageText}</div>}
                  {m.mediaReference && (
                    <div className="chat-media-wrap">
                      {m.messageType === 'IMAGE' ? (
                        <a href={m.mediaReference} target="_blank" rel="noopener noreferrer">
                          <img src={m.mediaReference} alt="Lampiran foto" className="chat-media-img" loading="lazy" />
                        </a>
                      ) : m.messageType === 'VIDEO' ? (
                        <video src={m.mediaReference} controls preload="metadata" className="chat-media-video" />
                      ) : (
                        <a
                          href={m.mediaReference}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: 'var(--text-accent)', textDecoration: 'underline', fontSize: '0.78rem' }}
                        >
                          Referensi {m.messageType} (tautan eksternal sementara)
                        </a>
                      )}
                    </div>
                  )}
                  {m.errorMessage && (
                    <div style={{ marginTop: '4px', fontSize: '0.72rem', color: 'var(--brand-rose)' }}>
                      Error: {m.errorMessage}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <form id="inboxReplyForm" className="thread-reply-bar" onSubmit={handleSendReply} style={{ flexWrap: 'wrap' }}>
            {isSlashMode && (
              <div className="slash-reply-menu" role="listbox" aria-label="Pilih Quick Reply">
                <div className="slash-reply-head">
                  <span>Quick Reply (↑↓ pilih, Enter pakai, Esc tutup)</span>
                  <button
                    type="button"
                    className="login-inline-link"
                    onClick={() => {
                      setSlashDismissed(true);
                      if (slashQuery && !qrTitle) setQrTitle(slashQuery);
                      setQrModalOpen(true);
                    }}
                  >
                    + Tambah Baru
                  </button>
                </div>
                {filteredQuickReplies.length === 0 ? (
                  <div className="slash-reply-empty">
                    Belum ada Quick Reply cocok untuk <code>/{slashQuery}</code>. Klik <strong>+ Tambah Baru</strong> untuk
                    membuatnya.
                  </div>
                ) : (
                  <div className="slash-reply-list">
                    {filteredQuickReplies.map((qr, idx) => {
                      const cleanCmd = String(qr.title || '').replace(/^\/+/, '');
                      return (
                        <button
                          key={qr.id}
                          type="button"
                          role="option"
                          aria-selected={idx === slashIndex}
                          className={`slash-reply-item ${idx === slashIndex ? 'active' : ''}`.trim()}
                          onMouseEnter={() => setSlashIndex(idx)}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            applyQuickReply(qr);
                          }}
                        >
                          <span className="slash-reply-cmd">/{cleanCmd}</span>
                          <span className="slash-reply-msg">{qr.message}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {mediaMenuOpen && (
              <div className="media-picker-menu" role="dialog" aria-label="Lampirkan Foto atau Video">
                <div className="slash-reply-head">
                  <span>Kirim Media (Foto maks 8MB • Video maks 25MB)</span>
                  <button
                    type="button"
                    className="login-inline-link"
                    onClick={() => setMediaMenuOpen(false)}
                  >
                    Tutup
                  </button>
                </div>
                <div className="media-picker-body">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => mediaFileInputRef.current?.click()}
                  >
                    <i className="ri-upload-2-line" aria-hidden="true" />
                    <span>Pilih Foto / Video dari Perangkat</span>
                  </button>
                  <div className="media-url-row">
                    <select
                      className="form-select"
                      style={{ width: '96px' }}
                      value={manualMediaType}
                      onChange={(e) => setManualMediaType(e.target.value)}
                      aria-label="Jenis media URL"
                    >
                      <option value="IMAGE">Foto</option>
                      <option value="VIDEO">Video</option>
                    </select>
                    <input
                      className="form-input"
                      type="url"
                      placeholder="Atau tempel URL HTTPS foto/video..."
                      value={manualMediaUrl}
                      onChange={(e) => setManualMediaUrl(e.target.value)}
                    />
                    <button type="button" className="btn btn-secondary btn-sm" onClick={handleAttachManualUrl}>
                      Pakai
                    </button>
                  </div>
                </div>
              </div>
            )}

            {msgType !== 'TEXT' && (
              <div className="media-attachment-bar">
                <div className="media-attachment-info">
                  {msgType === 'IMAGE' && mediaPreviewUrl ? (
                    <img src={mediaPreviewUrl} alt="Preview foto" className="media-attachment-thumb" />
                  ) : (
                    <div className="media-attachment-thumb media-attachment-video-icon">
                      <i className="ri-video-line" aria-hidden="true" />
                    </div>
                  )}
                  <div className="media-attachment-meta">
                    <span className="media-attachment-name">
                      {mediaFileName || (msgType === 'VIDEO' ? 'Video terlampir' : 'Foto terlampir')}
                    </span>
                    <span className="card-desc" style={{ fontSize: '0.72rem' }}>
                      {uploadingMedia
                        ? 'Mengunggah media ke Zernio...'
                        : msgType === 'VIDEO'
                        ? 'Siap dikirim sebagai Video DM'
                        : 'Siap dikirim sebagai Foto DM'}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={clearMediaAttachment}
                  aria-label="Hapus lampiran media"
                >
                  <i className="ri-close-line" aria-hidden="true" />
                </button>
              </div>
            )}

            <input
              ref={mediaFileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/quicktime,video/webm"
              hidden
              onChange={handlePickMediaFile}
            />

            <button
              type="button"
              className={`btn btn-secondary inbox-media-btn ${msgType !== 'TEXT' ? 'active' : ''}`.trim()}
              disabled={!detail}
              onClick={() => setMediaMenuOpen((prev) => !prev)}
              title="Lampirkan foto atau video"
            >
              <i className="ri-image-add-line" aria-hidden="true" />
              <span>Media</span>
            </button>

            <input
              ref={replyInputRef}
              id="inboxReplyInput"
              className="form-input"
              style={{ flex: 1, minWidth: '180px' }}
              type="text"
              placeholder={
                msgType !== 'TEXT'
                  ? 'Tambahkan caption opsional atau langsung klik Kirim...'
                  : 'Ketik balasan atau / untuk Quick Reply...'
              }
              autoComplete="off"
              value={replyText}
              onChange={(e) => {
                setReplyText(e.target.value);
                setSlashDismissed(false);
                setSlashIndex(0);
              }}
              onKeyDown={handleReplyKeyDown}
              disabled={!detail}
              required={msgType === 'TEXT'}
            />

            <button className="btn btn-primary" type="submit" disabled={!detail}>
              <i className="ri-send-plane-fill" aria-hidden="true" />
              <span>Kirim</span>
            </button>
          </form>
        </section>
      </div>

      <Modal
        isOpen={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        title="Template Quick Reply (/)"
        titleId="templateModalTitle"
      >
        <form className="form-grid" onSubmit={handleCreateQuickReply}>
          <div className="form-group full">
            <label className="form-label" htmlFor="qrTitleInput">
              Shortcut Template (panggil dengan <code>/shortcut</code> di kolom chat)
            </label>
            <input
              id="qrTitleInput"
              className="form-input"
              type="text"
              placeholder="Contoh: sapa, harga, ongkir"
              value={qrTitle}
              onChange={(e) => setQrTitle(e.target.value)}
              required
            />
          </div>
          <div className="form-group full">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label className="form-label" htmlFor="qrMessageInput">
                Isi Pesan Template
              </label>
              <span className="card-desc" style={{ fontSize: '0.72rem' }}>
                {qrMessage.length}/1000
              </span>
            </div>
            <textarea
              id="qrMessageInput"
              className="form-textarea"
              placeholder="Tulis template balasan di sini agar tidak perlu ketik ulang panjang-panjang..."
              maxLength={1000}
              value={qrMessage}
              onChange={(e) => setQrMessage(e.target.value)}
              required
            />
          </div>
          <div className="form-group full modal-footer">
            <button className="btn btn-secondary" type="button" onClick={() => setQrModalOpen(false)}>
              Tutup
            </button>
            <button className="btn btn-primary" type="submit">
              Simpan Template
            </button>
          </div>
        </form>

        <div className="qr-saved-section">
          <div className="qr-saved-title">Template Tersimpan ({quickReplies.length})</div>
          <div className="qr-template-list">
            {quickReplies.length === 0 ? (
              <p className="card-desc">Belum ada template tersimpan. Buat di atas lalu ketik / di chat.</p>
            ) : (
              quickReplies.map((qr) => {
                const cleanCmd = String(qr.title || '').replace(/^\/+/, '');
                return (
                  <div key={qr.id} className="qr-template-item">
                    <button
                      type="button"
                      className="qr-template-pick"
                      onClick={() => {
                        applyQuickReply(qr);
                        setQrModalOpen(false);
                      }}
                    >
                      <span className="slash-reply-cmd">/{cleanCmd}</span>
                      <span className="qr-template-preview">{qr.message}</span>
                    </button>
                    <button
                      type="button"
                      className="btn-ghost"
                      style={{ color: 'var(--brand-rose)', flexShrink: 0 }}
                      onClick={() => handleDeleteQuickReply(qr.id)}
                      aria-label={`Hapus /${cleanCmd}`}
                    >
                      <i className="ri-delete-bin-line" aria-hidden="true" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </Modal>
    </>
  );
}
