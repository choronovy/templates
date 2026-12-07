'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useToast } from '@/components/ui/ToastProvider';

export default function LoginPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, remember })
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setErrorMsg(data.error || 'Email atau kata sandi tidak valid.');
        setSubmitting(false);
        return;
      }

      showToast('Berhasil masuk ke panel otomasi');
      router.push('/dashboard');
      router.refresh();
    } catch (_) {
      setErrorMsg('Tidak dapat terhubung ke server.');
      setSubmitting(false);
    }
  }

  return (
    <main className="login-split">
      <aside className="login-visual-pane sky-art" aria-label="Tentang chronovyr IG-Bot">
        <div className="sky" aria-hidden="true">
          <span className="sky-sun" />
          {[0, 1, 2, 3, 4].map((idx) => (
            <svg key={idx} className="sky-c" viewBox="0 -10 124 66">
              <path d="M22 46h76a16 16 0 0 0 2-32 24 24 0 0 0-46-6A18 18 0 0 0 22 46z" />
            </svg>
          ))}
        </div>
        <div className="auth-ground" aria-hidden="true" />

        <div className="login-visual-top">
          <div className="login-visual-brand">
            <div className="auth-logo-chip">
              <img className="login-visual-logo-img" src="/assets/img/logo-c.png" alt="" />
            </div>
            <span>chronovyr</span>
          </div>
        </div>

        <div className="login-visual-main">
          <span className="login-visual-eyebrow">Instagram Automation</span>
          <h2 className="login-visual-title">Satu ruang kerja untuk otomasi DM yang terukur.</h2>
          <p className="login-visual-desc">
            Hubungkan akun Instagram Profesional, kelola balasan kata kunci &amp; kondisi, serta pantau percakapan
            pelanggan melalui Graph API resmi.
          </p>

          <ul className="login-visual-points">
            <li>Balasan otomatis DM berbasis kata kunci &amp; kondisi</li>
            <li>Human handover &amp; pengiriman teks/media resmi Meta API</li>
            <li>Retensi riwayat sementara dengan pembersihan otomatis</li>
          </ul>
        </div>

        <div className="login-visual-foot">
          <span>chronovyr &bull; Official Graph API Workspace</span>
        </div>
      </aside>

      <section className="login-form-pane" aria-label="Autentikasi Panel Admin">
        <ThemeToggle className="login-theme-toggle" />

        <div className="login-form-inner">
          <header className="login-header">
            <div className="login-brand-mark">
              <img src="/assets/img/logo-c.png" alt="Logo chronovyr" />
            </div>
            <span className="login-brand-label">chronovyr &bull; Admin Workspace</span>
            <h1 className="login-title">Masuk ke Panel Otomasi</h1>
            <p className="login-sub">Gunakan akun terdaftar untuk mengelola bot Instagram milik Anda.</p>
          </header>

          {errorMsg && (
            <div
              role="alert"
              style={{
                marginBottom: '16px',
                padding: '10px 14px',
                borderRadius: '10px',
                border: '1px solid rgba(244, 63, 94, 0.4)',
                background: 'rgba(244, 63, 94, 0.12)',
                color: 'var(--brand-rose)',
                fontSize: '0.82rem'
              }}
            >
              {errorMsg}
            </div>
          )}

          <form id="loginForm" className="login-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="loginUser">
                Email
              </label>
              <div className="input-field-wrap">
                <i className="ri-mail-line input-leading-icon" aria-hidden="true" />
                <input
                  id="loginUser"
                  name="email"
                  className="form-input"
                  type="email"
                  autoComplete="username"
                  spellCheck={false}
                  enterKeyHint="next"
                  placeholder="nama@domain.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="loginPass">
                Kata Sandi
              </label>
              <div className="input-field-wrap has-trailing">
                <i className="ri-lock-2-line input-leading-icon" aria-hidden="true" />
                <input
                  id="loginPass"
                  name="password"
                  className="form-input"
                  type={showPass ? 'text' : 'password'}
                  autoComplete="current-password"
                  enterKeyHint="done"
                  placeholder="Masukkan kata sandi"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  id="toggleLoginPass"
                  className="input-trailing-btn"
                  type="button"
                  aria-pressed={showPass}
                  aria-label={showPass ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  onClick={() => setShowPass((prev) => !prev)}
                >
                  <i className={showPass ? 'ri-eye-off-line' : 'ri-eye-line'} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="login-options-row">
              <label className="login-check" htmlFor="rememberSession">
                <input
                  id="rememberSession"
                  name="remember"
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />
                <span>Ingat sesi (30 hari)</span>
              </label>
              <Link href="/register" className="login-inline-link">
                Buat akun baru
              </Link>
            </div>

            <button id="loginSubmitBtn" className="btn btn-primary login-submit-btn" type="submit" disabled={submitting}>
              {submitting ? (
                <>
                  <i className="ri-loader-4-line spin-icon" aria-hidden="true" />
                  <span>Memverifikasi sesi...</span>
                </>
              ) : (
                <>
                  <span>Masuk ke Dashboard</span>
                  <i className="ri-arrow-right-line" aria-hidden="true" />
                </>
              )}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
